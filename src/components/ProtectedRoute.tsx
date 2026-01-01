import { ReactNode, useEffect, useState } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";

interface ProtectedRouteProps {
  children: ReactNode;
}

export function ProtectedRoute({ children }: ProtectedRouteProps) {
  const { user, profile, loading } = useAuth();
  const location = useLocation();
  const [providerStatus, setProviderStatus] = useState<{
    isVerified: boolean;
    kycStatus: string | null;
    loading: boolean;
  }>({ isVerified: false, kycStatus: null, loading: true });

  useEffect(() => {
    const checkProviderStatus = async () => {
      if (!user || profile?.role !== "provider") {
        setProviderStatus({ isVerified: false, kycStatus: null, loading: false });
        return;
      }

      const { data } = await supabase
        .from("service_providers")
        .select("is_verified, kyc_status")
        .eq("user_id", user.id)
        .maybeSingle();

      setProviderStatus({
        isVerified: data?.is_verified || false,
        kycStatus: data?.kyc_status || null,
        loading: false,
      });
    };

    if (user && profile) {
      checkProviderStatus();
    } else if (!loading) {
      setProviderStatus({ isVerified: false, kycStatus: null, loading: false });
    }
  }, [user, profile, loading]);

  if (loading || providerStatus.loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
          <p className="text-muted-foreground">Loading...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/auth" replace />;
  }

  // Check if provider needs to complete onboarding
  if (
    profile?.role === "provider" &&
    !providerStatus.isVerified &&
    location.pathname !== "/provider-onboarding"
  ) {
    return <Navigate to="/provider-onboarding" replace />;
  }

  return <>{children}</>;
}
