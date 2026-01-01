import { useNavigate } from "react-router-dom";
import { getServiceConfig, type ServiceType } from "./ServiceIcon";
import { StatusBadge, type BookingStatus } from "./StatusBadge";
import { cn } from "@/lib/utils";
import { ChevronRight } from "lucide-react";

interface ActivityCardProps {
  id: string;
  serviceType: ServiceType;
  providerName: string;
  description: string;
  date: string;
  status: BookingStatus;
  className?: string;
}

export function ActivityCard({
  id,
  serviceType,
  providerName,
  description,
  date,
  status,
  className,
}: ActivityCardProps) {
  const navigate = useNavigate();
  const config = getServiceConfig(serviceType);

  const handleClick = () => {
    navigate(`/booking/${id}`);
  };

  return (
    <div 
      className={cn("activity-card animate-fade-in cursor-pointer hover:border-primary/50 transition-colors", className)}
      onClick={handleClick}
    >
      <div className="flex items-start justify-between mb-2">
        <div className="flex-1">
          <h3 className="font-semibold text-foreground">{config.label}</h3>
          <p className="text-muted-foreground text-sm">{providerName}</p>
        </div>
        <div className="flex items-center gap-2">
          <StatusBadge status={status} />
          <ChevronRight className="h-5 w-5 text-muted-foreground" />
        </div>
      </div>
      <p className="text-primary text-sm mb-1">{description}</p>
      <p className="text-muted-foreground text-sm">Date: {date}</p>
    </div>
  );
}
