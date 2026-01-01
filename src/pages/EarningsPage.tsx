import { useState, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  TrendingUp,
  DollarSign,
  Calendar,
  ArrowUpRight,
  ArrowDownRight,
} from "lucide-react";
import { format, startOfWeek, startOfMonth, isThisWeek, isThisMonth } from "date-fns";

interface Earning {
  id: string;
  service_type: string;
  price: number;
  created_at: string;
  status: string;
}

export default function EarningsPage() {
  const { user } = useAuth();
  const [earnings, setEarnings] = useState<Earning[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchEarnings = async () => {
      if (!user) return;

      const { data, error } = await supabase
        .from("bookings")
        .select("id, service_type, price, created_at, status")
        .eq("provider_id", user.id)
        .eq("status", "completed")
        .order("created_at", { ascending: false });

      if (!error && data) {
        setEarnings(data.filter((e) => e.price !== null) as Earning[]);
      }
      setLoading(false);
    };

    fetchEarnings();
  }, [user]);

  const totalEarnings = earnings.reduce((sum, e) => sum + (e.price || 0), 0);
  const weeklyEarnings = earnings
    .filter((e) => isThisWeek(new Date(e.created_at)))
    .reduce((sum, e) => sum + (e.price || 0), 0);
  const monthlyEarnings = earnings
    .filter((e) => isThisMonth(new Date(e.created_at)))
    .reduce((sum, e) => sum + (e.price || 0), 0);

  const formatServiceType = (type: string) => {
    return type.charAt(0).toUpperCase() + type.slice(1);
  };

  const EarningItem = ({ earning }: { earning: Earning }) => (
    <div className="flex items-center justify-between py-3 border-b border-border last:border-0">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
          <DollarSign className="w-5 h-5 text-primary" />
        </div>
        <div>
          <p className="font-medium text-foreground">
            {formatServiceType(earning.service_type)} Job
          </p>
          <p className="text-xs text-muted-foreground">
            {format(new Date(earning.created_at), "MMM dd, yyyy")}
          </p>
        </div>
      </div>
      <span className="text-lg font-bold text-primary flex items-center gap-1">
        <ArrowUpRight className="w-4 h-4" />
        PKR {earning.price.toFixed(0)}
      </span>
    </div>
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
        <h1>Earnings</h1>
      </header>

      <div className="p-4">
        {/* Total Earnings Card */}
        <Card className="bg-gradient-to-br from-primary to-primary/80 text-primary-foreground mb-6">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <span className="text-sm opacity-90">Total Earnings</span>
              <TrendingUp className="w-5 h-5" />
            </div>
            <p className="text-4xl font-bold">PKR {totalEarnings.toFixed(0)}</p>
            <p className="text-sm opacity-75 mt-1">
              From {earnings.length} completed jobs
            </p>
          </CardContent>
        </Card>

        {/* Weekly & Monthly Stats */}
        <div className="grid grid-cols-2 gap-3 mb-6">
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-2 mb-2">
                <Calendar className="w-4 h-4 text-muted-foreground" />
                <span className="text-sm text-muted-foreground">This Week</span>
              </div>
              <p className="text-2xl font-bold text-foreground">
                PKR {weeklyEarnings.toFixed(0)}
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-2 mb-2">
                <Calendar className="w-4 h-4 text-muted-foreground" />
                <span className="text-sm text-muted-foreground">This Month</span>
              </div>
              <p className="text-2xl font-bold text-foreground">
                PKR {monthlyEarnings.toFixed(0)}
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Earnings History */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-lg">Recent Earnings</CardTitle>
          </CardHeader>
          <CardContent>
            {earnings.length === 0 ? (
              <p className="text-center text-muted-foreground py-8">
                No earnings yet. Complete jobs to start earning!
              </p>
            ) : (
              <div className="divide-y divide-border">
                {earnings.slice(0, 10).map((earning) => (
                  <EarningItem key={earning.id} earning={earning} />
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
