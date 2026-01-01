import { useEffect, useState } from "react";
import { StatsCard } from "@/components/StatsCard";
import { ServiceIcon, type ServiceType } from "@/components/ServiceIcon";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { Check, X, DollarSign, Clock, Star, MapPin, BadgeCheck, Send } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { playNotificationSound } from "@/utils/notificationSound";
import { ActiveBookingBanner } from "@/components/ActiveBookingBanner";
import { ProviderOfferPopup } from "@/components/ProviderOfferPopup";
import { CompletedJobPopup } from "@/components/CompletedJobPopup";
import { ProviderReviewsSection } from "@/components/ProviderReviewsSection";
import { ClientHomeMap } from "@/components/ClientHomeMap";
import { EarningsChart } from "@/components/EarningsChart";
const serviceCategories: ServiceType[] = ["plumber", "electrician", "carpenter", "painter", "hvac", "handyman"];
interface BookingStats {
  active: number;
  completed: number;
  pending: number;
}
interface PendingRequest {
  id: string;
  client_name: string;
  client_phone: string | null;
  client_address: string | null;
  description: string;
  service_type: string;
  price: number | null;
  created_at: string;
}
interface ProviderData {
  is_online: boolean;
  total_jobs: number;
  rating: number;
  service_type: string;
  is_verified: boolean;
  profile_picture_url: string | null;
}
export default function HomePage() {
  const {
    profile,
    user
  } = useAuth();
  const {
    toast
  } = useToast();
  const [stats, setStats] = useState<BookingStats>({
    active: 0,
    completed: 0,
    pending: 0
  });
  const [loading, setLoading] = useState(true);
  const [providerData, setProviderData] = useState<ProviderData | null>(null);
  const [pendingRequests, setPendingRequests] = useState<PendingRequest[]>([]);
  const [isUpdating, setIsUpdating] = useState(false);
  const [selectedRequest, setSelectedRequest] = useState<PendingRequest | null>(null);
  const [showOfferPopup, setShowOfferPopup] = useState(false);
  const isProvider = profile?.role === "provider";
  useEffect(() => {
    const fetchData = async () => {
      if (!user) return;
      try {
        if (isProvider) {
          // Fetch provider data
          const {
            data: providerInfo,
            error: providerError
          } = await supabase.from("service_providers").select("*").eq("user_id", user.id).maybeSingle();

          // Fetch profile picture from approved KYC
          const {
            data: kycData
          } = await supabase.from("kyc_requests").select("profile_picture_url").eq("user_id", user.id).eq("status", "approved").maybeSingle();
          if (!providerError && providerInfo) {
            setProviderData({
              is_online: providerInfo.is_online,
              total_jobs: providerInfo.total_jobs,
              rating: Number(providerInfo.rating) || 0,
              service_type: providerInfo.service_type,
              is_verified: providerInfo.is_verified || false,
              profile_picture_url: kycData?.profile_picture_url || null
            });

            // Only fetch pending requests if provider is verified and online
            if (providerInfo.is_verified && providerInfo.is_online) {
              // Fetch pending requests for provider (requests without a provider assigned, matching their service type)
              const {
                data: requests,
                error: requestsError
              } = await supabase.from("bookings").select("*").eq("status", "pending").eq("service_type", providerInfo.service_type as any).is("provider_id", null).order("created_at", {
                ascending: false
              });
              if (!requestsError && requests && requests.length > 0) {
                // Get client info using secure function for each request
                const requestsWithClientInfo = await Promise.all(
                  requests.map(async (r) => {
                    const { data: clientInfo } = await supabase
                      .rpc("get_client_info_for_pending_booking", {
                        _booking_id: r.id,
                        _provider_user_id: user.id
                      });
                    
                    const info = clientInfo?.[0];
                    return {
                      id: r.id,
                      client_name: info?.full_name || "Unknown",
                      client_phone: info?.phone || null,
                      client_address: info?.address || r.address || null,
                      description: r.description,
                      service_type: r.service_type,
                      price: r.price ? Number(r.price) : null,
                      created_at: r.created_at
                    };
                  })
                );
                setPendingRequests(requestsWithClientInfo);
              } else {
                setPendingRequests([]);
              }
            } else {
              setPendingRequests([]);
            }
          }

          // Fetch provider stats
          const {
            data: bookings
          } = await supabase.from("bookings").select("status").eq("provider_id", user.id);
          const active = bookings?.filter(b => b.status === "confirmed" || b.status === "on_the_way").length || 0;
          const completed = bookings?.filter(b => b.status === "completed").length || 0;
          const pending = bookings?.filter(b => b.status === "pending").length || 0;
          setStats({
            active,
            completed,
            pending
          });
        } else {
          // Client stats
          const {
            data: bookings,
            error
          } = await supabase.from("bookings").select("status").eq("client_id", user.id);
          if (!error && bookings) {
            const active = bookings.filter(b => b.status === "confirmed" || b.status === "on_the_way").length;
            const completed = bookings.filter(b => b.status === "completed").length;
            const pending = bookings.filter(b => b.status === "pending").length;
            setStats({
              active,
              completed,
              pending
            });
          }
        }
      } catch (error) {
        console.error("Error:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [user, isProvider]);

  // Realtime subscription for new booking requests (verified + online providers only)
  useEffect(() => {
    if (!user || !isProvider || !providerData?.service_type || !providerData?.is_verified || !providerData?.is_online) return;
    const channel = supabase.channel('homepage-bookings').on('postgres_changes', {
      event: 'INSERT',
      schema: 'public',
      table: 'bookings'
    }, async payload => {
      const booking = payload.new as any;

      // Only show if it's for our service type, pending, and no provider assigned
      if (booking.status === 'pending' && booking.service_type === providerData.service_type && !booking.provider_id) {
        // Fetch client info using secure function
        const { data: clientInfo } = await supabase
          .rpc("get_client_info_for_pending_booking", {
            _booking_id: booking.id,
            _provider_user_id: user.id
          });
        
        const info = clientInfo?.[0];
        setPendingRequests(prev => [{
          id: booking.id,
          client_name: info?.full_name || 'Client',
          client_phone: info?.phone || null,
          client_address: info?.address || booking.address || null,
          description: booking.description,
          service_type: booking.service_type,
          price: booking.price ? Number(booking.price) : null,
          created_at: booking.created_at
        }, ...prev]);
        setStats(prev => ({
          ...prev,
          pending: prev.pending + 1
        }));

        // Play notification sound
        playNotificationSound();
        toast({
          title: "New Request!",
          description: `${info?.full_name || 'A client'} needs ${booking.service_type} service`
        });
      }
    }).on('postgres_changes', {
      event: 'UPDATE',
      schema: 'public',
      table: 'bookings'
    }, payload => {
      const booking = payload.new as any;
      // Remove from pending if cancelled or taken
      if (booking.status !== 'pending' || booking.provider_id) {
        setPendingRequests(prev => prev.filter(r => r.id !== booking.id));
      }
    }).subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [user, isProvider, providerData?.service_type, toast]);
  const toggleOnlineStatus = async () => {
    if (!user || !providerData) return;
    setIsUpdating(true);
    try {
      const newStatus = !providerData.is_online;
      const {
        error
      } = await supabase.from("service_providers").update({
        is_online: newStatus
      }).eq("user_id", user.id);
      if (error) throw error;
      setProviderData({
        ...providerData,
        is_online: newStatus
      });
      toast({
        title: newStatus ? "You're Online!" : "You're Offline",
        description: newStatus ? "You can now receive job requests" : "You won't receive new requests"
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to update status",
        variant: "destructive"
      });
    } finally {
      setIsUpdating(false);
    }
  };
  const handleAcceptJob = async (requestId: string) => {
    if (!user) return;
    try {
      const {
        error
      } = await supabase.from("bookings").update({
        status: "confirmed",
        provider_id: user.id
      }).eq("id", requestId);
      if (error) throw error;
      setPendingRequests(prev => prev.filter(r => r.id !== requestId));
      setStats(prev => ({
        ...prev,
        pending: prev.pending - 1,
        active: prev.active + 1
      }));
      toast({
        title: "Job Accepted!",
        description: "The client has been notified."
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to accept job",
        variant: "destructive"
      });
    }
  };
  const handleRejectJob = async (requestId: string) => {
    if (!user) return;
    try {
      // Use security definer function to avoid RLS recursion
      const { error } = await supabase.rpc("reject_booking", {
        _booking_id: requestId,
        _provider_user_id: user.id,
      });
      if (error) throw error;
      setPendingRequests(prev => prev.filter(r => r.id !== requestId));
      setStats(prev => ({
        ...prev,
        pending: prev.pending - 1
      }));
      toast({
        title: "Job Skipped",
        description: "The request has been skipped."
      });
    } catch (error) {
      console.error("Error skipping job:", error);
      toast({
        title: "Error",
        description: "Failed to skip job",
        variant: "destructive"
      });
    }
  };
  const handleMakeOffer = (request: PendingRequest) => {
    setSelectedRequest(request);
    setShowOfferPopup(true);
  };
  const handleSubmitOffer = async (price: number, message: string) => {
    if (!user || !selectedRequest) return;
    try {
      const {
        error
      } = await supabase.from("price_offers" as any).insert({
        booking_id: selectedRequest.id,
        provider_id: user.id,
        offered_price: price,
        message: message || null
      });
      if (error) throw error;
      setPendingRequests(prev => prev.filter(r => r.id !== selectedRequest.id));
      toast({
        title: "Offer Sent!",
        description: "The client will be notified of your offer."
      });
    } catch (error: any) {
      console.error("Error submitting offer:", error);
      if (error?.code === "23505") {
        toast({
          title: "Already Submitted",
          description: "You have already made an offer for this job.",
          variant: "destructive"
        });
      } else {
        toast({
          title: "Error",
          description: "Failed to send offer. Please try again.",
          variant: "destructive"
        });
      }
    }
  };

  // Provider Dashboard
  if (isProvider) {
    return <div className="min-h-screen bg-background content-padding-bottom">

        <main className="px-4 py-5 space-y-5 bg-white">
          {/* Welcome Card */}
          <div className="bg-card rounded-2xl p-4 shadow-sm border border-border">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="relative">
                  <Avatar className="h-12 w-12 ring-2 ring-primary/20">
                    <AvatarImage src={providerData?.profile_picture_url || profile?.avatar_url || undefined} />
                    <AvatarFallback className="bg-primary/10 text-primary text-lg font-semibold">
                      {profile?.full_name?.charAt(0) || "P"}
                    </AvatarFallback>
                  </Avatar>
                  {providerData?.is_verified && <div className="absolute -bottom-0.5 -right-0.5 bg-primary rounded-full p-0.5">
                      <BadgeCheck className="w-3.5 h-3.5 text-primary-foreground" />
                    </div>}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-lg font-bold text-foreground">
                      {profile?.full_name?.split(' ')[0] || "Provider"}
                    </h2>
                    {providerData?.is_verified && <span className="text-[10px] bg-primary/10 text-primary px-1.5 py-0.5 rounded font-semibold uppercase tracking-wide">
                        Verified
                      </span>}
                  </div>
                  <p className="text-sm text-muted-foreground capitalize">
                    {providerData?.service_type || "Service"} Provider
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className={`text-sm font-medium ${providerData?.is_online ? "text-primary" : "text-muted-foreground"}`}>
                  {providerData?.is_online ? "Online" : "Offline"}
                </span>
                <Switch checked={providerData?.is_online || false} onCheckedChange={toggleOnlineStatus} disabled={isUpdating} className="data-[state=checked]:bg-primary" />
              </div>
            </div>
          </div>

          {/* Stats Row */}
          

          {/* Earnings Chart */}
          <EarningsChart />

          {/* Recent Reviews */}
          <ProviderReviewsSection userId={user?.id} />

          {/* Active Booking */}
          <ActiveBookingBanner />

          {/* Incoming Requests */}
          <section>
            <h3 className="text-base font-semibold text-foreground mb-3">
              Incoming Requests ({pendingRequests.length})
            </h3>
            {pendingRequests.length > 0 ? <div className="space-y-3">
                {pendingRequests.map(request => <div key={request.id} className="bg-card rounded-2xl p-4 border border-border">
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex items-center gap-3">
                        <Avatar className="h-10 w-10">
                          <AvatarFallback className="bg-primary/10 text-primary font-semibold">
                            {request.client_name.charAt(0)}
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <h4 className="font-semibold text-foreground">{request.client_name}</h4>
                          {request.client_phone && (
                            <p className="text-xs text-muted-foreground">{request.client_phone}</p>
                          )}
                          <p className="text-xs text-muted-foreground capitalize">
                            {request.service_type} • {new Date(request.created_at).toLocaleDateString()}
                          </p>
                        </div>
                      </div>
                      {request.price && <span className="text-lg font-bold text-primary">PKR {request.price}</span>}
                    </div>
                    {request.client_address && (
                      <div className="flex items-center gap-1 text-xs text-muted-foreground mb-2">
                        <MapPin className="w-3 h-3" />
                        <span>{request.client_address}</span>
                      </div>
                    )}
                    <p className="text-sm text-muted-foreground mb-4 line-clamp-2">{request.description}</p>
                    <div className="flex gap-2">
                      <Button size="sm" className="flex-1 h-10 rounded-xl" onClick={() => handleMakeOffer(request)}>
                        <Send className="w-4 h-4 mr-1.5" />
                        Make Offer
                      </Button>
                      <Button size="sm" variant="outline" className="flex-1 h-10 rounded-xl" onClick={() => handleRejectJob(request.id)}>
                        <X className="w-4 h-4 mr-1.5" />
                        Skip
                      </Button>
                    </div>
                  </div>)}
              </div> : <div className="bg-card rounded-2xl p-8 border border-border text-center">
                <div className="w-14 h-14 rounded-full flex items-center justify-center mx-auto mb-3 bg-white border-[#dbdbdb] text-muted">
                  <MapPin className="w-7 h-7 text-muted-foreground" />
                </div>
                <p className="font-medium text-foreground">No pending requests</p>
                <p className="text-sm text-muted-foreground mt-1">
                  {providerData?.is_online ? "New requests will appear here" : "Go online to receive requests"}
                </p>
              </div>}
          </section>
        </main>

        {/* Provider Offer Popup */}
        {selectedRequest && <ProviderOfferPopup isOpen={showOfferPopup} onClose={() => {
        setShowOfferPopup(false);
        setSelectedRequest(null);
      }} onSubmit={handleSubmitOffer} clientName={selectedRequest.client_name} serviceName={selectedRequest.service_type} clientPrice={selectedRequest.price} />}
      </div>;
  }

  // Client Dashboard - InDrive Style with Map
  return <div className="h-screen relative">
      <ClientHomeMap />

      {/* Active Booking Banner - Floating */}
      <div className="absolute top-16 left-4 right-4 z-30">
        <ActiveBookingBanner />
      </div>

      {/* Client popups */}
      <CompletedJobPopup />
    </div>;
}