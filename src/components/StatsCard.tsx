import { cn } from "@/lib/utils";

interface StatsCardProps {
  label: string;
  value: number | string;
  className?: string;
}

export function StatsCard({ label, value, className }: StatsCardProps) {
  return (
    <div className={cn("stats-card animate-fade-in", className)}>
      <p className="text-muted-foreground text-sm mb-1">{label}</p>
      <p className="text-3xl font-semibold text-foreground">{value}</p>
    </div>
  );
}
