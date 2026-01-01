import { useEffect, useState } from "react";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { 
  BarChart3, 
  Users, 
  Briefcase, 
  DollarSign, 
  TrendingUp,
  CheckCircle,
  XCircle,
  Clock
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Skeleton } from "@/components/ui/skeleton";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
} from "recharts";

interface ReportStats {
  totalProviders: number;
  totalClients: number;
  totalBookings: number;
  completedBookings: number;
  cancelledBookings: number;
  pendingBookings: number;
  totalRevenue: number;
  platformCommission: number;
  avgBookingValue: number;
  bookingsByService: { name: string; count: number }[];
  providersByService: { name: string; count: number }[];
}

const COLORS = ['hsl(142, 76%, 36%)', 'hsl(199, 89%, 48%)', 'hsl(45, 93%, 47%)', 'hsl(280, 65%, 60%)', 'hsl(12, 76%, 61%)', 'hsl(173, 58%, 39%)'];

export default function AdminReports() {
  const [stats, setStats] = useState<ReportStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchReportData();
  }, []);

  const fetchReportData = async () => {
    setLoading(true);

    try {
      // Fetch providers count
      const { count: providersCount } = await supabase
        .from("service_providers")
        .select("*", { count: "exact", head: true });

      // Fetch clients count (profiles with role = client)
      const { count: clientsCount } = await supabase
        .from("profiles")
        .select("*", { count: "exact", head: true })
        .eq("role", "client");

      // Fetch all bookings
      const { data: bookings } = await supabase
        .from("bookings")
        .select("status, price, service_type");

      // Fetch providers by service type
      const { data: providers } = await supabase
        .from("service_providers")
        .select("service_type");

      // Calculate stats
      const totalBookings = bookings?.length || 0;
      const completedBookings = bookings?.filter(b => b.status === "completed").length || 0;
      const cancelledBookings = bookings?.filter(b => b.status === "cancelled").length || 0;
      const pendingBookings = bookings?.filter(b => b.status === "pending").length || 0;
      
      const completedBookingsWithPrice = bookings?.filter(b => b.status === "completed" && b.price) || [];
      const totalRevenue = completedBookingsWithPrice.reduce((sum, b) => sum + (Number(b.price) || 0), 0);
      const commissionRate = 0.10; // 10% platform commission
      const platformCommission = totalRevenue * commissionRate;
      const avgBookingValue = completedBookingsWithPrice.length > 0 
        ? totalRevenue / completedBookingsWithPrice.length 
        : 0;

      // Count bookings by service type
      const bookingsByServiceMap: Record<string, number> = {};
      bookings?.forEach(b => {
        bookingsByServiceMap[b.service_type] = (bookingsByServiceMap[b.service_type] || 0) + 1;
      });
      const bookingsByService = Object.entries(bookingsByServiceMap).map(([name, count]) => ({
        name: name.charAt(0).toUpperCase() + name.slice(1),
        count,
      }));

      // Count providers by service type
      const providersByServiceMap: Record<string, number> = {};
      providers?.forEach(p => {
        providersByServiceMap[p.service_type] = (providersByServiceMap[p.service_type] || 0) + 1;
      });
      const providersByService = Object.entries(providersByServiceMap).map(([name, count]) => ({
        name: name.charAt(0).toUpperCase() + name.slice(1),
        count,
      }));

      setStats({
        totalProviders: providersCount || 0,
        totalClients: clientsCount || 0,
        totalBookings,
        completedBookings,
        cancelledBookings,
        pendingBookings,
        totalRevenue,
        platformCommission,
        avgBookingValue,
        bookingsByService,
        providersByService,
      });
    } catch (error) {
      console.error("Error fetching report data:", error);
    }

    setLoading(false);
  };

  if (loading) {
    return (
      <AdminLayout>
        <div className="p-6 space-y-6">
          <div>
            <h1 className="text-2xl font-bold">Reports & Analytics</h1>
            <p className="text-muted-foreground">Detailed platform analytics</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {[...Array(8)].map((_, i) => (
              <Skeleton key={i} className="h-32 w-full" />
            ))}
          </div>
        </div>
      </AdminLayout>
    );
  }

  const statusData = [
    { name: "Completed", value: stats?.completedBookings || 0, color: "hsl(142, 76%, 36%)" },
    { name: "Cancelled", value: stats?.cancelledBookings || 0, color: "hsl(0, 84%, 60%)" },
    { name: "Pending", value: stats?.pendingBookings || 0, color: "hsl(45, 93%, 47%)" },
  ];

  return (
    <AdminLayout>
      <div className="p-6 space-y-6">
        <div>
          <h1 className="text-2xl font-bold">Reports & Analytics</h1>
          <p className="text-muted-foreground">Detailed platform analytics</p>
        </div>

        {/* Key Metrics */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-blue-100 rounded-lg">
                  <Users className="h-6 w-6 text-blue-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{stats?.totalProviders}</p>
                  <p className="text-sm text-muted-foreground">Service Providers</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-purple-100 rounded-lg">
                  <Users className="h-6 w-6 text-purple-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{stats?.totalClients}</p>
                  <p className="text-sm text-muted-foreground">Clients</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-green-100 rounded-lg">
                  <Briefcase className="h-6 w-6 text-green-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{stats?.totalBookings}</p>
                  <p className="text-sm text-muted-foreground">Total Bookings</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-emerald-100 rounded-lg">
                  <DollarSign className="h-6 w-6 text-emerald-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold">${stats?.totalRevenue.toLocaleString()}</p>
                  <p className="text-sm text-muted-foreground">Total Revenue</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-amber-100 rounded-lg">
                  <TrendingUp className="h-6 w-6 text-amber-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold">${stats?.platformCommission.toLocaleString()}</p>
                  <p className="text-sm text-muted-foreground">Platform Commission (10%)</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Commission Summary Card */}
        <Card className="border-primary/20 bg-primary/5">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <DollarSign className="h-5 w-5" />
              Commission Summary
            </CardTitle>
            <CardDescription>Platform earnings from completed bookings</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="text-center p-4 bg-background rounded-lg border">
                <p className="text-2xl font-bold">${stats?.totalRevenue.toLocaleString()}</p>
                <p className="text-sm text-muted-foreground">Total Revenue</p>
              </div>
              <div className="text-center p-4 bg-background rounded-lg border">
                <p className="text-2xl font-bold text-primary">${stats?.platformCommission.toLocaleString()}</p>
                <p className="text-sm text-muted-foreground">Commission (10%)</p>
              </div>
              <div className="text-center p-4 bg-background rounded-lg border">
                <p className="text-2xl font-bold">${((stats?.totalRevenue || 0) - (stats?.platformCommission || 0)).toLocaleString()}</p>
                <p className="text-sm text-muted-foreground">Provider Earnings</p>
              </div>
              <div className="text-center p-4 bg-background rounded-lg border">
                <p className="text-2xl font-bold">{stats?.completedBookings}</p>
                <p className="text-sm text-muted-foreground">Completed Jobs</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Booking Status Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-green-100 rounded-lg">
                  <CheckCircle className="h-6 w-6 text-green-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{stats?.completedBookings}</p>
                  <p className="text-sm text-muted-foreground">Completed</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-yellow-100 rounded-lg">
                  <Clock className="h-6 w-6 text-yellow-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{stats?.pendingBookings}</p>
                  <p className="text-sm text-muted-foreground">Pending</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-red-100 rounded-lg">
                  <XCircle className="h-6 w-6 text-red-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{stats?.cancelledBookings}</p>
                  <p className="text-sm text-muted-foreground">Cancelled</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Charts */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle>Bookings by Service</CardTitle>
              <CardDescription>Distribution of bookings across service types</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="h-[300px]">
                {stats?.bookingsByService && stats.bookingsByService.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={stats.bookingsByService}>
                      <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                      <XAxis dataKey="name" className="text-xs" />
                      <YAxis className="text-xs" />
                      <Tooltip />
                      <Bar dataKey="count" fill="hsl(142, 76%, 36%)" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="flex items-center justify-center h-full text-muted-foreground">
                    No booking data available
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Booking Status</CardTitle>
              <CardDescription>Overview of booking statuses</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="h-[300px]">
                {stats?.totalBookings && stats.totalBookings > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={statusData}
                        cx="50%"
                        cy="50%"
                        innerRadius={60}
                        outerRadius={100}
                        paddingAngle={5}
                        dataKey="value"
                      >
                        {statusData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip />
                      <Legend />
                    </PieChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="flex items-center justify-center h-full text-muted-foreground">
                    No booking data available
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Providers by Service */}
        <Card>
          <CardHeader>
            <CardTitle>Providers by Service Type</CardTitle>
            <CardDescription>Number of registered providers per service category</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-[300px]">
              {stats?.providersByService && stats.providersByService.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={stats.providersByService} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                    <XAxis type="number" className="text-xs" />
                    <YAxis dataKey="name" type="category" className="text-xs" width={100} />
                    <Tooltip />
                    <Bar dataKey="count" fill="hsl(199, 89%, 48%)" radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex items-center justify-center h-full text-muted-foreground">
                  No provider data available
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Additional Stats */}
        <Card>
          <CardHeader>
            <CardTitle>Performance Metrics</CardTitle>
            <CardDescription>Key performance indicators</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="text-center p-4 bg-muted/50 rounded-lg">
                <p className="text-3xl font-bold text-primary">
                  ${stats?.avgBookingValue.toFixed(2)}
                </p>
                <p className="text-sm text-muted-foreground mt-1">Average Booking Value</p>
              </div>
              <div className="text-center p-4 bg-muted/50 rounded-lg">
                <p className="text-3xl font-bold text-green-600">
                  {stats?.totalBookings ? ((stats.completedBookings / stats.totalBookings) * 100).toFixed(1) : 0}%
                </p>
                <p className="text-sm text-muted-foreground mt-1">Completion Rate</p>
              </div>
              <div className="text-center p-4 bg-muted/50 rounded-lg">
                <p className="text-3xl font-bold text-red-600">
                  {stats?.totalBookings ? ((stats.cancelledBookings / stats.totalBookings) * 100).toFixed(1) : 0}%
                </p>
                <p className="text-sm text-muted-foreground mt-1">Cancellation Rate</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </AdminLayout>
  );
}
