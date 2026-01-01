import { useState, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Clock, CheckCircle, XCircle, MapPin, Star } from "lucide-react";
import { format } from "date-fns";

interface Booking {
  id: string;
  service_type: string;
  description: string;
  status: string;
  scheduled_date: string | null;
  address: string | null;
  price: number | null;
  rating: number | null;
  review: string | null;
  created_at: string;
}

export default function JobHistoryPage() {
  const { user } = useAuth();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchBookings = async () => {
      if (!user) return;

      const { data, error } = await supabase
        .from("bookings")
        .select("*")
        .eq("provider_id", user.id)
        .order("created_at", { ascending: false });

      if (!error && data) {
        setBookings(data);
      }
      setLoading(false);
    };

    fetchBookings();
  }, [user]);

  const completedJobs = bookings.filter((b) => b.status === "completed");
  const cancelledJobs = bookings.filter((b) => b.status === "cancelled");
  const activeJobs = bookings.filter(
    (b) => !["completed", "cancelled"].includes(b.status)
  );

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "completed":
        return <CheckCircle className="w-4 h-4 text-primary" />;
      case "cancelled":
        return <XCircle className="w-4 h-4 text-destructive" />;
      default:
        return <Clock className="w-4 h-4 text-warning" />;
    }
  };

  const formatServiceType = (type: string) => {
    return type.charAt(0).toUpperCase() + type.slice(1);
  };

  const JobCard = ({ booking }: { booking: Booking }) => (
    <Card className="mb-3">
      <CardContent className="p-4">
        <div className="flex justify-between items-start mb-2">
          <div>
            <h3 className="font-semibold text-foreground">
              {formatServiceType(booking.service_type)} Service
            </h3>
            <p className="text-sm text-muted-foreground line-clamp-2">
              {booking.description}
            </p>
          </div>
          <Badge
            variant={
              booking.status === "completed"
                ? "default"
                : booking.status === "cancelled"
                ? "destructive"
                : "secondary"
            }
            className="flex items-center gap-1"
          >
            {getStatusIcon(booking.status)}
            {booking.status}
          </Badge>
        </div>

        <div className="flex items-center gap-4 text-sm text-muted-foreground mt-3">
          {booking.scheduled_date && (
            <span className="flex items-center gap-1">
              <Clock className="w-3 h-3" />
              {format(new Date(booking.scheduled_date), "MMM dd, yyyy")}
            </span>
          )}
          {booking.address && (
            <span className="flex items-center gap-1">
              <MapPin className="w-3 h-3" />
              {booking.address}
            </span>
          )}
        </div>

        <div className="flex justify-between items-center mt-3 pt-3 border-t border-border">
          <span className="text-lg font-bold text-primary">
            PKR {booking.price?.toFixed(0) || "0"}
          </span>
          {booking.rating && (
            <span className="flex items-center gap-1 text-sm">
              <Star className="w-4 h-4 fill-warning text-warning" />
              {booking.rating}/5
            </span>
          )}
        </div>

        {booking.review && (
          <p className="text-sm text-muted-foreground mt-2 italic">
            "{booking.review}"
          </p>
        )}
      </CardContent>
    </Card>
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="content-padding-bottom">
      <header className="app-header">
        <h1>Job History</h1>
      </header>

      <div className="p-4">
        <div className="grid grid-cols-3 gap-3 mb-6">
          <Card className="bg-primary/10 border-primary/20">
            <CardContent className="p-3 text-center">
              <p className="text-2xl font-bold text-primary">
                {completedJobs.length}
              </p>
              <p className="text-xs text-muted-foreground">Completed</p>
            </CardContent>
          </Card>
          <Card className="bg-warning/10 border-warning/20">
            <CardContent className="p-3 text-center">
              <p className="text-2xl font-bold text-warning">
                {activeJobs.length}
              </p>
              <p className="text-xs text-muted-foreground">Active</p>
            </CardContent>
          </Card>
          <Card className="bg-destructive/10 border-destructive/20">
            <CardContent className="p-3 text-center">
              <p className="text-2xl font-bold text-destructive">
                {cancelledJobs.length}
              </p>
              <p className="text-xs text-muted-foreground">Cancelled</p>
            </CardContent>
          </Card>
        </div>

        <Tabs defaultValue="all" className="w-full">
          <TabsList className="grid w-full grid-cols-4 mb-4">
            <TabsTrigger value="all">All</TabsTrigger>
            <TabsTrigger value="active">Active</TabsTrigger>
            <TabsTrigger value="completed">Done</TabsTrigger>
            <TabsTrigger value="cancelled">Cancelled</TabsTrigger>
          </TabsList>

          <TabsContent value="all">
            {bookings.length === 0 ? (
              <p className="text-center text-muted-foreground py-8">
                No jobs yet
              </p>
            ) : (
              bookings.map((booking) => (
                <JobCard key={booking.id} booking={booking} />
              ))
            )}
          </TabsContent>

          <TabsContent value="active">
            {activeJobs.length === 0 ? (
              <p className="text-center text-muted-foreground py-8">
                No active jobs
              </p>
            ) : (
              activeJobs.map((booking) => (
                <JobCard key={booking.id} booking={booking} />
              ))
            )}
          </TabsContent>

          <TabsContent value="completed">
            {completedJobs.length === 0 ? (
              <p className="text-center text-muted-foreground py-8">
                No completed jobs
              </p>
            ) : (
              completedJobs.map((booking) => (
                <JobCard key={booking.id} booking={booking} />
              ))
            )}
          </TabsContent>

          <TabsContent value="cancelled">
            {cancelledJobs.length === 0 ? (
              <p className="text-center text-muted-foreground py-8">
                No cancelled jobs
              </p>
            ) : (
              cancelledJobs.map((booking) => (
                <JobCard key={booking.id} booking={booking} />
              ))
            )}
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
