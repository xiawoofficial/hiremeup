import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { Check, X, MessageCircle, Bell } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { playNotificationSound } from "@/utils/notificationSound";

interface PriceOffer {
  id: string;
  booking_id: string;
  provider_id: string;
  offered_price: number;
  message: string | null;
  status: string;
  created_at: string;
  provider_name: string;
  provider_avatar: string | null;
  provider_rating: number;
  provider_jobs: number;
}

interface PendingBookingWithOffers {
  id: string;
  service_type: string;
  description: string;
  price: number | null;
  offers: PriceOffer[];
}

export function ClientOffersPopup() {
  const { user, profile } = useAuth();
  const { toast } = useToast();
  const [bookingsWithOffers, setBookingsWithOffers] = useState<PendingBookingWithOffers[]>([]);
  const [isAccepting, setIsAccepting] = useState<string | null>(null);
  const [showPopup, setShowPopup] = useState(false);

  const isClient = profile?.role === "client";

  const fetchOffers = async () => {
    if (!user) {
      console.log("ClientOffersPopup: No user");
      return;
    }

    console.log("ClientOffersPopup: Fetching offers for user", user.id);

    // Fetch pending bookings
    const { data: bookings, error: bookingsError } = await supabase
      .from("bookings")
      .select("id, service_type, description, price")
      .eq("client_id", user.id)
      .eq("status", "pending")
      .is("provider_id", null);

    console.log("ClientOffersPopup: Bookings", bookings, bookingsError);

    if (bookingsError || !bookings || bookings.length === 0) {
      setBookingsWithOffers([]);
      setShowPopup(false);
      return;
    }

    const bookingIds = bookings.map(b => b.id);

    // Fetch pending offers using raw query format since types may not be updated
    const { data: offers, error: offersError } = await supabase
      .from("price_offers" as any)
      .select("*")
      .in("booking_id", bookingIds)
      .eq("status", "pending")
      .order("created_at", { ascending: false });

    console.log("ClientOffersPopup: Offers", offers, offersError);

    if (offersError || !offers || offers.length === 0) {
      setBookingsWithOffers([]);
      setShowPopup(false);
      return;
    }

    // Get provider info
    const providerIds = [...new Set(offers.map((o: any) => o.provider_id))];
    // Get provider info using secure function
    const providerInfoMap: Record<string, any> = {};
    await Promise.all(
      providerIds.map(async (providerId) => {
        const { data: providerInfo } = await supabase
          .rpc("get_provider_info_for_offer", {
            _provider_user_id: providerId
          });
        if (providerInfo?.[0]) {
          providerInfoMap[providerId] = providerInfo[0];
        }
      })
    );

    // Group offers by booking
    const bookingsMap = bookings.reduce((acc, b) => {
      acc[b.id] = { ...b, offers: [] };
      return acc;
    }, {} as Record<string, PendingBookingWithOffers>);

    offers.forEach((offer: any) => {
      const providerInfo = providerInfoMap[offer.provider_id];
      
      if (bookingsMap[offer.booking_id]) {
        bookingsMap[offer.booking_id].offers.push({
          ...offer,
          provider_name: providerInfo?.full_name || "Provider",
          provider_avatar: providerInfo?.profile_picture_url || providerInfo?.avatar_url || null,
          provider_rating: Number(providerInfo?.rating) || 0,
          provider_jobs: providerInfo?.total_jobs || 0,
        });
      }
    });

    const result = Object.values(bookingsMap).filter(b => b.offers.length > 0);
    console.log("ClientOffersPopup: Result", result);
    setBookingsWithOffers(result);
    
    if (result.length > 0) {
      setShowPopup(true);
    }
  };

  useEffect(() => {
    if (!user || !isClient) {
      console.log("ClientOffersPopup: Skipping - user:", !!user, "isClient:", isClient);
      return;
    }
    
    console.log("ClientOffersPopup: Setting up for client");
    fetchOffers();

    // Subscribe to price offers changes
    const offersChannel = supabase
      .channel("client-offers-popup")
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "price_offers",
        },
        async (payload) => {
          console.log("ClientOffersPopup: New offer received", payload);
          const newOffer = payload.new as any;
          
          // Check if this offer is for one of the client's bookings
          const { data: booking } = await supabase
            .from("bookings")
            .select("id")
            .eq("id", newOffer.booking_id)
            .eq("client_id", user.id)
            .maybeSingle();
          
          if (booking) {
            console.log("ClientOffersPopup: Offer is for client's booking, fetching offers");
            playNotificationSound();
            toast({
              title: "New Offer Received!",
              description: "A provider has made an offer on your request.",
            });
            fetchOffers();
            setShowPopup(true);
          }
        }
      )
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "price_offers",
        },
        (payload) => {
          console.log("ClientOffersPopup: Offer updated", payload);
          fetchOffers();
        }
      )
      .subscribe();

    // Also subscribe to booking changes to update when offers are accepted
    const bookingsChannel = supabase
      .channel("client-bookings-popup")
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "bookings",
          filter: `client_id=eq.${user.id}`,
        },
        (payload) => {
          console.log("ClientOffersPopup: Booking updated", payload);
          fetchOffers();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(offersChannel);
      supabase.removeChannel(bookingsChannel);
    };
  }, [user, isClient]);

  const handleAcceptOffer = async (offer: PriceOffer) => {
    if (!user) return;
    setIsAccepting(offer.id);

    try {
      // Use security definer function to avoid RLS recursion
      const { data, error } = await supabase.rpc("accept_offer", {
        _offer_id: offer.id,
        _client_user_id: user.id,
      });

      if (error) throw error;

      if (!data) {
        throw new Error("Failed to accept offer");
      }

      toast({
        title: "Offer Accepted!",
        description: `${offer.provider_name} will handle your request.`,
      });

      fetchOffers();
    } catch (error) {
      console.error("Error accepting offer:", error);
      toast({
        title: "Error",
        description: "Failed to accept offer. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsAccepting(null);
    }
  };

  const handleRejectOffer = async (offer: PriceOffer) => {
    try {
      const { error } = await supabase
        .from("price_offers" as any)
        .update({ status: "rejected" })
        .eq("id", offer.id);

      if (error) throw error;

      toast({
        title: "Offer Rejected",
        description: "The provider has been notified.",
      });

      fetchOffers();
    } catch (error) {
      console.error("Error rejecting offer:", error);
      toast({
        title: "Error",
        description: "Failed to reject offer.",
        variant: "destructive",
      });
    }
  };

  // Floating notification button when popup is closed but there are offers
  if (bookingsWithOffers.length > 0 && !showPopup) {
    const totalOffers = bookingsWithOffers.reduce((sum, b) => sum + b.offers.length, 0);
    return (
      <button
        onClick={() => setShowPopup(true)}
        className="fixed bottom-24 right-4 z-[60] bg-primary text-primary-foreground rounded-full p-4 shadow-lg animate-bounce hover:animate-none hover:scale-110 transition-transform"
      >
        <Bell className="w-6 h-6" />
        <span className="absolute -top-1 -right-1 bg-destructive text-destructive-foreground text-xs font-bold rounded-full w-5 h-5 flex items-center justify-center">
          {totalOffers}
        </span>
      </button>
    );
  }

  if (bookingsWithOffers.length === 0 || !showPopup) return null;

  const totalOffers = bookingsWithOffers.reduce((sum, b) => sum + b.offers.length, 0);

  return (
    <div className="fixed inset-0 z-[70] flex items-end sm:items-center justify-center p-4 bg-black/50 animate-fade-in">
      <div className="w-full max-w-lg bg-card rounded-t-2xl sm:rounded-2xl shadow-2xl border border-border overflow-hidden animate-slide-up max-h-[80vh] overflow-y-auto">
        <div className="sticky top-0 bg-card border-b px-4 py-3 flex items-center justify-between">
          <div>
            <h3 className="text-lg font-bold text-foreground">
              Provider Offers ({totalOffers})
            </h3>
            <p className="text-sm text-muted-foreground">
              Review and accept offers from providers
            </p>
          </div>
          <Button variant="ghost" size="icon" onClick={() => setShowPopup(false)}>
            <X className="h-5 w-5" />
          </Button>
        </div>

        <div className="p-4 space-y-4">
          {bookingsWithOffers.map((booking) => (
            <div key={booking.id} className="space-y-3">
              {/* Booking Summary */}
              <div className="bg-muted/50 rounded-lg p-3">
                <p className="text-xs text-muted-foreground uppercase tracking-wide">
                  {booking.service_type.replace("_", " ")}
                </p>
                <p className="text-sm font-medium truncate">{booking.description}</p>
                {booking.price && (
                  <p className="text-xs text-muted-foreground mt-1">
                    Your price: <span className="font-medium">PKR {booking.price}</span>
                  </p>
                )}
              </div>

              {/* Offers */}
              {booking.offers.map((offer) => (
                <div
                  key={offer.id}
                  className="bg-card border rounded-xl p-4 shadow-sm"
                >
                  <div className="flex items-start gap-3">
                    <Avatar className="h-12 w-12">
                      <AvatarImage src={offer.provider_avatar || undefined} />
                      <AvatarFallback className="bg-primary/10 text-primary">
                        {offer.provider_name.charAt(0)}
                      </AvatarFallback>
                    </Avatar>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <h4 className="font-semibold">{offer.provider_name}</h4>
                        <div className="text-right">
                          <p className="text-lg font-bold text-primary">
                            PKR {offer.offered_price}
                          </p>
                          {booking.price && offer.offered_price !== Number(booking.price) && (
                            <p className={`text-xs ${
                              offer.offered_price < Number(booking.price)
                                ? "text-green-600" 
                                : "text-destructive"
                            }`}>
                              {offer.offered_price < Number(booking.price)
                                ? `PKR ${(Number(booking.price) - offer.offered_price).toFixed(0)} less`
                                : `PKR ${(offer.offered_price - Number(booking.price)).toFixed(0)} more`
                              }
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-3 text-xs text-muted-foreground mt-1">
                        <span>⭐ {offer.provider_rating.toFixed(1)}</span>
                        <span>{offer.provider_jobs} jobs</span>
                      </div>

                      {offer.message && (
                        <div className="mt-2 p-2 bg-muted/50 rounded-lg">
                          <p className="text-sm text-muted-foreground flex gap-2">
                            <MessageCircle className="w-4 h-4 shrink-0 mt-0.5" />
                            {offer.message}
                          </p>
                        </div>
                      )}

                      <div className="flex gap-2 mt-3">
                        <Button
                          size="sm"
                          className="flex-1"
                          onClick={() => handleAcceptOffer(offer)}
                          disabled={isAccepting === offer.id}
                        >
                          <Check className="w-4 h-4 mr-1" />
                          {isAccepting === offer.id ? "Accepting..." : "Accept"}
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          className="flex-1"
                          onClick={() => handleRejectOffer(offer)}
                          disabled={isAccepting === offer.id}
                        >
                          <X className="w-4 h-4 mr-1" />
                          Reject
                        </Button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
