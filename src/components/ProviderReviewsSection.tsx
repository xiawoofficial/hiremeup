import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Star, MessageCircle } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface Review {
  id: string;
  rating: number;
  review: string | null;
  service_type: string;
  created_at: string;
  client_name: string;
  client_avatar: string | null;
}

interface ProviderReviewsSectionProps {
  userId: string | undefined;
}

export function ProviderReviewsSection({ userId }: ProviderReviewsSectionProps) {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchReviews = async () => {
      if (!userId) return;

      // Fetch completed bookings with ratings
      const { data: bookings, error } = await supabase
        .from("bookings")
        .select("id, rating, review, service_type, created_at, client_id")
        .eq("provider_id", userId)
        .eq("status", "completed")
        .not("rating", "is", null)
        .order("created_at", { ascending: false })
        .limit(5);

      if (error || !bookings || bookings.length === 0) {
        setLoading(false);
        return;
      }

      // Fetch client profiles
      const clientIds = bookings.map(b => b.client_id).filter(Boolean);
      let profileMap: Record<string, any> = {};
      
      if (clientIds.length > 0) {
        const { data: profiles } = await supabase
          .from("profiles")
          .select("user_id, full_name, avatar_url")
          .in("user_id", clientIds);

        profileMap = profiles?.reduce((acc, p) => {
          acc[p.user_id] = p;
          return acc;
        }, {} as Record<string, any>) || {};
      }

      setReviews(bookings.map(b => ({
        id: b.id,
        rating: b.rating!,
        review: b.review,
        service_type: b.service_type,
        created_at: b.created_at,
        client_name: profileMap[b.client_id]?.full_name || "Client",
        client_avatar: profileMap[b.client_id]?.avatar_url || null,
      })));
      setLoading(false);
    };

    fetchReviews();

    // Subscribe to new ratings
    const channel = supabase
      .channel("provider-reviews")
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "bookings",
          filter: `provider_id=eq.${userId}`,
        },
        (payload) => {
          const booking = payload.new as any;
          if (booking.status === "completed" && booking.rating) {
            fetchReviews();
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [userId]);

  if (loading) {
    return null;
  }

  if (reviews.length === 0) {
    return null;
  }

  return (
    <section>
      <h3 className="text-base font-semibold text-foreground mb-3 flex items-center gap-2">
        <MessageCircle className="w-4 h-4 text-primary" />
        Recent Reviews
      </h3>
      <div className="space-y-2">
        {reviews.map((review) => (
          <div key={review.id} className="bg-card rounded-2xl p-4 border border-border">
            <div className="flex items-center gap-3">
              <Avatar className="h-10 w-10">
                <AvatarImage src={review.client_avatar || undefined} />
                <AvatarFallback className="bg-muted text-muted-foreground font-medium">
                  {review.client_name.charAt(0).toLowerCase()}
                </AvatarFallback>
              </Avatar>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between">
                  <h4 className="font-semibold text-foreground">{review.client_name}</h4>
                  <div className="flex items-center gap-0.5">
                    {[...Array(5)].map((_, i) => (
                      <Star
                        key={i}
                        className={`w-4 h-4 ${
                          i < review.rating
                            ? "fill-amber-400 text-amber-400"
                            : "text-muted-foreground/20"
                        }`}
                      />
                    ))}
                  </div>
                </div>
                <p className="text-xs text-muted-foreground capitalize">
                  {review.service_type.replace("_", " ")} • {new Date(review.created_at).toLocaleDateString()}
                </p>
              </div>
            </div>
            {review.review && (
              <p className="text-sm text-muted-foreground mt-2 pl-13">
                "{review.review}"
              </p>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}
