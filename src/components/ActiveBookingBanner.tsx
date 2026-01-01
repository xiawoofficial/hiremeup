import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { CheckCircle, Loader2, MessageCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

interface ActiveBooking {
  id: string;
  service_type: string;
  description: string;
  status: string;
  other_user_name: string;
  other_user_avatar?: string;
  price?: number;
}

export function ActiveBookingBanner() {
  const { user, profile } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [activeBookings, setActiveBookings] = useState<ActiveBooking[]>([]);
  const [completingId, setCompletingId] = useState<string | null>(null);

  const isProvider = profile?.role === "provider";

  useEffect(() => {
    if (!user) return;

    const fetchActiveBookings = async () => {
      const query = supabase
        .from("bookings")
        .select("id, service_type, description, status, client_id, provider_id, price")
        .in("status", ["confirmed", "on_the_way"])
        .order("updated_at", { ascending: false });

      if (isProvider) {
        query.eq("provider_id", user.id);
      } else {
        query.eq("client_id", user.id);
      }

      const { data, error } = await query;

      if (error || !data || data.length === 0) {
        setActiveBookings([]);
        return;
      }

      const otherUserIds = data.map(b => isProvider ? b.client_id : b.provider_id).filter(Boolean);
      
      let profileMap: Record<string, { name: string; avatar?: string }> = {};
      if (otherUserIds.length > 0) {
        const { data: profiles } = await supabase
          .from("profiles")
          .select("user_id, full_name, avatar_url")
          .in("user_id", otherUserIds);

        if (profiles) {
          profileMap = profiles.reduce((acc, p) => {
            acc[p.user_id] = { name: p.full_name, avatar: p.avatar_url || undefined };
            return acc;
          }, {} as Record<string, { name: string; avatar?: string }>);
        }
      }

      const bookingsWithNames = data.map(b => {
        const otherUserId = isProvider ? b.client_id : (b.provider_id || "");
        const otherUser = profileMap[otherUserId];
        return {
          id: b.id,
          service_type: b.service_type,
          description: b.description,
          status: b.status,
          price: b.price,
          other_user_name: otherUser?.name || (isProvider ? "Client" : "Provider"),
          other_user_avatar: otherUser?.avatar,
        };
      });

      setActiveBookings(bookingsWithNames);
    };

    fetchActiveBookings();

    const channel = supabase
      .channel("active-bookings-banner")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "bookings",
        },
        () => {
          fetchActiveBookings();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user, isProvider]);

  const handleCompleteJob = async (bookingId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setCompletingId(bookingId);

    try {
      const { error } = await supabase
        .from("bookings")
        .update({ status: "completed" })
        .eq("id", bookingId);

      if (error) throw error;

      toast({
        title: "Job Completed!",
        description: "Great work! The client can now leave a review.",
      });

      setActiveBookings(prev => prev.filter(b => b.id !== bookingId));
    } catch (error) {
      console.error("Error completing job:", error);
      toast({
        title: "Error",
        description: "Failed to complete job. Please try again.",
        variant: "destructive",
      });
    } finally {
      setCompletingId(null);
    }
  };

  if (activeBookings.length === 0) return null;

  return (
    <div className="space-y-3">
      {activeBookings.map((booking) => (
        <div
          key={booking.id}
          className="bg-card border border-border rounded-2xl overflow-hidden shadow-sm"
        >
          {/* Top Section - Clickable */}
          <div
            className="p-4 cursor-pointer active:bg-muted/50 transition-colors"
            onClick={() => navigate(`/active-job/${booking.id}`)}
          >
            <div className="flex items-center gap-3">
              <Avatar className="h-14 w-14 border-2 border-primary/30">
                <AvatarImage src={booking.other_user_avatar} />
                <AvatarFallback className="bg-primary/10 text-primary text-lg font-semibold">
                  {booking.other_user_name.charAt(0).toLowerCase()}
                </AvatarFallback>
              </Avatar>

              <div className="flex-1 min-w-0">
                <h3 className="font-semibold text-foreground text-lg">
                  {booking.other_user_name}
                </h3>
                <p className="text-sm text-muted-foreground capitalize">
                  {booking.service_type.replace("_", " ")} • {booking.status === "confirmed" ? "Confirmed" : "On the way"}
                </p>
              </div>

              {booking.price && (
                <span className="text-xl font-bold text-primary">
                  PKR {booking.price}
                </span>
              )}
            </div>
          </div>

          {/* Bottom Actions */}
          <div className="flex border-t border-border">
            <Button
              variant="ghost"
              className="flex-1 h-14 rounded-none text-foreground font-medium gap-2"
              onClick={() => navigate(`/booking/${booking.id}/chat`)}
            >
              <MessageCircle className="h-5 w-5" />
              Chat
            </Button>
            
            {isProvider && (
              <Button
                className="flex-1 h-14 rounded-none rounded-br-2xl font-medium gap-2"
                onClick={(e) => handleCompleteJob(booking.id, e)}
                disabled={completingId === booking.id}
              >
                {completingId === booking.id ? (
                  <Loader2 className="h-5 w-5 animate-spin" />
                ) : (
                  <>
                    <CheckCircle className="h-5 w-5" />
                    Complete Job
                  </>
                )}
              </Button>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
