import { useEffect, useState } from "react";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Star, Trash2, Eye } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface Review {
  id: string;
  client_name: string;
  provider_name: string;
  rating: number;
  review: string;
  service_type: string;
  created_at: string;
  flagged: boolean;
}

export default function AdminReviews() {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedReview, setSelectedReview] = useState<Review | null>(null);
  const { toast } = useToast();

  useEffect(() => {
    fetchReviews();
  }, []);

  const fetchReviews = async () => {
    setLoading(true);
    
    // Fetch completed bookings with ratings
    const { data: bookings, error } = await supabase
      .from("bookings")
      .select("id, client_id, provider_id, rating, review, service_type, created_at")
      .not("rating", "is", null)
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Error fetching reviews:", error);
      setLoading(false);
      return;
    }

    if (!bookings || bookings.length === 0) {
      setReviews([]);
      setLoading(false);
      return;
    }

    // Get unique user IDs
    const clientIds = [...new Set(bookings.map(b => b.client_id))];
    const providerIds = [...new Set(bookings.filter(b => b.provider_id).map(b => b.provider_id))];
    const allUserIds = [...new Set([...clientIds, ...providerIds])];

    // Fetch profiles
    const { data: profiles } = await supabase
      .from("profiles")
      .select("user_id, full_name")
      .in("user_id", allUserIds);

    const profileMap: Record<string, string> = {};
    profiles?.forEach(p => {
      profileMap[p.user_id] = p.full_name;
    });

    const reviewsData: Review[] = bookings.map(b => ({
      id: b.id,
      client_name: profileMap[b.client_id] || "Unknown Client",
      provider_name: b.provider_id ? (profileMap[b.provider_id] || "Unknown Provider") : "Unassigned",
      rating: b.rating || 0,
      review: b.review || "",
      service_type: b.service_type,
      created_at: b.created_at,
      flagged: (b.rating || 0) <= 2, // Flag low ratings
    }));

    setReviews(reviewsData);
    setLoading(false);
  };

  const handleDeleteReview = async (reviewId: string) => {
    // Remove rating and review from booking
    const { error } = await supabase
      .from("bookings")
      .update({ rating: null, review: null })
      .eq("id", reviewId);

    if (!error) {
      toast({
        title: "Review deleted",
        description: "The review has been removed.",
      });
      fetchReviews();
      setSelectedReview(null);
    }
  };

  if (loading) {
    return (
      <AdminLayout>
        <div className="p-6 space-y-6">
          <div>
            <h1 className="text-2xl font-bold">Review Moderation</h1>
            <p className="text-muted-foreground">Monitor and moderate user reviews</p>
          </div>
          <div className="space-y-4">
            {[...Array(5)].map((_, i) => (
              <Skeleton key={i} className="h-24 w-full" />
            ))}
          </div>
        </div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout>
      <div className="p-6 space-y-6">
        <div>
          <h1 className="text-2xl font-bold">Review Moderation</h1>
          <p className="text-muted-foreground">Monitor and moderate user reviews</p>
        </div>
        
        {reviews.length === 0 ? (
          <Card>
            <CardContent className="p-8 text-center text-muted-foreground">
              No reviews yet. Reviews will appear here when clients rate completed bookings.
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            {reviews.map((review) => (
              <Card key={review.id}>
                <CardContent className="p-4">
                  <div className="flex justify-between items-start">
                    <div>
                      <div className="flex items-center gap-2">
                        <p className="font-medium">{review.client_name}</p>
                        <span className="text-muted-foreground">→</span>
                        <p>{review.provider_name}</p>
                        {review.flagged && <Badge variant="destructive">Flagged</Badge>}
                      </div>
                      <div className="flex items-center gap-1 mt-1">
                        {[...Array(5)].map((_, i) => (
                          <Star 
                            key={i} 
                            className={`h-4 w-4 ${i < review.rating ? "text-yellow-500 fill-yellow-500" : "text-muted"}`} 
                          />
                        ))}
                        <span className="text-xs text-muted-foreground ml-2 capitalize">
                          {review.service_type}
                        </span>
                      </div>
                      <p className="text-sm mt-2">{review.review || "No comment provided"}</p>
                      <p className="text-xs text-muted-foreground mt-1">
                        {new Date(review.created_at).toLocaleDateString()}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <Button 
                        variant="ghost" 
                        size="icon"
                        onClick={() => setSelectedReview(review)}
                      >
                        <Eye className="h-4 w-4" />
                      </Button>
                      <Button 
                        variant="ghost" 
                        size="icon" 
                        className="text-destructive"
                        onClick={() => handleDeleteReview(review.id)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* Review Details Dialog */}
      <Dialog open={!!selectedReview} onOpenChange={() => setSelectedReview(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Review Details</DialogTitle>
          </DialogHeader>
          {selectedReview && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-muted-foreground">Client</p>
                  <p className="font-medium">{selectedReview.client_name}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Provider</p>
                  <p className="font-medium">{selectedReview.provider_name}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Service</p>
                  <p className="capitalize">{selectedReview.service_type}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Date</p>
                  <p>{new Date(selectedReview.created_at).toLocaleDateString()}</p>
                </div>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Rating</p>
                <div className="flex items-center gap-1 mt-1">
                  {[...Array(5)].map((_, i) => (
                    <Star 
                      key={i} 
                      className={`h-5 w-5 ${i < selectedReview.rating ? "text-yellow-500 fill-yellow-500" : "text-muted"}`} 
                    />
                  ))}
                </div>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Review</p>
                <p>{selectedReview.review || "No comment provided"}</p>
              </div>
              <Button 
                variant="destructive" 
                className="w-full"
                onClick={() => handleDeleteReview(selectedReview.id)}
              >
                <Trash2 className="h-4 w-4 mr-2" /> Delete Review
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
}
