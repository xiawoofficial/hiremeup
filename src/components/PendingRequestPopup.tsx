import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { X, Clock, Loader2, CheckCircle } from "lucide-react";

interface PendingBooking {
  id: string;
  description: string;
  service_type: string;
  price: number | null;
  address: string | null;
  status: string;
  provider_id: string | null;
  created_at: string;
}

const COUNTDOWN_SECONDS = 120; // 2 minutes for providers to respond

export function PendingRequestPopup() {
  const { user, profile } = useAuth();
  const { toast } = useToast();
  const [pendingRequest, setPendingRequest] = useState<PendingBooking | null>(null);
  const [countdown, setCountdown] = useState(COUNTDOWN_SECONDS);
  const [isAccepted, setIsAccepted] = useState(false);
  const [providerName, setProviderName] = useState<string | null>(null);

  const isClient = profile?.role === "client";

  // Fetch pending request on mount
  useEffect(() => {
    if (!user || !isClient) return;

    const fetchPendingRequest = async () => {
      const { data, error } = await supabase
        .from("bookings")
        .select("*")
        .eq("client_id", user.id)
        .eq("status", "pending")
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();

      if (data && !error) {
        setPendingRequest(data);
        // Calculate remaining time
        const createdAt = new Date(data.created_at).getTime();
        const elapsed = Math.floor((Date.now() - createdAt) / 1000);
        const remaining = Math.max(0, COUNTDOWN_SECONDS - elapsed);
        setCountdown(remaining);
      }
    };

    fetchPendingRequest();
  }, [user, isClient]);

  // Subscribe to booking updates
  useEffect(() => {
    if (!user || !isClient) return;

    const channel = supabase
      .channel("client-booking-updates")
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "bookings",
          filter: `client_id=eq.${user.id}`,
        },
        async (payload) => {
          const booking = payload.new as PendingBooking;
          
          if (booking.status === "confirmed" && booking.provider_id) {
            // Fetch provider name
            const { data: providerProfile } = await supabase
              .from("profiles")
              .select("full_name")
              .eq("user_id", booking.provider_id)
              .maybeSingle();

            setProviderName(providerProfile?.full_name || "A provider");
            setIsAccepted(true);
            
            // Auto-close after 3 seconds
            setTimeout(() => {
              setPendingRequest(null);
              setIsAccepted(false);
            }, 3000);
          } else if (booking.status === "cancelled") {
            setPendingRequest(null);
            toast({
              title: "Request Cancelled",
              description: "Your request has been cancelled.",
            });
          }
        }
      )
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "bookings",
          filter: `client_id=eq.${user.id}`,
        },
        (payload) => {
          const booking = payload.new as PendingBooking;
          if (booking.status === "pending") {
            setPendingRequest(booking);
            setCountdown(COUNTDOWN_SECONDS);
            setIsAccepted(false);
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user, isClient, toast]);

  // Countdown timer
  useEffect(() => {
    if (!pendingRequest || isAccepted) return;

    const timer = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          // Time expired - cancel the request
          handleCancel(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [pendingRequest, isAccepted]);

  const handleCancel = async (isTimeout = false) => {
    if (!pendingRequest || !user) return;

    try {
      // Use security definer function to avoid RLS recursion
      const { data, error } = await supabase.rpc("cancel_booking", {
        _booking_id: pendingRequest.id,
        _user_id: user.id,
      });

      if (error) throw error;

      setPendingRequest(null);
      
      if (isTimeout) {
        toast({
          title: "Request Expired",
          description: "No provider accepted your request. Please try again.",
          variant: "destructive",
        });
      } else {
        toast({
          title: "Request Cancelled",
          description: "Your service request has been cancelled.",
        });
      }
    } catch (error) {
      console.error("Error cancelling request:", error);
    }
  };

  if (!pendingRequest) return null;

  const progressPercent = (countdown / COUNTDOWN_SECONDS) * 100;
  const minutes = Math.floor(countdown / 60);
  const seconds = countdown % 60;

  if (isAccepted) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 animate-fade-in">
        <div className="w-full max-w-sm bg-card rounded-2xl shadow-2xl border border-border overflow-hidden animate-scale-in p-6 text-center space-y-4">
          <div className="w-16 h-16 rounded-full bg-green-100 flex items-center justify-center mx-auto">
            <CheckCircle className="w-8 h-8 text-green-600" />
          </div>
          <h3 className="text-xl font-bold text-foreground">Request Accepted!</h3>
          <p className="text-muted-foreground">
            <span className="font-semibold text-foreground">{providerName}</span> has accepted your request.
          </p>
          <p className="text-sm text-muted-foreground">Check your activity for details.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 animate-fade-in">
      <div className="w-full max-w-sm bg-card rounded-2xl shadow-2xl border border-border overflow-hidden animate-scale-in">
        {/* Countdown Progress Bar */}
        <div className="h-1.5 bg-muted">
          <div
            className="h-full bg-primary transition-all duration-1000 ease-linear"
            style={{ width: `${progressPercent}%` }}
          />
        </div>

        <div className="p-6 space-y-4">
          {/* Header */}
          <div className="text-center space-y-2">
            <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mx-auto">
              <Loader2 className="w-8 h-8 text-primary animate-spin" />
            </div>
            <h3 className="text-lg font-bold text-foreground">Finding Providers...</h3>
            <p className="text-sm text-muted-foreground">
              Your request is visible to all available providers
            </p>
          </div>

          {/* Timer */}
          <div className="flex items-center justify-center gap-2 py-4">
            <Clock className="w-5 h-5 text-primary" />
            <span className="text-3xl font-bold text-primary">
              {minutes}:{seconds.toString().padStart(2, "0")}
            </span>
          </div>

          {/* Request Summary */}
          <div className="bg-muted/50 rounded-xl p-4 space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Service</span>
              <span className="font-medium capitalize">{pendingRequest.service_type}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Your Price</span>
              <span className="font-bold text-primary">PKR {pendingRequest.price}</span>
            </div>
            {pendingRequest.address && (
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Location</span>
                <span className="font-medium truncate max-w-[150px]">{pendingRequest.address}</span>
              </div>
            )}
          </div>

          {/* Cancel Button */}
          <Button
            variant="outline"
            className="w-full"
            onClick={() => handleCancel(false)}
          >
            <X className="w-4 h-4 mr-2" />
            Cancel Request
          </Button>
        </div>
      </div>
    </div>
  );
}
