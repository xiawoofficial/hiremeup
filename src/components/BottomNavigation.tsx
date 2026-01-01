import { NavLink as RouterNavLink, useLocation } from "react-router-dom";
import { Home, Wrench, Activity, User, Briefcase, DollarSign } from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuth } from "@/contexts/AuthContext";

const clientNavItems = [
  { to: "/", icon: Home, label: "Home" },
  { to: "/services", icon: Wrench, label: "Services" },
  { to: "/activity", icon: Activity, label: "Activity" },
  { to: "/profile", icon: User, label: "Profile" },
];

const providerNavItems = [
  { to: "/", icon: Home, label: "Home" },
  { to: "/job-history", icon: Briefcase, label: "Jobs" },
  { to: "/earnings", icon: DollarSign, label: "Earnings" },
  { to: "/profile", icon: User, label: "Profile" },
];

export function BottomNavigation() {
  const location = useLocation();
  const { profile } = useAuth();

  const navItems = profile?.role === "provider" ? providerNavItems : clientNavItems;

  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-card border-t border-border safe-area-bottom z-50">
      <div className="flex justify-around items-center py-2">
        {navItems.map((item) => {
          const isActive = location.pathname === item.to;
          const Icon = item.icon;

          return (
            <RouterNavLink
              key={item.to}
              to={item.to}
              className={cn(
                "flex flex-col items-center gap-1 px-4 py-2 min-w-[64px] transition-colors",
                isActive ? "text-primary" : "text-muted-foreground"
              )}
            >
              <Icon className={cn("w-6 h-6", isActive && "stroke-[2.5]")} />
              <span className={cn("text-xs", isActive ? "font-semibold" : "font-medium")}>
                {item.label}
              </span>
            </RouterNavLink>
          );
        })}
      </div>
    </nav>
  );
}
