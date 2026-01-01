import { Link } from "react-router-dom";
import { cn } from "@/lib/utils";
import {
  Droplets,
  Zap,
  Hammer,
  Paintbrush,
  Wind,
  Wrench,
  type LucideIcon,
} from "lucide-react";

export type ServiceType = 
  | "plumber"
  | "electrician"
  | "carpenter"
  | "painter"
  | "hvac"
  | "handyman";

interface ServiceCategoryProps {
  type: ServiceType;
  size?: "sm" | "md" | "lg";
  showLabel?: boolean;
  className?: string;
}

const serviceConfig: Record<
  ServiceType,
  { icon: LucideIcon; label: string; bgClass: string; iconClass: string }
> = {
  plumber: {
    icon: Droplets,
    label: "Plumber",
    bgClass: "bg-blue-100",
    iconClass: "text-service-plumber",
  },
  electrician: {
    icon: Zap,
    label: "Electrician",
    bgClass: "bg-yellow-100",
    iconClass: "text-service-electrician",
  },
  carpenter: {
    icon: Hammer,
    label: "Carpenter",
    bgClass: "bg-orange-100",
    iconClass: "text-service-carpenter",
  },
  painter: {
    icon: Paintbrush,
    label: "Painter",
    bgClass: "bg-purple-100",
    iconClass: "text-service-painter",
  },
  hvac: {
    icon: Wind,
    label: "HVAC",
    bgClass: "bg-green-100",
    iconClass: "text-service-hvac",
  },
  handyman: {
    icon: Wrench,
    label: "Handyman",
    bgClass: "bg-gray-100",
    iconClass: "text-service-handyman",
  },
};

const sizeClasses = {
  sm: "w-10 h-10",
  md: "w-14 h-14",
  lg: "w-16 h-16",
};

const iconSizeClasses = {
  sm: "w-5 h-5",
  md: "w-6 h-6",
  lg: "w-7 h-7",
};

export function ServiceIcon({
  type,
  size = "md",
  showLabel = true,
  className,
}: ServiceCategoryProps) {
  const config = serviceConfig[type];
  const Icon = config.icon;

  const content = (
    <>
      <div
        className={cn(
          "service-icon",
          sizeClasses[size],
          config.bgClass
        )}
      >
        <Icon className={cn(iconSizeClasses[size], config.iconClass)} />
      </div>
      {showLabel && (
        <span className="text-xs font-medium text-foreground">{config.label}</span>
      )}
    </>
  );

  // If no label is shown, don't wrap in a Link
  if (!showLabel) {
    return (
      <div className={cn("flex flex-col items-center gap-2", className)}>
        {content}
      </div>
    );
  }

  return (
    <Link
      to={`/services?category=${type}`}
      className={cn(
        "flex flex-col items-center gap-2 transition-transform hover:scale-105 active:scale-95",
        className
      )}
    >
      {content}
    </Link>
  );
}

export function getServiceConfig(type: ServiceType) {
  return serviceConfig[type];
}
