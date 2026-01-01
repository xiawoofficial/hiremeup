import { useEffect, useState } from "react";
import {
  DollarSign,
  TrendingUp,
  Calendar,
  Download,
  ArrowUpRight,
} from "lucide-react";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { StatsCard } from "@/components/admin/StatsCard";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  AreaChart,
  Area,
} from "recharts";
import { Skeleton } from "@/components/ui/skeleton";
import { format, subDays, startOfMonth, endOfMonth, subMonths, startOfWeek, endOfWeek, startOfQuarter, endOfQuarter, startOfYear, endOfYear } from "date-fns";

interface TopProvider {
  name: string;
  earnings: number;
  jobs: number;
  commission: number;
}

interface MonthlyData {
  month: string;
  revenue: number;
  commission: number;
}

export default function AdminEarnings() {
  const [totalRevenue, setTotalRevenue] = useState(0);
  const [totalCommission, setTotalCommission] = useState(0);
  const [avgOrderValue, setAvgOrderValue] = useState(0);
  const [pendingPayouts, setPendingPayouts] = useState(0);
  const [topProviders, setTopProviders] = useState<TopProvider[]>([]);
  const [monthlyData, setMonthlyData] = useState<MonthlyData[]>([]);
  const [loading, setLoading] = useState(true);
  const [period, setPeriod] = useState("month");
  const [commissionRate, setCommissionRate] = useState(0.1); // 10% default

  useEffect(() => {
    fetchEarnings();
  }, [period]);

  const getDateRange = () => {
    const now = new Date();
    switch (period) {
      case "week":
        return { start: startOfWeek(now), end: endOfWeek(now) };
      case "month":
        return { start: startOfMonth(now), end: endOfMonth(now) };
      case "quarter":
        return { start: startOfQuarter(now), end: endOfQuarter(now) };
      case "year":
        return { start: startOfYear(now), end: endOfYear(now) };
      default:
        return { start: startOfMonth(now), end: endOfMonth(now) };
    }
  };

  const fetchEarnings = async () => {
    setLoading(true);
    const { start, end } = getDateRange();

    try {
      // Fetch completed bookings for the period
      const { data: bookings } = await supabase
        .from("bookings")
        .select("id, price, provider_id, created_at, status")
        .eq("status", "completed")
        .gte("created_at", start.toISOString())
        .lte("created_at", end.toISOString());

      // Calculate totals
      const completedWithPrice = bookings?.filter(b => b.price) || [];
      const revenue = completedWithPrice.reduce((sum, b) => sum + (Number(b.price) || 0), 0);
      const commission = revenue * commissionRate;
      const avg = completedWithPrice.length > 0 ? revenue / completedWithPrice.length : 0;

      setTotalRevenue(revenue);
      setTotalCommission(commission);
      setAvgOrderValue(avg);

      // Calculate pending payouts (confirmed/on_the_way bookings with price)
      const { data: pendingBookings } = await supabase
        .from("bookings")
        .select("price")
        .in("status", ["confirmed", "on_the_way"])
        .not("price", "is", null);

      const pending = pendingBookings?.reduce((sum, b) => sum + (Number(b.price) || 0), 0) || 0;
      setPendingPayouts(pending);

      // Calculate top providers
      if (bookings && bookings.length > 0) {
        const providerEarnings: Record<string, { earnings: number; jobs: number }> = {};
        
        bookings.forEach(b => {
          if (b.provider_id && b.price) {
            if (!providerEarnings[b.provider_id]) {
              providerEarnings[b.provider_id] = { earnings: 0, jobs: 0 };
            }
            providerEarnings[b.provider_id].earnings += Number(b.price) || 0;
            providerEarnings[b.provider_id].jobs += 1;
          }
        });

        // Get provider names
        const providerIds = Object.keys(providerEarnings);
        const { data: profiles } = await supabase
          .from("profiles")
          .select("user_id, full_name")
          .in("user_id", providerIds);

        const nameMap: Record<string, string> = {};
        profiles?.forEach(p => {
          nameMap[p.user_id] = p.full_name;
        });

        const topProvidersData: TopProvider[] = Object.entries(providerEarnings)
          .map(([id, data]) => ({
            name: nameMap[id] || "Unknown Provider",
            earnings: data.earnings,
            jobs: data.jobs,
            commission: data.earnings * commissionRate,
          }))
          .sort((a, b) => b.earnings - a.earnings)
          .slice(0, 5);

        setTopProviders(topProvidersData);
      } else {
        setTopProviders([]);
      }

      // Calculate monthly data for charts (last 6 months)
      const monthlyStats: MonthlyData[] = [];
      for (let i = 5; i >= 0; i--) {
        const monthStart = startOfMonth(subMonths(new Date(), i));
        const monthEnd = endOfMonth(subMonths(new Date(), i));
        
        const { data: monthBookings } = await supabase
          .from("bookings")
          .select("price")
          .eq("status", "completed")
          .gte("created_at", monthStart.toISOString())
          .lte("created_at", monthEnd.toISOString());

        const monthRevenue = monthBookings?.reduce((sum, b) => sum + (Number(b.price) || 0), 0) || 0;
        
        monthlyStats.push({
          month: format(monthStart, "MMM"),
          revenue: monthRevenue,
          commission: monthRevenue * commissionRate,
        });
      }
      setMonthlyData(monthlyStats);

    } catch (error) {
      console.error("Error fetching earnings:", error);
    }

    setLoading(false);
  };

  if (loading) {
    return (
      <AdminLayout>
        <div className="p-6 space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold">Earnings & Commission</h1>
              <p className="text-muted-foreground">Track platform revenue and commission</p>
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {[...Array(4)].map((_, i) => (
              <Skeleton key={i} className="h-32 w-full" />
            ))}
          </div>
        </div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout>
      <div className="p-6 space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">Earnings & Commission</h1>
            <p className="text-muted-foreground">Track platform revenue and commission ({(commissionRate * 100).toFixed(0)}% commission rate)</p>
          </div>
          <div className="flex gap-2">
            <Select value={period} onValueChange={setPeriod}>
              <SelectTrigger className="w-[150px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="week">This Week</SelectItem>
                <SelectItem value="month">This Month</SelectItem>
                <SelectItem value="quarter">This Quarter</SelectItem>
                <SelectItem value="year">This Year</SelectItem>
              </SelectContent>
            </Select>
            <Button variant="outline">
              <Download className="h-4 w-4 mr-2" /> Export
            </Button>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatsCard
            title="Total Revenue"
            value={`PKR ${totalRevenue.toLocaleString()}`}
            change={`${(commissionRate * 100).toFixed(0)}% commission rate`}
            changeType="positive"
            icon={<DollarSign className="h-5 w-5 text-green-600" />}
            iconBg="bg-green-100"
          />
          <StatsCard
            title="Platform Commission"
            value={`PKR ${totalCommission.toLocaleString()}`}
            change={`Earned from ${topProviders.reduce((sum, p) => sum + p.jobs, 0)} completed jobs`}
            changeType="positive"
            icon={<TrendingUp className="h-5 w-5 text-blue-600" />}
            iconBg="bg-blue-100"
          />
          <StatsCard
            title="Average Order Value"
            value={`PKR ${avgOrderValue.toFixed(0)}`}
            change="Per completed booking"
            changeType="positive"
            icon={<ArrowUpRight className="h-5 w-5 text-purple-600" />}
            iconBg="bg-purple-100"
          />
          <StatsCard
            title="Pending Payouts"
            value={`PKR ${pendingPayouts.toLocaleString()}`}
            change="From active bookings"
            icon={<Calendar className="h-5 w-5 text-orange-600" />}
            iconBg="bg-orange-100"
          />
        </div>

        {/* Charts */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle>Revenue Trend</CardTitle>
              <CardDescription>Monthly revenue over time</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="h-[300px]">
                {monthlyData.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={monthlyData}>
                      <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                      <XAxis dataKey="month" className="text-xs" />
                      <YAxis className="text-xs" />
                      <Tooltip 
                        formatter={(value: number) => [`PKR ${value.toLocaleString()}`, 'Revenue']}
                      />
                      <Area
                        type="monotone"
                        dataKey="revenue"
                        stroke="hsl(142, 76%, 36%)"
                        fill="hsl(142, 76%, 36%)"
                        fillOpacity={0.2}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="flex items-center justify-center h-full text-muted-foreground">
                    No revenue data available
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Commission Earned</CardTitle>
              <CardDescription>Platform commission by month</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="h-[300px]">
                {monthlyData.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={monthlyData}>
                      <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                      <XAxis dataKey="month" className="text-xs" />
                      <YAxis className="text-xs" />
                      <Tooltip 
                        formatter={(value: number) => [`PKR ${value.toLocaleString()}`, 'Commission']}
                      />
                      <Line
                        type="monotone"
                        dataKey="commission"
                        stroke="hsl(199, 89%, 48%)"
                        strokeWidth={2}
                        dot={{ fill: "hsl(199, 89%, 48%)" }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="flex items-center justify-center h-full text-muted-foreground">
                    No commission data available
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Top Providers */}
        <Card>
          <CardHeader>
            <CardTitle>Top Earning Providers</CardTitle>
            <CardDescription>Providers with highest earnings this {period}</CardDescription>
          </CardHeader>
          <CardContent>
            {topProviders.length > 0 ? (
              <div className="space-y-4">
                {topProviders.map((provider, index) => (
                  <div
                    key={index}
                    className="flex items-center justify-between p-3 bg-muted/50 rounded-lg"
                  >
                    <div className="flex items-center gap-4">
                      <div className="w-8 h-8 bg-primary/10 rounded-full flex items-center justify-center font-semibold text-primary">
                        {index + 1}
                      </div>
                      <div>
                        <p className="font-medium">{provider.name}</p>
                        <p className="text-sm text-muted-foreground">
                          {provider.jobs} jobs completed
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold text-green-600">
                        PKR {provider.earnings.toLocaleString()}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        PKR {provider.commission.toFixed(0)} commission
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8 text-muted-foreground">
                No provider earnings data for this period
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </AdminLayout>
  );
}
