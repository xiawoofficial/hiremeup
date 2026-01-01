import { useEffect, useState } from "react";
import { ActivityCard } from "@/components/ActivityCard";
import { type ServiceType } from "@/components/ServiceIcon";
import { type BookingStatus } from "@/components/StatusBadge";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { ActiveBookingBanner } from "@/components/ActiveBookingBanner";

interface ActivityItem {
  id: string;
  serviceType: ServiceType;
  providerName: string;
  description: string;
  date: string;
  status: BookingStatus;
}

export default function ActivityPage() {
  const { user, profile } = useAuth();
  const [activities, setActivities] = useState<ActivityItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchActivities = async () => {
      if (!user) return;

      try {
        // Determine which bookings to fetch based on user role
        const isProvider = profile?.role === "provider";
        const query = supabase
          .from("bookings")
          .select("*")
          .order("created_at", { ascending: false });

        if (isProvider) {
          query.eq("provider_id", user.id);
        } else {
          query.eq("client_id", user.id);
        }

        const { data: bookings, error } = await query;

        if (error) {
          console.error("Error fetching bookings:", error);
          return;
        }

        if (bookings && bookings.length > 0) {
          // Get user IDs for the other party
          const userIds = bookings.map(b => isProvider ? b.client_id : b.provider_id).filter(Boolean);
          
          let profileMap: Record<string, string> = {};
          if (userIds.length > 0) {
            const { data: profiles } = await supabase
              .from("profiles")
              .select("user_id, full_name")
              .in("user_id", userIds);

            if (profiles) {
              profileMap = profiles.reduce((acc, p) => {
                acc[p.user_id] = p.full_name;
                return acc;
              }, {} as Record<string, string>);
            }
          }

          const formattedActivities: ActivityItem[] = bookings.map(booking => ({
            id: booking.id,
            serviceType: booking.service_type as ServiceType,
            providerName: profileMap[isProvider ? booking.client_id : (booking.provider_id || "")] || "Unknown",
            description: booking.description,
            date: new Date(booking.created_at).toLocaleDateString(),
            status: mapBookingStatus(booking.status),
          }));

          setActivities(formattedActivities);
        }
      } catch (error) {
        console.error("Error:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchActivities();
  }, [user, profile]);

  return (
    <div className="min-h-screen bg-background content-padding-bottom">

      <main className="px-4 py-6 space-y-6">
        {/* Active Booking Banner */}
        <ActiveBookingBanner />

        <h2 className="text-xl font-bold text-foreground animate-fade-in">
          My Activity
        </h2>

        {loading ? (
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="bg-card rounded-xl p-4 shadow-card border border-border animate-pulse">
                <div className="h-5 bg-muted rounded w-1/4 mb-2" />
                <div className="h-4 bg-muted rounded w-1/3 mb-3" />
                <div className="h-4 bg-muted rounded w-2/3" />
              </div>
            ))}
          </div>
        ) : activities.length > 0 ? (
          <div className="space-y-4">
            {activities.map((activity, index) => (
              <ActivityCard
                key={activity.id}
                id={activity.id}
                serviceType={activity.serviceType}
                providerName={activity.providerName}
                description={activity.description}
                date={activity.date}
                status={activity.status}
                className={`animation-delay-${(index + 1) * 100}`}
              />
            ))}
          </div>
        ) : (
          <div className="text-center py-12 text-muted-foreground">
            <p>No activity yet.</p>
            <p className="text-sm mt-1">Book a service to get started!</p>
          </div>
        )}
      </main>
    </div>
  );
}

function mapBookingStatus(status: string): BookingStatus {
  switch (status) {
    case "pending":
      return "pending";
    case "confirmed":
    case "on_the_way":
      return "confirmed";
    case "completed":
      return "completed";
    case "cancelled":
      return "cancelled";
    default:
      return "pending";
  }
}
