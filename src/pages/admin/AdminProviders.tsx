import { useEffect, useState } from "react";
import {
  Eye,
  Ban,
  Search,
  Filter,
  MoreHorizontal,
  Star,
  MapPin,
  Wifi,
  WifiOff,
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
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

interface Provider {
  id: string;
  user_id: string;
  service_type: string;
  rating: number;
  total_jobs: number;
  is_online: boolean;
  is_verified: boolean;
  kyc_status: string;
  hourly_rate: number;
  experience_years: number;
  bio: string;
  created_at: string;
  profile?: {
    full_name: string;
    phone: string;
    avatar_url: string;
  };
  // Calculated from bookings
  actual_jobs: number;
  actual_rating: number | null;
}

export default function AdminProviders() {
  const [providers, setProviders] = useState<Provider[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [serviceFilter, setServiceFilter] = useState("all");
  const [selectedProvider, setSelectedProvider] = useState<Provider | null>(null);
  const { toast } = useToast();

  useEffect(() => {
    fetchProviders();
  }, []);

  const fetchProviders = async () => {
    // Fetch service providers
    const { data: providersData, error: providersError } = await supabase
      .from("service_providers")
      .select("*")
      .order("created_at", { ascending: false });

    if (providersError || !providersData) {
      console.error("Error fetching providers:", providersError);
      setLoading(false);
      return;
    }

    // Fetch profiles for all providers
    const userIds = providersData.map(p => p.user_id);
    const { data: profilesData } = await supabase
      .from("profiles")
      .select("user_id, full_name, phone, avatar_url")
      .in("user_id", userIds);

    // Fetch actual job counts and ratings from bookings
    const { data: bookingsData } = await supabase
      .from("bookings")
      .select("provider_id, rating, status")
      .in("provider_id", userIds);

    // Calculate actual jobs and ratings per provider
    const providerStats = userIds.reduce((acc, id) => {
      const providerBookings = bookingsData?.filter(b => b.provider_id === id) || [];
      const completedJobs = providerBookings.filter(b => b.status === 'completed').length;
      const ratingsWithValue = providerBookings.filter(b => b.rating !== null && b.rating !== undefined);
      const avgRating = ratingsWithValue.length > 0 
        ? ratingsWithValue.reduce((sum, b) => sum + (b.rating || 0), 0) / ratingsWithValue.length 
        : null;
      acc[id] = { jobs: completedJobs, rating: avgRating };
      return acc;
    }, {} as Record<string, { jobs: number; rating: number | null }>);

    // Map profiles and stats to providers
    const providersWithProfiles = providersData.map(provider => ({
      ...provider,
      profile: profilesData?.find(p => p.user_id === provider.user_id) || null,
      actual_jobs: providerStats[provider.user_id]?.jobs || 0,
      actual_rating: providerStats[provider.user_id]?.rating
    }));

    setProviders(providersWithProfiles as unknown as Provider[]);
    setLoading(false);
  };

  const handleForceOffline = async (providerId: string) => {
    const { error } = await supabase
      .from("service_providers")
      .update({ is_online: false })
      .eq("id", providerId);

    if (!error) {
      toast({
        title: "Provider forced offline",
        description: "The provider has been set to offline status.",
      });
      fetchProviders();
    }
  };

  const filteredProviders = providers.filter((provider) => {
    const matchesSearch = provider.profile?.full_name
      ?.toLowerCase()
      .includes(searchQuery.toLowerCase());
    const matchesService =
      serviceFilter === "all" || provider.service_type === serviceFilter;
    return matchesSearch && matchesService;
  });

  const columns = [
    {
      key: "provider",
      header: "Provider",
      render: (provider: Provider) => (
        <div className="flex items-center gap-3">
          <Avatar className="h-10 w-10">
            <AvatarImage src={provider.profile?.avatar_url} />
            <AvatarFallback>
              {provider.profile?.full_name?.charAt(0) || "P"}
            </AvatarFallback>
          </Avatar>
          <div>
            <p className="font-medium">{provider.profile?.full_name || "Unknown"}</p>
            <p className="text-xs text-muted-foreground capitalize">
              {provider.service_type.replace("_", " ")}
            </p>
          </div>
        </div>
      ),
    },
    {
      key: "rating",
      header: "Rating",
      render: (provider: Provider) => (
        <div className="flex items-center gap-1">
          <Star className="h-4 w-4 text-yellow-500 fill-yellow-500" />
          <span>{provider.actual_rating !== null ? provider.actual_rating.toFixed(1) : "N/A"}</span>
        </div>
      ),
    },
    {
      key: "jobs",
      header: "Jobs",
      render: (provider: Provider) => provider.actual_jobs || 0,
    },
    {
      key: "status",
      header: "Status",
      render: (provider: Provider) => (
        <div className="flex items-center gap-2">
          {provider.is_online ? (
            <Badge variant="default" className="bg-green-500">
              <Wifi className="h-3 w-3 mr-1" /> Online
            </Badge>
          ) : (
            <Badge variant="secondary">
              <WifiOff className="h-3 w-3 mr-1" /> Offline
            </Badge>
          )}
        </div>
      ),
    },
    {
      key: "verified",
      header: "Verified",
      render: (provider: Provider) => (
        <Badge variant={provider.is_verified ? "default" : "secondary"}>
          {provider.is_verified ? "Verified" : "Pending"}
        </Badge>
      ),
    },
    {
      key: "actions",
      header: "Actions",
      render: (provider: Provider) => (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon">
              <MoreHorizontal className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={() => setSelectedProvider(provider)}>
              <Eye className="h-4 w-4 mr-2" /> View Details
            </DropdownMenuItem>
            {provider.is_online && (
              <DropdownMenuItem onClick={() => handleForceOffline(provider.id)}>
                <WifiOff className="h-4 w-4 mr-2" /> Force Offline
              </DropdownMenuItem>
            )}
            <DropdownMenuItem className="text-destructive">
              <Ban className="h-4 w-4 mr-2" /> Suspend Provider
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      ),
    },
  ];

  return (
    <AdminLayout>
      <div className="p-6 space-y-6">
        <div>
          <h1 className="text-2xl font-bold">Service Providers</h1>
          <p className="text-muted-foreground">Manage provider profiles and status</p>
        </div>

        <div className="flex gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search providers..."
              className="pl-9"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          <Select value={serviceFilter} onValueChange={setServiceFilter}>
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder="Service type" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Services</SelectItem>
              <SelectItem value="plumber">Plumber</SelectItem>
              <SelectItem value="electrician">Electrician</SelectItem>
              <SelectItem value="carpenter">Carpenter</SelectItem>
              <SelectItem value="painter">Painter</SelectItem>
              <SelectItem value="hvac">HVAC</SelectItem>
              <SelectItem value="handyman">Handyman</SelectItem>
            </SelectContent>
          </Select>
          <Button variant="outline">
            <Filter className="h-4 w-4 mr-2" /> More Filters
          </Button>
        </div>

        <DataTable
          columns={columns}
          data={filteredProviders}
          loading={loading}
          emptyMessage="No providers found"
        />

        {/* Provider Details Dialog */}
        <Dialog open={!!selectedProvider} onOpenChange={() => setSelectedProvider(null)}>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle>Provider Details</DialogTitle>
            </DialogHeader>
            {selectedProvider && (
              <div className="space-y-6">
                <div className="flex items-center gap-4">
                  <Avatar className="h-20 w-20">
                    <AvatarImage src={selectedProvider.profile?.avatar_url} />
                    <AvatarFallback className="text-2xl">
                      {selectedProvider.profile?.full_name?.charAt(0)}
                    </AvatarFallback>
                  </Avatar>
                  <div>
                    <h3 className="font-semibold text-lg">
                      {selectedProvider.profile?.full_name}
                    </h3>
                    <p className="text-muted-foreground capitalize">
                      {selectedProvider.service_type.replace("_", " ")}
                    </p>
                    <div className="flex items-center gap-2 mt-1">
                      <Star className="h-4 w-4 text-yellow-500 fill-yellow-500" />
                      <span>{selectedProvider.actual_rating !== null ? selectedProvider.actual_rating.toFixed(1) : "N/A"}</span>
                      <span className="text-muted-foreground">
                        ({selectedProvider.actual_jobs} jobs)
                      </span>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-muted/50 rounded-lg p-3">
                    <p className="text-sm text-muted-foreground">Hourly Rate</p>
                    <p className="font-semibold">
                      PKR {selectedProvider.hourly_rate || "N/A"}
                    </p>
                  </div>
                  <div className="bg-muted/50 rounded-lg p-3">
                    <p className="text-sm text-muted-foreground">Experience</p>
                    <p className="font-semibold">
                      {selectedProvider.experience_years || 0} years
                    </p>
                  </div>
                  <div className="bg-muted/50 rounded-lg p-3">
                    <p className="text-sm text-muted-foreground">Status</p>
                    <p className="font-semibold">
                      {selectedProvider.is_online ? "Online" : "Offline"}
                    </p>
                  </div>
                  <div className="bg-muted/50 rounded-lg p-3">
                    <p className="text-sm text-muted-foreground">Verification</p>
                    <p className="font-semibold capitalize">
                      {selectedProvider.kyc_status || "Pending"}
                    </p>
                  </div>
                </div>

                {selectedProvider.bio && (
                  <div>
                    <p className="text-sm font-medium mb-1">Bio</p>
                    <p className="text-sm text-muted-foreground">{selectedProvider.bio}</p>
                  </div>
                )}

                <div className="flex gap-2">
                  {selectedProvider.is_online && (
                    <Button
                      variant="outline"
                      className="flex-1"
                      onClick={() => {
                        handleForceOffline(selectedProvider.id);
                        setSelectedProvider(null);
                      }}
                    >
                      <WifiOff className="h-4 w-4 mr-2" /> Force Offline
                    </Button>
                  )}
                  <Button variant="destructive" className="flex-1">
                    <Ban className="h-4 w-4 mr-2" /> Suspend
                  </Button>
                </div>
              </div>
            )}
          </DialogContent>
        </Dialog>
      </div>
    </AdminLayout>
  );
}
