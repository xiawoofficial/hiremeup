import { Menu, Bell, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useAuth } from "@/contexts/AuthContext";
import { useNavigate } from "react-router-dom";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";

interface ClientNavBarProps {
  onMenuClick?: () => void;
}

export function ClientNavBar({ onMenuClick }: ClientNavBarProps) {
  const { profile } = useAuth();
  const navigate = useNavigate();

  return (
    <div className="absolute top-0 left-0 right-0 z-30 px-4 py-3 flex items-center justify-between">
      <Sheet>
        <SheetTrigger asChild>
          <Button
            variant="secondary"
            size="icon"
            className="h-10 w-10 rounded-full bg-card/90 backdrop-blur-sm shadow-md border border-border"
          >
            <Menu className="h-5 w-5" />
          </Button>
        </SheetTrigger>
        <SheetContent side="left" className="w-80 p-0">
          <SheetHeader className="p-6 border-b border-border bg-primary/5">
            <div className="flex items-center gap-3">
              <Avatar className="h-14 w-14 border-2 border-primary">
                <AvatarImage src={profile?.avatar_url || undefined} />
                <AvatarFallback className="bg-primary/10 text-primary text-lg">
                  {profile?.full_name?.charAt(0) || "U"}
                </AvatarFallback>
              </Avatar>
              <div>
                <SheetTitle className="text-left text-lg">
                  {profile?.full_name || "User"}
                </SheetTitle>
                <p className="text-sm text-muted-foreground">Client</p>
              </div>
            </div>
          </SheetHeader>
          <nav className="p-4 space-y-1">
            <Button
              variant="ghost"
              className="w-full justify-start h-12 text-base"
              onClick={() => navigate("/")}
            >
              🏠 Home
            </Button>
            <Button
              variant="ghost"
              className="w-full justify-start h-12 text-base"
              onClick={() => navigate("/services")}
            >
              🔧 Services
            </Button>
            <Button
              variant="ghost"
              className="w-full justify-start h-12 text-base"
              onClick={() => navigate("/activity")}
            >
              📋 My Bookings
            </Button>
            <Button
              variant="ghost"
              className="w-full justify-start h-12 text-base"
              onClick={() => navigate("/profile")}
            >
              👤 Profile
            </Button>
          </nav>
        </SheetContent>
      </Sheet>

      <div className="flex items-center gap-2">
        <Button
          variant="secondary"
          size="icon"
          className="h-10 w-10 rounded-full bg-card/90 backdrop-blur-sm shadow-md border border-border"
        >
          <Bell className="h-5 w-5" />
        </Button>
        <Button
          variant="secondary"
          size="icon"
          className="h-10 w-10 rounded-full bg-card/90 backdrop-blur-sm shadow-md border border-border"
          onClick={() => navigate("/profile")}
        >
          <Avatar className="h-8 w-8">
            <AvatarImage src={profile?.avatar_url || undefined} />
            <AvatarFallback className="bg-primary/10 text-primary text-sm">
              {profile?.full_name?.charAt(0) || "U"}
            </AvatarFallback>
          </Avatar>
        </Button>
      </div>
    </div>
  );
}
