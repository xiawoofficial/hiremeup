import { ReactNode, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Shield } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";

interface AppHeaderProps {
  title?: string;
  children?: ReactNode;
}

export function AppHeader({ title = "HireUP", children }: AppHeaderProps) {
  const { user } = useAuth();
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    const checkAdminRole = async () => {
      if (!user) {
        setIsAdmin(false);
        return;
      }

      const { data } = await supabase.rpc('has_role', {
        _user_id: user.id,
        _role: 'admin'
      });
      setIsAdmin(data || false);
    };

    checkAdminRole();
  }, [user]);

  return (
    <header className="bg-primary text-primary-foreground px-4 py-4 shadow-md">
      <div className="flex items-center justify-between relative">
        {/* Left spacer for balance */}
        <div className="w-10">{children}</div>
        
        {/* Centered title */}
        <h1 className="font-bold text-xl absolute left-1/2 -translate-x-1/2">{title}</h1>
        
        {/* Admin link */}
        <div className="w-10 flex justify-end">
          {isAdmin && (
            <Link to="/admin" className="p-2 hover:bg-primary-foreground/10 rounded-full transition-colors">
              <Shield className="h-5 w-5" />
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
