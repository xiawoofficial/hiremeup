import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { AreaChart, Area, XAxis, YAxis, ResponsiveContainer, Tooltip } from "recharts";
import { TrendingUp, Percent } from "lucide-react";

interface ChartData {
  name: string;
  earnings: number;
}

export function EarningsChart() {
  const { user } = useAuth();
  const [data, setData] = useState<ChartData[]>([]);
  const [totalEarnings, setTotalEarnings] = useState(0);
  const [commissionRate, setCommissionRate] = useState(15);

  useEffect(() => {
    const fetchData = async () => {
      if (!user) return;

      // Fetch commission rate from settings
      const { data: settingsData } = await supabase
        .from("app_settings")
        .select("value")
        .eq("key", "commission_percentage")
        .maybeSingle();

      if (settingsData) {
        setCommissionRate(Number((settingsData as any).value) || 15);
      }

      // Fetch earnings
      const { data: bookings } = await supabase
        .from("bookings")
        .select("price, created_at")
        .eq("provider_id", user.id)
        .eq("status", "completed")
        .order("created_at", { ascending: true });

      if (!bookings || bookings.length === 0) {
        const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
        setData(days.map(name => ({ name, earnings: 0 })));
        return;
      }

      // Group by day of week for last 7 days
      const last7Days: ChartData[] = [];
      const today = new Date();
      
      for (let i = 6; i >= 0; i--) {
        const date = new Date(today);
        date.setDate(date.getDate() - i);
        const dayName = date.toLocaleDateString("en-US", { weekday: "short" });
        const dayStart = new Date(date.setHours(0, 0, 0, 0));
        const dayEnd = new Date(date.setHours(23, 59, 59, 999));

        const dayEarnings = bookings
          .filter(b => {
            const bookingDate = new Date(b.created_at);
            return bookingDate >= dayStart && bookingDate <= dayEnd;
          })
          .reduce((sum, b) => sum + (Number(b.price) || 0), 0);

        last7Days.push({ name: dayName, earnings: dayEarnings });
      }

      setData(last7Days);
      setTotalEarnings(bookings.reduce((sum, b) => sum + (Number(b.price) || 0), 0));
    };

    fetchData();
  }, [user]);

  const weeklyTotal = data.reduce((sum, d) => sum + d.earnings, 0);
  const totalCommission = (totalEarnings * commissionRate) / 100;
  const netEarnings = totalEarnings - totalCommission;

  return (
    <section className="space-y-4">
      {/* Earnings Summary Cards */}
      <div className="grid grid-cols-3 gap-3">
        <div className="bg-card rounded-xl p-3 border border-border text-center">
          <p className="text-xs text-muted-foreground mb-1">Total Earnings</p>
          <p className="text-lg font-bold text-foreground">PKR {totalEarnings.toFixed(0)}</p>
        </div>
        <div className="bg-destructive/10 rounded-xl p-3 border border-destructive/20 text-center">
          <p className="text-xs text-destructive mb-1">Commission ({commissionRate}%)</p>
          <p className="text-lg font-bold text-destructive">-PKR {totalCommission.toFixed(0)}</p>
        </div>
        <div className="bg-primary/10 rounded-xl p-3 border border-primary/20 text-center">
          <p className="text-xs text-primary mb-1">Net Earnings</p>
          <p className="text-lg font-bold text-primary">PKR {netEarnings.toFixed(0)}</p>
        </div>
      </div>

      {/* Weekly Chart */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-base font-semibold text-foreground flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-primary" />
            Weekly Earnings
          </h3>
          <span className="text-sm font-semibold text-primary">PKR {weeklyTotal.toFixed(0)}</span>
        </div>
        <div className="bg-card rounded-2xl p-4 border border-border">
          <div className="h-32">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data} margin={{ top: 5, right: 5, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorEarnings" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="hsl(142, 76%, 36%)" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="hsl(142, 76%, 36%)" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <XAxis 
                  dataKey="name" 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{ fontSize: 11, fill: "hsl(220, 9%, 46%)" }}
                />
                <YAxis 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{ fontSize: 11, fill: "hsl(220, 9%, 46%)" }}
                  tickFormatter={(value) => `${value}`}
                />
                <Tooltip 
                  contentStyle={{ 
                    background: "hsl(0, 0%, 100%)", 
                    border: "1px solid hsl(220, 13%, 91%)",
                    borderRadius: "8px",
                    fontSize: "12px"
                  }}
                  formatter={(value: number) => [`PKR ${value}`, "Earnings"]}
                />
                <Area
                  type="monotone"
                  dataKey="earnings"
                  stroke="hsl(142, 76%, 36%)"
                  strokeWidth={2}
                  fill="url(#colorEarnings)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </section>
  );
}