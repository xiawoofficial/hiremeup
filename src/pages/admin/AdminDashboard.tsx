import { useEffect, useState } from "react";
import {
  Users,
  Briefcase,
  Calendar,
  DollarSign,
  TrendingUp,
  Clock,
  CheckCircle,
  XCircle,
} from "lucide-react";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { StatsCard } from "@/components/admin/StatsCard";
import { supabase } from "@/integrations/supabase/client";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
} from "recharts";

interface DashboardStats {
  totalUsers: number;
  totalProviders: number;
  totalBookings: number;
  pendingKyc: number;
  totalRevenue: number;
  completedJobs: number;
  cancelledJobs: number;
  pendingJobs: number;
}

const bookingTrends = [
  { name: "Mon", bookings: 12 },
  { name: "Tue", bookings: 19 },
  { name: "Wed", bookings: 15 },
  { name: "Thu", bookings: 22 },
  { name: "Fri", bookings: 28 },
  { name: "Sat", bookings: 35 },
  { name: "Sun", bookings: 18 },
];

const serviceDistribution = [
  { name: "Plumber", value: 30, color: "hsl(199, 89%, 48%)" },
  { name: "Electrician", value: 25, color: "hsl(45, 93%, 47%)" },
  { name: "Carpenter", value: 20, color: "hsl(25, 95%, 53%)" },
  { name: "Painter", value: 15, color: "hsl(280, 67%, 60%)" },
  { name: "Handyman", value: 10, color: "hsl(220, 9%, 46%)" },
];

export default function AdminDashboard() {
  const [stats, setStats] = useState<DashboardStats>({
    totalUsers: 0,
    totalProviders: 0,
    totalBookings: 0,
    pendingKyc: 0,
    totalRevenue: 0,
    completedJobs: 0,
    cancelledJobs: 0,
    pendingJobs: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        // Fetch users count (clients)
        const { count: usersCount } = await supabase
          .from("profiles")
          .select("*", { count: "exact", head: true })
          .eq("role", "client");

        // Fetch providers count
        const { count: providersCount } = await supabase
          .from("service_providers")
          .select("*", { count: "exact", head: true });

        // Fetch bookings count
        const { count: bookingsCount } = await supabase
          .from("bookings")
          .select("*", { count: "exact", head: true });

        // Fetch pending KYC
        const { count: pendingKycCount } = await supabase
          .from("kyc_requests")
          .select("*", { count: "exact", head: true })
          .eq("status", "pending");

        // Fetch booking stats
        const { count: completedCount } = await supabase
          .from("bookings")
          .select("*", { count: "exact", head: true })
          .eq("status", "completed");

        const { count: cancelledCount } = await supabase
          .from("bookings")
          .select("*", { count: "exact", head: true })
          .eq("status", "cancelled");

        const { count: pendingCount } = await supabase
          .from("bookings")
          .select("*", { count: "exact", head: true })
          .eq("status", "pending");

        // Fetch revenue
        const { data: revenueData } = await supabase
          .from("bookings")
          .select("price")
          .eq("status", "completed");

        const totalRevenue = revenueData?.reduce((sum, b) => sum + (Number(b.price) || 0), 0) || 0;

        setStats({
          totalUsers: usersCount || 0,
          totalProviders: providersCount || 0,
          totalBookings: bookingsCount || 0,
          pendingKyc: pendingKycCount || 0,
          totalRevenue,
          completedJobs: completedCount || 0,
          cancelledJobs: cancelledCount || 0,
          pendingJobs: pendingCount || 0,
        });
      } catch (error) {
        console.error("Error fetching stats:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchStats();
  }, []);

  return (
    <AdminLayout>
      <div className="p-6 space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-2xl font-bold">Dashboard</h1>
          <p className="text-muted-foreground">Welcome back! Here's what's happening.</p>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatsCard
            title="Total Users"
            value={loading ? "..." : stats.totalUsers}
            change="+12% from last month"
            changeType="positive"
            icon={<Users className="h-5 w-5 text-primary" />}
          />
          <StatsCard
            title="Service Providers"
            value={loading ? "..." : stats.totalProviders}
            change="+8% from last month"
            changeType="positive"
            icon={<Briefcase className="h-5 w-5 text-blue-600" />}
            iconBg="bg-blue-100"
          />
          <StatsCard
            title="Total Bookings"
            value={loading ? "..." : stats.totalBookings}
            change="+23% from last month"
            changeType="positive"
            icon={<Calendar className="h-5 w-5 text-purple-600" />}
            iconBg="bg-purple-100"
          />
          <StatsCard
            title="Total Revenue"
            value={loading ? "..." : `$${stats.totalRevenue.toLocaleString()}`}
            change="+18% from last month"
            changeType="positive"
            icon={<DollarSign className="h-5 w-5 text-green-600" />}
            iconBg="bg-green-100"
          />
        </div>

        {/* Secondary Stats */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatsCard
            title="Pending KYC"
            value={loading ? "..." : stats.pendingKyc}
            icon={<Clock className="h-5 w-5 text-yellow-600" />}
            iconBg="bg-yellow-100"
          />
          <StatsCard
            title="Completed Jobs"
            value={loading ? "..." : stats.completedJobs}
            icon={<CheckCircle className="h-5 w-5 text-green-600" />}
            iconBg="bg-green-100"
          />
          <StatsCard
            title="Cancelled Jobs"
            value={loading ? "..." : stats.cancelledJobs}
            icon={<XCircle className="h-5 w-5 text-red-600" />}
            iconBg="bg-red-100"
          />
          <StatsCard
            title="Pending Jobs"
            value={loading ? "..." : stats.pendingJobs}
            icon={<TrendingUp className="h-5 w-5 text-orange-600" />}
            iconBg="bg-orange-100"
          />
        </div>

        {/* Charts */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Booking Trends */}
          <Card>
            <CardHeader>
              <CardTitle>Booking Trends</CardTitle>
              <CardDescription>Number of bookings per day this week</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="h-[300px]">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={bookingTrends}>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                    <XAxis dataKey="name" className="text-xs" />
                    <YAxis className="text-xs" />
                    <Tooltip />
                    <Line
                      type="monotone"
                      dataKey="bookings"
                      stroke="hsl(142, 76%, 36%)"
                      strokeWidth={2}
                      dot={{ fill: "hsl(142, 76%, 36%)" }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          {/* Service Distribution */}
          <Card>
            <CardHeader>
              <CardTitle>Service Distribution</CardTitle>
              <CardDescription>Breakdown by service type</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="h-[300px]">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={serviceDistribution}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={100}
                      paddingAngle={2}
                      dataKey="value"
                    >
                      {serviceDistribution.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="flex flex-wrap justify-center gap-4 mt-4">
                {serviceDistribution.map((item) => (
                  <div key={item.name} className="flex items-center gap-2">
                    <div
                      className="w-3 h-3 rounded-full"
                      style={{ backgroundColor: item.color }}
                    />
                    <span className="text-sm text-muted-foreground">{item.name}</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Recent Activity */}
        <Card>
          <CardHeader>
            <CardTitle>Weekly Performance</CardTitle>
            <CardDescription>Jobs completed vs cancelled this week</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-[250px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={[
                    { day: "Mon", completed: 8, cancelled: 1 },
                    { day: "Tue", completed: 12, cancelled: 2 },
                    { day: "Wed", completed: 10, cancelled: 1 },
                    { day: "Thu", completed: 15, cancelled: 3 },
                    { day: "Fri", completed: 20, cancelled: 2 },
                    { day: "Sat", completed: 25, cancelled: 4 },
                    { day: "Sun", completed: 14, cancelled: 1 },
                  ]}
                >
                  <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                  <XAxis dataKey="day" className="text-xs" />
                  <YAxis className="text-xs" />
                  <Tooltip />
                  <Bar dataKey="completed" fill="hsl(142, 76%, 36%)" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="cancelled" fill="hsl(0, 84%, 60%)" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>
    </AdminLayout>
  );
}
