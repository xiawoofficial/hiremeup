import { useEffect, useState } from "react";
import {
  Eye,
  Search,
  Filter,
  MoreHorizontal,
  XCircle,
  RefreshCw,
  AlertTriangle,
} from "lucide-react";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { DataTable } from "@/components/admin/DataTable";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";

interface Booking {
  id: string;
  client_id: string;
  provider_id: string | null;
  service_type: string;
  status: string;
  description: string;
  address: string | null;
  scheduled_date: string | null;
  price: number | null;
  created_at: string;
  client_profile?: {
    full_name: string;
  };
  provider_profile?: {
    full_name: string;
  };
}

export default function AdminBookings() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);
  const { toast } = useToast();

  useEffect(() => {
    fetchBookings();
  }, []);

  const fetchBookings = async () => {
    // First fetch all bookings
    const { data: bookingsData, error: bookingsError } = await supabase
      .from("bookings")
      .select("*")
      .order("created_at", { ascending: false });

    if (bookingsError) {
      console.error("Error fetching bookings:", bookingsError);
      setLoading(false);
      return;
    }

    if (!bookingsData || bookingsData.length === 0) {
      setBookings([]);
      setLoading(false);
      return;
    }

    // Get unique user IDs
    const clientIds = [...new Set(bookingsData.map(b => b.client_id))];
    const providerIds = [...new Set(bookingsData.filter(b => b.provider_id).map(b => b.provider_id as string))];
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

    // Map bookings with profile names
    const bookingsWithProfiles = bookingsData.map(b => ({
      ...b,
      client_profile: { full_name: profileMap[b.client_id] || "Unknown" },
      provider_profile: b.provider_id ? { full_name: profileMap[b.provider_id] || "Unknown" } : null,
    }));

    setBookings(bookingsWithProfiles as Booking[]);
    setLoading(false);
  };

  const handleCancelBooking = async (bookingId: string) => {
    const { error } = await supabase
      .from("bookings")
      .update({ status: "cancelled" })
      .eq("id", bookingId);

    if (!error) {
      toast({
        title: "Booking cancelled",
        description: "The booking has been cancelled successfully.",
      });
      fetchBookings();
      setSelectedBooking(null);
    }
  };

  const getStatusBadge = (status: string) => {
    const variants: Record<string, "default" | "secondary" | "destructive" | "outline"> = {
      pending: "secondary",
      confirmed: "default",
      in_progress: "outline",
      completed: "default",
      cancelled: "destructive",
    };
    return (
      <Badge variant={variants[status] || "secondary"} className="capitalize">
        {status.replace("_", " ")}
      </Badge>
    );
  };

  const filteredBookings = bookings.filter((booking) => {
    const matchesSearch =
      booking.description?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      booking.client_profile?.full_name?.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === "all" || booking.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const columns = [
    {
      key: "id",
      header: "Booking ID",
      render: (booking: Booking) => (
        <span className="font-mono text-xs">{booking.id.slice(0, 8)}...</span>
      ),
    },
    {
      key: "client",
      header: "Client",
      render: (booking: Booking) => booking.client_profile?.full_name || "Unknown",
    },
    {
      key: "provider",
      header: "Provider",
      render: (booking: Booking) => booking.provider_profile?.full_name || "Unassigned",
    },
    {
      key: "service_type",
      header: "Service",
      render: (booking: Booking) => (
        <span className="capitalize">{booking.service_type.replace("_", " ")}</span>
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (booking: Booking) => getStatusBadge(booking.status),
    },
    {
      key: "price",
      header: "Price",
      render: (booking: Booking) =>
        booking.price ? `PKR ${booking.price}` : "Not set",
    },
    {
      key: "created_at",
      header: "Created",
      render: (booking: Booking) => new Date(booking.created_at).toLocaleDateString(),
    },
    {
      key: "actions",
      header: "Actions",
      render: (booking: Booking) => (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon">
              <MoreHorizontal className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={() => setSelectedBooking(booking)}>
              <Eye className="h-4 w-4 mr-2" /> View Details
            </DropdownMenuItem>
            <DropdownMenuItem>
              <RefreshCw className="h-4 w-4 mr-2" /> Reassign
            </DropdownMenuItem>
            <DropdownMenuItem>
              <AlertTriangle className="h-4 w-4 mr-2" /> Dispute
            </DropdownMenuItem>
            {booking.status !== "cancelled" && booking.status !== "completed" && (
              <DropdownMenuItem
                className="text-destructive"
                onClick={() => handleCancelBooking(booking.id)}
              >
                <XCircle className="h-4 w-4 mr-2" /> Cancel
              </DropdownMenuItem>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      ),
    },
  ];

  return (
    <AdminLayout>
      <div className="p-6 space-y-6">
        <div>
          <h1 className="text-2xl font-bold">Bookings</h1>
          <p className="text-muted-foreground">Manage all service bookings</p>
        </div>

        <div className="flex gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search bookings..."
              className="pl-9"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder="Filter by status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Status</SelectItem>
              <SelectItem value="pending">Pending</SelectItem>
              <SelectItem value="confirmed">Confirmed</SelectItem>
              <SelectItem value="in_progress">In Progress</SelectItem>
              <SelectItem value="completed">Completed</SelectItem>
              <SelectItem value="cancelled">Cancelled</SelectItem>
            </SelectContent>
          </Select>
          <Button variant="outline">
            <Filter className="h-4 w-4 mr-2" /> More Filters
          </Button>
        </div>

        <DataTable
          columns={columns}
          data={filteredBookings}
          loading={loading}
          emptyMessage="No bookings found"
        />

        {/* Booking Details Dialog */}
        <Dialog open={!!selectedBooking} onOpenChange={() => setSelectedBooking(null)}>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle>Booking Details</DialogTitle>
            </DialogHeader>
            {selectedBooking && (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-muted-foreground">Booking ID</p>
                    <p className="font-mono text-sm">{selectedBooking.id}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Status</p>
                    {getStatusBadge(selectedBooking.status)}
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Client</p>
                    <p className="font-medium">
                      {selectedBooking.client_profile?.full_name || "Unknown"}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Provider</p>
                    <p className="font-medium">
                      {selectedBooking.provider_profile?.full_name || "Unassigned"}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Service</p>
                    <p className="capitalize">
                      {selectedBooking.service_type.replace("_", " ")}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Price</p>
                    <p>{selectedBooking.price ? `PKR ${selectedBooking.price}` : "Not set"}</p>
                  </div>
                </div>

                <div>
                  <p className="text-sm text-muted-foreground">Description</p>
                  <p className="text-sm">{selectedBooking.description}</p>
                </div>

                {selectedBooking.address && (
                  <div>
                    <p className="text-sm text-muted-foreground">Address</p>
                    <p className="text-sm">{selectedBooking.address}</p>
                  </div>
                )}

                <div className="flex gap-2">
                  <Button variant="outline" className="flex-1">
                    <RefreshCw className="h-4 w-4 mr-2" /> Reassign Provider
                  </Button>
                  {selectedBooking.status !== "cancelled" &&
                    selectedBooking.status !== "completed" && (
                      <Button
                        variant="destructive"
                        className="flex-1"
                        onClick={() => handleCancelBooking(selectedBooking.id)}
                      >
                        <XCircle className="h-4 w-4 mr-2" /> Cancel Booking
                      </Button>
                    )}
                </div>
              </div>
            )}
          </DialogContent>
        </Dialog>
      </div>
    </AdminLayout>
  );
}
