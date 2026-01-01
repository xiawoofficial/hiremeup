import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { RatingPopup } from "./RatingPopup";

interface CompletedBooking {
  id: string;
  service_type: string;
  provider_id: string;
  provider_name: string;
}

export function CompletedJobPopup() {
  const { user, profile } = useAuth();
  const { toast } = useToast();
  const [completedBooking, setCompletedBooking] = useState<CompletedBooking | null>(null);
  const [isRatingOpen, setIsRatingOpen] = useState(false);

  const isClient = profile?.role === "client";

  useEffect(() => {
    if (!user || !isClient) return;

    // Subscribe to booking status changes
    const channel = supabase
      .channel("completed-job-popup")
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "bookings",
          filter: `client_id=eq.${user.id}`,
        },
        async (payload) => {
          const booking = payload.new as any;
          const oldBooking = payload.old as any;

          // Check if status just changed to completed AND no rating exists
          if (
            booking.status === "completed" &&
            oldBooking.status !== "completed" &&
            !booking.rating
          ) {
            // Fetch provider name
            const { data: providerProfile } = await supabase
              .from("profiles")
              .select("full_name")
              .eq("user_id", booking.provider_id)
              .maybeSingle();

            setCompletedBooking({
              id: booking.id,
              service_type: booking.service_type,
              provider_id: booking.provider_id,
              provider_name: providerProfile?.full_name || "Provider",
            });
            setIsRatingOpen(true);
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user, isClient]);

  const handleSubmitRating = async (rating: number, review: string) => {
    if (!completedBooking) return;

    try {
      // Update booking with rating and review
      const { error: bookingError } = await supabase
        .from("bookings")
        .update({ rating, review: review || null })
        .eq("id", completedBooking.id);

      if (bookingError) throw bookingError;

      // Update provider's average rating
      const { data: providerBookings, error: fetchError } = await supabase
        .from("bookings")
        .select("rating")
        .eq("provider_id", completedBooking.provider_id)
        .not("rating", "is", null);

      if (!fetchError && providerBookings) {
        const allRatings = [...providerBookings.map(b => b.rating), rating].filter(Boolean) as number[];
        const avgRating = allRatings.reduce((a, b) => a + b, 0) / allRatings.length;

        await supabase
          .from("service_providers")
          .update({ 
            rating: avgRating,
            total_jobs: providerBookings.length + 1,
          })
          .eq("user_id", completedBooking.provider_id);
      }

      toast({
        title: "Thank you!",
        description: "Your rating has been submitted.",
      });
    } catch (error) {
      console.error("Error submitting rating:", error);
      toast({
        title: "Error",
        description: "Failed to submit rating. Please try again.",
        variant: "destructive",
      });
    }
  };

  if (!completedBooking) return null;

  return (
    <RatingPopup
      isOpen={isRatingOpen}
      onClose={() => {
        setIsRatingOpen(false);
        setCompletedBooking(null);
      }}
      onSubmit={handleSubmitRating}
      providerName={completedBooking.provider_name}
      serviceName={completedBooking.service_type.replace("_", " ")}
    />
  );
}
