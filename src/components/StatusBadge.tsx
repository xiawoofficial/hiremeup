import { cn } from "@/lib/utils";

export type BookingStatus = "pending" | "confirmed" | "completed" | "cancelled";

interface StatusBadgeProps {
  status: BookingStatus;
  className?: string;
}

const statusStyles: Record<BookingStatus, string> = {
  pending: "bg-pending/20 text-pending-foreground border border-pending/30",
  confirmed: "bg-confirmed text-confirmed-foreground",
  completed: "bg-completed text-completed-foreground",
  cancelled: "bg-destructive/20 text-destructive border border-destructive/30",
};

const statusLabels: Record<BookingStatus, string> = {
  pending: "pending",
  confirmed: "confirmed",
  completed: "completed",
  cancelled: "cancelled",
};

export function StatusBadge({ status, className }: StatusBadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center px-3 py-1 rounded-full text-xs font-medium",
        statusStyles[status],
        className
      )}
    >
      {statusLabels[status]}
    </span>
  );
}
