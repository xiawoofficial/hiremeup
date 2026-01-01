import { Star, Clock, MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getServiceConfig, type ServiceType } from "./ServiceIcon";
import { cn } from "@/lib/utils";

interface ProviderCardProps {
  id: string;
  name: string;
  serviceType: ServiceType;
  rating: number;
  jobsCompleted: number;
  distance: string;
  className?: string;
  onBook?: () => void;
}

export function ProviderCard({
  name,
  serviceType,
  rating,
  jobsCompleted,
  distance,
  className,
  onBook,
}: ProviderCardProps) {
  const config = getServiceConfig(serviceType);

  return (
    <div className={cn("provider-card animate-fade-in", className)}>
      <div className="flex items-start justify-between mb-3">
        <div>
          <h3 className="font-semibold text-foreground text-lg">{name}</h3>
          <div className="flex items-center gap-1 text-muted-foreground text-sm">
            <config.icon className={cn("w-4 h-4", config.iconClass)} />
            <span>{config.label}</span>
          </div>
        </div>
        <div className="flex items-center gap-1 bg-primary/10 px-2 py-1 rounded-lg">
          <Star className="w-4 h-4 text-primary fill-primary" />
          <span className="font-semibold text-primary text-sm">{rating}</span>
        </div>
      </div>

      <div className="flex items-center gap-4 text-muted-foreground text-sm mb-4">
        <div className="flex items-center gap-1">
          <Clock className="w-4 h-4" />
          <span>{jobsCompleted} jobs</span>
        </div>
        <div className="flex items-center gap-1">
          <MapPin className="w-4 h-4" />
          <span>{distance}</span>
        </div>
      </div>

      <Button 
        onClick={onBook} 
        className="w-full bg-primary hover:bg-primary/90 text-primary-foreground"
      >
        Book Service
      </Button>
    </div>
  );
}
