import { useEffect, useState, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Input } from "@/components/ui/input";
import { X, Check, MapPin, Bell, Send, Phone, Copy } from "lucide-react";
import { playNotificationSound } from "@/utils/notificationSound";

interface IncomingRequest {
  id: string;
  client_id: string;
  description: string;
  service_type: string;
  price: number | null;
  address: string | null;
  created_at: string;
  client_name?: string;
  client_avatar?: string;
  client_phone?: string | null;
}

export function IncomingRequestPopup() {
  const { user, profile } = useAuth();
  const { toast } = useToast();
  const [incomingRequests, setIncomingRequests] = useState<IncomingRequest[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [providerServiceType, setProviderServiceType] = useState<string | null>(null);
  const [offerMode, setOfferMode] = useState<string | null>(null);
  const [offerPrice, setOfferPrice] = useState("");
  const initialLoadRef = useRef(true);

  const isProvider = profile?.role === "provider";

  // Fetch provider's service type
  useEffect(() => {
    if (!user || !isProvider) return;

    const fetchProviderInfo = async () => {
      const { data } = await supabase
        .from("service_providers")
        .select("service_type")
        .eq("user_id", user.id)
        .maybeSingle();

      if (data) {
        setProviderServiceType(data.service_type);
      }
    };

    fetchProviderInfo();
  }, [user, isProvider]);

  // Fetch existing pending requests and subscribe to new ones
  useEffect(() => {
    if (!user || !isProvider || !providerServiceType) return;

    const fetchPendingRequests = async () => {
      // Fetch all pending bookings for this service type without a provider assigned
      const { data, error } = await supabase
        .from("bookings")
        .select("*")
        .eq("status", "pending")
        .eq("service_type", providerServiceType as any)
        .is("provider_id", null)
        .order("created_at", { ascending: false });

      if (data && !error) {
        // Fetch client profiles for each booking using secure function
        const clientIds = [...new Set(data.map((b) => b.client_id))];
        
        const profilesMap: Record<string, { full_name: string; avatar_url: string | null; phone: string | null }> = {};
        
        await Promise.all(
          clientIds.map(async (clientId) => {
            const { data: profileData } = await supabase.rpc("get_profile_for_user", {
              _target_user_id: clientId,
            });
            if (profileData?.[0]) {
              profilesMap[clientId] = profileData[0];
            }
          })
        );

        const requestsWithProfiles = data.map((booking) => {
          const clientProfile = profilesMap[booking.client_id];
          return {
            ...booking,
            client_name: clientProfile?.full_name || "Client",
            client_avatar: clientProfile?.avatar_url,
            client_phone: clientProfile?.phone,
          };
        });

        setIncomingRequests(requestsWithProfiles);
      }
    };

    fetchPendingRequests();

    // Subscribe to new booking requests for this service type
    const channel = supabase
      .channel("provider-requests")
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "bookings",
        },
        async (payload) => {
          const booking = payload.new as any;

          // Only show if it's for our service type, pending, and no provider assigned
          if (
            booking.status === "pending" &&
            booking.service_type === providerServiceType &&
            !booking.provider_id
          ) {
            const { data: clientProfileData } = await supabase.rpc("get_profile_for_user", {
              _target_user_id: booking.client_id,
            });
            const clientProfile = clientProfileData?.[0];

            setIncomingRequests((prev) => [
              {
                ...booking,
                client_name: clientProfile?.full_name || "Client",
                client_avatar: clientProfile?.avatar_url,
                client_phone: clientProfile?.phone,
              },
              ...prev,
            ]);
            
            // Play notification sound for new requests
            playNotificationSound();
          }
        }
      )
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "bookings",
        },
        (payload) => {
          const booking = payload.new as any;
          // Remove from list if cancelled or already taken by another provider
          if (booking.status !== "pending" || booking.provider_id) {
            setIncomingRequests((prev) => prev.filter((r) => r.id !== booking.id));
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user, isProvider, providerServiceType]);

  const handleAccept = async (request: IncomingRequest) => {
    if (!user) return;
    setIsProcessing(true);

    try {
      // Try to claim this booking by setting provider_id
      const { data, error } = await supabase
        .from("bookings")
        .update({
          provider_id: user.id,
          status: "confirmed",
        })
        .eq("id", request.id)
        .eq("status", "pending") // Only update if still pending
        .is("provider_id", null) // Only update if no provider yet
        .select()
        .maybeSingle();

      if (error) throw error;

      if (data) {
        toast({
          title: "Request Accepted!",
          description: "The client has been notified. Check your active jobs.",
        });
        setIncomingRequests((prev) => prev.filter((r) => r.id !== request.id));
      } else {
        toast({
          title: "Request Unavailable",
          description: "This request was already taken by another provider.",
          variant: "destructive",
        });
        setIncomingRequests((prev) => prev.filter((r) => r.id !== request.id));
      }
    } catch (error) {
      console.error("Error accepting request:", error);
      toast({
        title: "Error",
        description: "Failed to accept request. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const handleMakeOffer = async (request: IncomingRequest) => {
    if (!user || !offerPrice) return;
    setIsProcessing(true);

    try {
      const price = parseFloat(offerPrice);
      if (isNaN(price) || price <= 0) {
        toast({
          title: "Invalid Price",
          description: "Please enter a valid price.",
          variant: "destructive",
        });
        setIsProcessing(false);
        return;
      }

      // Check if provider already made an offer for this booking
      const { data: existingOffer } = await supabase
        .from("price_offers")
        .select("id")
        .eq("booking_id", request.id)
        .eq("provider_id", user.id)
        .maybeSingle();

      if (existingOffer) {
        toast({
          title: "Offer Already Sent",
          description: "You have already sent an offer for this request.",
          variant: "destructive",
        });
        setOfferMode(null);
        setOfferPrice("");
        setIncomingRequests((prev) => prev.filter((r) => r.id !== request.id));
        setIsProcessing(false);
        return;
      }

      // Create a price offer
      const { error } = await supabase
        .from("price_offers")
        .insert({
          booking_id: request.id,
          provider_id: user.id,
          offered_price: price,
          status: "pending",
        });

      if (error) {
        console.error("Error inserting offer:", error);
        throw error;
      }

      toast({
        title: "Offer Sent!",
        description: "Your offer has been sent to the client.",
      });
      setOfferMode(null);
      setOfferPrice("");
      setIncomingRequests((prev) => prev.filter((r) => r.id !== request.id));
    } catch (error: any) {
      console.error("Error making offer:", error);
      toast({
        title: "Error",
        description: error?.message || "Failed to send offer. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const handleDismiss = (requestId: string) => {
    setIncomingRequests((prev) => prev.filter((r) => r.id !== requestId));
    if (offerMode === requestId) {
      setOfferMode(null);
      setOfferPrice("");
    }
  };

  if (incomingRequests.length === 0) return null;

  return (
    <div className="fixed bottom-20 left-4 right-4 z-50 space-y-2 max-h-[60vh] overflow-y-auto">
      {incomingRequests.map((request) => (
        <div
          key={request.id}
          className="bg-card rounded-xl shadow-2xl border border-border overflow-hidden animate-slide-up"
        >
          <div className="p-4 space-y-3">
            {/* Header */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Bell className="w-4 h-4 text-primary" />
                <span className="text-sm font-medium text-primary">New Request</span>
              </div>
              <button
                onClick={() => handleDismiss(request.id)}
                className="text-muted-foreground hover:text-foreground"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Client Info */}
            <div className="flex items-center gap-3">
              <Avatar className="h-10 w-10 border border-border">
                <AvatarImage src={request.client_avatar || undefined} />
                <AvatarFallback className="bg-primary/10 text-primary">
                  {request.client_name?.charAt(0) || "C"}
                </AvatarFallback>
              </Avatar>
              <div className="flex-1 min-w-0">
                <p className="font-medium text-foreground truncate">{request.client_name}</p>
                <p className="text-xs text-muted-foreground capitalize">
                  {request.service_type} Service
                </p>
              </div>
              <div className="text-right">
                <span className="text-lg font-bold text-primary">
                  {request.price ? `PKR ${request.price}` : "Offer"}
                </span>
              </div>
            </div>

            {/* Description */}
            <p className="text-sm text-muted-foreground line-clamp-2">{request.description}</p>

            {/* Address - Full location */}
            {request.address && (
              <div className="flex items-start gap-2 text-xs text-muted-foreground">
                <MapPin className="w-3 h-3 mt-0.5 flex-shrink-0" />
                <span>{request.address}</span>
              </div>
            )}

            {/* Client Phone Number */}
            {request.client_phone && (
              <div className="flex items-center gap-2 text-xs">
                <Phone className="w-3 h-3 text-muted-foreground" />
                <a 
                  href={`tel:${request.client_phone}`}
                  className="text-primary hover:underline font-medium"
                >
                  {request.client_phone}
                </a>
                <button
                  onClick={() => {
                    navigator.clipboard.writeText(request.client_phone || "");
                    toast({
                      title: "Copied",
                      description: "Phone number copied to clipboard",
                    });
                  }}
                  className="text-muted-foreground hover:text-foreground"
                >
                  <Copy className="w-3 h-3" />
                </button>
              </div>
            )}

            {/* Offer Input */}
            {offerMode === request.id ? (
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground font-medium">PKR</span>
                  <Input
                    type="number"
                    placeholder="Enter your price"
                    value={offerPrice}
                    onChange={(e) => setOfferPrice(e.target.value)}
                    className="pl-11"
                  />
                </div>
                <Button
                  size="sm"
                  onClick={() => handleMakeOffer(request)}
                  disabled={isProcessing || !offerPrice}
                >
                  <Send className="w-4 h-4" />
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setOfferMode(null);
                    setOfferPrice("");
                  }}
                >
                  <X className="w-4 h-4" />
                </Button>
              </div>
            ) : (
              /* Action Buttons */
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  className="flex-1"
                  onClick={() => handleDismiss(request.id)}
                >
                  Dismiss
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  className="flex-1"
                  onClick={() => setOfferMode(request.id)}
                >
                  <span className="text-xs mr-1">PKR</span>
                  Offer
                </Button>
                <Button
                  size="sm"
                  className="flex-1"
                  onClick={() => handleAccept(request)}
                  disabled={isProcessing}
                >
                  <Check className="w-4 h-4 mr-1" />
                  Accept
                </Button>
              </div>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}