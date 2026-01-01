import { useEffect, useState, useCallback } from "react";
import { Eye, Ban, CheckCircle, Search, Filter, MoreHorizontal, Loader2 } from "lucide-react";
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

interface User {
  id: string;
  user_id: string;
  full_name: string;
  phone: string | null;
  avatar_url: string | null;
  role: string;
  created_at: string;
  is_suspended?: boolean;
}

interface KYCRequest {
  id: string;
  user_id: string;
  status: string;
  profile_picture_url: string;
  id_front_url: string;
  id_back_url: string;
  created_at: string;
  profile?: {
    full_name: string;
    phone: string;
  };
}

// Safe image error handler component to avoid XSS
const SafeImageWithFallback = ({ 
  src, 
  alt, 
  className,
  fallbackText = "Image not available"
}: { 
  src: string; 
  alt: string; 
  className: string;
  fallbackText?: string;
}) => {
  const [hasError, setHasError] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  
  if (hasError) {
    return (
      <div className={`${className} flex items-center justify-center bg-muted text-muted-foreground text-sm`}>
        {fallbackText}
      </div>
    );
  }
  
  return (
    <>
      {isLoading && (
        <div className={`${className} flex items-center justify-center bg-muted`}>
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </div>
      )}
      <img
        src={src}
        alt={alt}
        className={`${className} ${isLoading ? 'hidden' : ''}`}
        onError={() => setHasError(true)}
        onLoad={() => setIsLoading(false)}
      />
    </>
  );
};

export default function AdminUsers() {
  const [users, setUsers] = useState<User[]>([]);
  const [kycRequests, setKycRequests] = useState<KYCRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [selectedKyc, setSelectedKyc] = useState<KYCRequest | null>(null);
  const [kycFilter, setKycFilter] = useState("all");
  const { toast } = useToast();

  useEffect(() => {
    fetchUsers();
    fetchKycRequests();
  }, []);

  const fetchUsers = async () => {
    const { data, error } = await supabase
      .from("profiles")
      .select("*")
      .eq("role", "client")
      .order("created_at", { ascending: false });

    if (!error && data) {
      setUsers(data);
    }
    setLoading(false);
  };

  // Function to get signed URL for KYC documents (private bucket)
  const getSignedUrl = useCallback(async (fullUrl: string): Promise<string | null> => {
    try {
      // Only get signed URL for kyc-documents bucket (private)
      // profile-pictures bucket is public, no signed URL needed
      if (!fullUrl.includes('kyc-documents/')) {
        return fullUrl; // Return as-is for public buckets
      }
      
      // Extract just the path after bucket name: userId/filename.ext
      const match = fullUrl.match(/kyc-documents\/([^?]+)/);
      const storagePath = match ? match[1] : null;
      
      if (!storagePath) {
        console.error('Could not extract path from URL:', fullUrl);
        return null;
      }
      
      const { data, error } = await supabase.functions.invoke('get-kyc-signed-url', {
        body: { path: storagePath }
      });
      
      if (error || !data?.signedUrl) {
        console.error('Failed to get signed URL:', error, data);
        return null;
      }
      
      return data.signedUrl;
    } catch (err) {
      console.error('Error getting signed URL:', err);
      return null;
    }
  }, []);

  const fetchKycRequests = async () => {
    // Fetch KYC requests
    const { data: kycData, error: kycError } = await supabase
      .from("kyc_requests")
      .select("*")
      .order("created_at", { ascending: false });

    if (kycError || !kycData) {
      console.error("Error fetching KYC requests:", kycError);
      return;
    }

    // Fetch profiles for each KYC request
    const userIds = kycData.map(kyc => kyc.user_id);
    const { data: profilesData } = await supabase
      .from("profiles")
      .select("user_id, full_name, phone")
      .in("user_id", userIds);

    // Map profiles to KYC requests
    const kycWithProfiles = kycData.map(kyc => ({
      ...kyc,
      profile: profilesData?.find(p => p.user_id === kyc.user_id) || null
    }));

    setKycRequests(kycWithProfiles as KYCRequest[]);
  };

  const handleKycAction = async (kycId: string, userId: string, status: "approved" | "declined") => {
    const { error: kycError } = await supabase
      .from("kyc_requests")
      .update({ status })
      .eq("id", kycId);

    if (!kycError) {
      await supabase
        .from("service_providers")
        .update({ 
          is_verified: status === "approved",
          kyc_status: status 
        })
        .eq("user_id", userId);

      toast({
        title: `KYC ${status}`,
        description: `The verification request has been ${status}.`,
      });
      fetchKycRequests();
      setSelectedKyc(null);
    }
  };

  const filteredUsers = users.filter((user) =>
    user.full_name?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const filteredKyc = kycRequests.filter((kyc) =>
    kycFilter === "all" ? true : kyc.status === kycFilter
  );

  const userColumns = [
    {
      key: "avatar",
      header: "User",
      render: (user: User) => (
        <div className="flex items-center gap-3">
          <Avatar className="h-8 w-8">
            <AvatarImage src={user.avatar_url || undefined} />
            <AvatarFallback>{user.full_name?.charAt(0) || "U"}</AvatarFallback>
          </Avatar>
          <div>
            <p className="font-medium">{user.full_name}</p>
            <p className="text-xs text-muted-foreground">{user.phone || "No phone"}</p>
          </div>
        </div>
      ),
    },
    {
      key: "created_at",
      header: "Joined",
      render: (user: User) => new Date(user.created_at).toLocaleDateString(),
    },
    {
      key: "status",
      header: "Status",
      render: (user: User) => (
        <Badge variant={user.is_suspended ? "destructive" : "default"}>
          {user.is_suspended ? "Suspended" : "Active"}
        </Badge>
      ),
    },
    {
      key: "actions",
      header: "Actions",
      render: (user: User) => (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon">
              <MoreHorizontal className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={() => setSelectedUser(user)}>
              <Eye className="h-4 w-4 mr-2" /> View Details
            </DropdownMenuItem>
            <DropdownMenuItem className="text-destructive">
              <Ban className="h-4 w-4 mr-2" /> Suspend Account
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
          <h1 className="text-2xl font-bold">Service Takers</h1>
          <p className="text-muted-foreground">Manage users and verification requests</p>
        </div>

        <Tabs defaultValue="users" className="space-y-4">
          <TabsList>
            <TabsTrigger value="users">All Users</TabsTrigger>
            <TabsTrigger value="kyc">
              KYC Requests
              {kycRequests.filter((k) => k.status === "pending").length > 0 && (
                <Badge variant="destructive" className="ml-2">
                  {kycRequests.filter((k) => k.status === "pending").length}
                </Badge>
              )}
            </TabsTrigger>
          </TabsList>

          <TabsContent value="users" className="space-y-4">
            <div className="flex gap-4">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search users..."
                  className="pl-9"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>
              <Button variant="outline">
                <Filter className="h-4 w-4 mr-2" /> Filter
              </Button>
            </div>

            <DataTable
              columns={userColumns}
              data={filteredUsers}
              loading={loading}
              emptyMessage="No users found"
            />
          </TabsContent>

          <TabsContent value="kyc" className="space-y-4">
            <div className="flex gap-4">
              <Select value={kycFilter} onValueChange={setKycFilter}>
                <SelectTrigger className="w-[180px]">
                  <SelectValue placeholder="Filter by status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Requests</SelectItem>
                  <SelectItem value="pending">Pending</SelectItem>
                  <SelectItem value="approved">Approved</SelectItem>
                  <SelectItem value="declined">Declined</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="grid gap-4">
              {filteredKyc.map((kyc) => (
                <div
                  key={kyc.id}
                  className="bg-card border border-border rounded-lg p-4 flex items-center justify-between"
                >
                  <div className="flex items-center gap-4">
                    <Avatar>
                      <AvatarImage src={kyc.profile_picture_url} />
                      <AvatarFallback>
                        {kyc.profile?.full_name?.charAt(0) || "U"}
                      </AvatarFallback>
                    </Avatar>
                    <div>
                      <p className="font-medium">{kyc.profile?.full_name || "Unknown"}</p>
                      <p className="text-sm text-muted-foreground">
                        Submitted {new Date(kyc.created_at).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <Badge
                      variant={
                        kyc.status === "pending"
                          ? "secondary"
                          : kyc.status === "approved"
                          ? "default"
                          : "destructive"
                      }
                    >
                      {kyc.status}
                    </Badge>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setSelectedKyc(kyc)}
                    >
                      Review
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </TabsContent>
        </Tabs>

        {/* User Details Dialog */}
        <Dialog open={!!selectedUser} onOpenChange={() => setSelectedUser(null)}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>User Details</DialogTitle>
            </DialogHeader>
            {selectedUser && (
              <div className="space-y-4">
                <div className="flex items-center gap-4">
                  <Avatar className="h-16 w-16">
                    <AvatarImage src={selectedUser.avatar_url || undefined} />
                    <AvatarFallback className="text-xl">
                      {selectedUser.full_name?.charAt(0)}
                    </AvatarFallback>
                  </Avatar>
                  <div>
                    <h3 className="font-semibold text-lg">{selectedUser.full_name}</h3>
                    <p className="text-muted-foreground">{selectedUser.phone || "No phone"}</p>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <p className="text-muted-foreground">User ID</p>
                    <p className="font-mono text-xs">{selectedUser.user_id}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Joined</p>
                    <p>{new Date(selectedUser.created_at).toLocaleDateString()}</p>
                  </div>
                </div>
                <div className="flex gap-2">
                  <Button variant="destructive" className="flex-1">
                    <Ban className="h-4 w-4 mr-2" /> Suspend Account
                  </Button>
                </div>
              </div>
            )}
          </DialogContent>
        </Dialog>

        {/* KYC Review Dialog */}
        <Dialog open={!!selectedKyc} onOpenChange={() => setSelectedKyc(null)}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Review KYC Request</DialogTitle>
            </DialogHeader>
            {selectedKyc && (
              <KycReviewContent
                kyc={selectedKyc}
                onApprove={() => handleKycAction(selectedKyc.id, selectedKyc.user_id, "approved")}
                onDecline={() => handleKycAction(selectedKyc.id, selectedKyc.user_id, "declined")}
                getSignedUrl={getSignedUrl}
              />
            )}
          </DialogContent>
        </Dialog>
      </div>
    </AdminLayout>
  );
}

// Separate component for KYC review to handle signed URLs
const KycReviewContent = ({ 
  kyc, 
  onApprove, 
  onDecline,
  getSignedUrl 
}: { 
  kyc: KYCRequest; 
  onApprove: () => void; 
  onDecline: () => void;
  getSignedUrl: (path: string) => Promise<string | null>;
}) => {
  const [signedUrls, setSignedUrls] = useState<{
    idFront: string | null;
    idBack: string | null;
    profile: string | null;
  }>({ idFront: null, idBack: null, profile: null });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadSignedUrls = async () => {
      setLoading(true);
      // Only KYC docs need signed URLs (private bucket)
      // Profile picture is in public bucket, use directly
      const [idFront, idBack] = await Promise.all([
        getSignedUrl(kyc.id_front_url),
        getSignedUrl(kyc.id_back_url),
      ]);
      setSignedUrls({ 
        idFront, 
        idBack, 
        profile: kyc.profile_picture_url // Public bucket, no signed URL needed
      });
      setLoading(false);
    };
    loadSignedUrls();
  }, [kyc, getSignedUrl]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-8">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-4">
        <Avatar className="h-16 w-16">
          <AvatarImage src={signedUrls.profile || undefined} />
          <AvatarFallback>
            {kyc.profile?.full_name?.charAt(0)}
          </AvatarFallback>
        </Avatar>
        <div>
          <h3 className="font-semibold">{kyc.profile?.full_name}</h3>
          <p className="text-muted-foreground text-sm">{kyc.profile?.phone}</p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <p className="text-sm font-medium mb-2">ID Front</p>
          <SafeImageWithFallback
            src={signedUrls.idFront || ""}
            alt="ID Front"
            className="rounded-lg border w-full h-40 object-cover"
          />
        </div>
        <div>
          <p className="text-sm font-medium mb-2">ID Back</p>
          <SafeImageWithFallback
            src={signedUrls.idBack || ""}
            alt="ID Back"
            className="rounded-lg border w-full h-40 object-cover"
          />
        </div>
      </div>

      <div>
        <p className="text-sm font-medium mb-2">Profile Picture</p>
        <SafeImageWithFallback
          src={signedUrls.profile || ""}
          alt="Profile"
          className="rounded-lg border w-32 h-32 object-cover"
        />
      </div>

      {kyc.status === "pending" && (
        <div className="flex gap-2">
          <Button className="flex-1" onClick={onApprove}>
            <CheckCircle className="h-4 w-4 mr-2" /> Approve
          </Button>
          <Button variant="destructive" className="flex-1" onClick={onDecline}>
            <Ban className="h-4 w-4 mr-2" /> Decline
          </Button>
        </div>
      )}
    </div>
  );
};
