import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { 
  Edit, 
  Lock, 
  Bell, 
  LogOut,
  ChevronRight,
  BadgeCheck,
  Camera
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface SettingsItemProps {
  icon: React.ElementType;
  label: string;
  onClick?: () => void;
  variant?: "default" | "destructive";
}

function SettingsItem({ icon: Icon, label, onClick, variant = "default" }: SettingsItemProps) {
  return (
    <button
      onClick={onClick}
      className={`w-full flex items-center justify-between p-4 hover:bg-muted/50 transition-colors ${
        variant === "destructive" 
          ? "bg-destructive/10 text-destructive hover:bg-destructive/20" 
          : ""
      }`}
    >
      <div className="flex items-center gap-3">
        <Icon className="w-5 h-5" />
        <span className="font-medium">{label}</span>
      </div>
      {variant !== "destructive" && (
        <ChevronRight className="w-5 h-5 text-muted-foreground" />
      )}
    </button>
  );
}

export default function ProfilePage() {
  const { toast } = useToast();
  const { user, profile, signOut, refreshProfile } = useAuth();
  const navigate = useNavigate();
  const [isVerified, setIsVerified] = useState(false);
  const [profilePictureUrl, setProfilePictureUrl] = useState<string | null>(null);
  
  // Dialog states
  const [editProfileOpen, setEditProfileOpen] = useState(false);
  const [changePasswordOpen, setChangePasswordOpen] = useState(false);
  const [notificationOpen, setNotificationOpen] = useState(false);
  
  // Edit profile form
  const [editName, setEditName] = useState("");
  const [editPhone, setEditPhone] = useState("");
  const [editAvatarFile, setEditAvatarFile] = useState<File | null>(null);
  const [editAvatarPreview, setEditAvatarPreview] = useState<string | null>(null);
  const [savingProfile, setSavingProfile] = useState(false);
  
  // Change password form
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [savingPassword, setSavingPassword] = useState(false);
  
  // Notification preferences
  const [emailNotifications, setEmailNotifications] = useState(true);
  const [pushNotifications, setPushNotifications] = useState(true);
  const [smsNotifications, setSmsNotifications] = useState(false);
  const [savingNotifications, setSavingNotifications] = useState(false);

  const isProvider = profile?.role === "provider";

  useEffect(() => {
    const fetchProviderData = async () => {
      if (!user || !isProvider) return;

      const { data: providerData } = await supabase
        .from("service_providers")
        .select("is_verified")
        .eq("user_id", user.id)
        .maybeSingle();

      if (providerData) {
        setIsVerified(providerData.is_verified || false);
      }

      const { data: kycData } = await supabase
        .from("kyc_requests")
        .select("profile_picture_url, status")
        .eq("user_id", user.id)
        .eq("status", "approved")
        .maybeSingle();

      if (kycData) {
        setProfilePictureUrl(kycData.profile_picture_url);
      }
    };

    fetchProviderData();
  }, [user, isProvider]);

  useEffect(() => {
    if (profile) {
      setEditName(profile.full_name || "");
      setEditPhone(profile.phone || "");
    }
  }, [profile]);

  const handleLogout = async () => {
    try {
      await signOut();
      toast({
        title: "Logged Out",
        description: "You have been successfully logged out.",
      });
      navigate("/auth");
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to log out. Please try again.",
        variant: "destructive",
      });
    }
  };

  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setEditAvatarFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setEditAvatarPreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSaveProfile = async () => {
    if (!user) return;
    setSavingProfile(true);

    try {
      let avatarUrl = profile?.avatar_url;

      // Upload new avatar if selected
      if (editAvatarFile) {
        const fileExt = editAvatarFile.name.split('.').pop();
        const fileName = `${user.id}/avatar.${fileExt}`;
        
        const { error: uploadError } = await supabase.storage
          .from("profile-pictures")
          .upload(fileName, editAvatarFile, { upsert: true });

        if (uploadError) throw uploadError;

        const { data: urlData } = supabase.storage
          .from("profile-pictures")
          .getPublicUrl(fileName);
        
        avatarUrl = urlData.publicUrl;
      }

      // Update profile
      const { error } = await supabase
        .from("profiles")
        .update({
          full_name: editName,
          phone: editPhone,
          avatar_url: avatarUrl,
        })
        .eq("user_id", user.id);

      if (error) throw error;

      await refreshProfile();
      setEditProfileOpen(false);
      setEditAvatarFile(null);
      setEditAvatarPreview(null);
      
      toast({
        title: "Profile Updated",
        description: "Your profile has been updated successfully.",
      });
    } catch (error) {
      console.error("Error updating profile:", error);
      toast({
        title: "Error",
        description: "Failed to update profile. Please try again.",
        variant: "destructive",
      });
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async () => {
    if (newPassword !== confirmPassword) {
      toast({
        title: "Passwords don't match",
        description: "Please make sure both passwords are the same.",
        variant: "destructive",
      });
      return;
    }

    if (newPassword.length < 6) {
      toast({
        title: "Password too short",
        description: "Password must be at least 6 characters long.",
        variant: "destructive",
      });
      return;
    }

    setSavingPassword(true);

    try {
      const { error } = await supabase.auth.updateUser({
        password: newPassword,
      });

      if (error) throw error;

      setChangePasswordOpen(false);
      setNewPassword("");
      setConfirmPassword("");
      
      toast({
        title: "Password Changed",
        description: "Your password has been updated successfully.",
      });
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to change password. Please try again.",
        variant: "destructive",
      });
    } finally {
      setSavingPassword(false);
    }
  };

  const handleSaveNotifications = async () => {
    setSavingNotifications(true);
    
    // Simulate saving - in a real app, this would save to a notifications_preferences table
    await new Promise(resolve => setTimeout(resolve, 500));
    
    setNotificationOpen(false);
    toast({
      title: "Preferences Saved",
      description: "Your notification preferences have been updated.",
    });
    
    setSavingNotifications(false);
  };

  return (
    <div className="min-h-screen bg-background content-padding-bottom">

      <main className="px-4 py-6 space-y-6">
        {/* Profile Header with Avatar */}
        <div className="flex items-center gap-4 animate-fade-in">
          <div className="relative">
            <Avatar className="h-20 w-20 border-2 border-border">
              <AvatarImage src={profilePictureUrl || profile?.avatar_url || undefined} />
              <AvatarFallback className="text-2xl bg-primary/10 text-primary">
                {profile?.full_name?.charAt(0) || "U"}
              </AvatarFallback>
            </Avatar>
            {isProvider && isVerified && (
              <div className="absolute -bottom-1 -right-1 bg-primary rounded-full p-1">
                <BadgeCheck className="w-5 h-5 text-primary-foreground" />
              </div>
            )}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-xl font-bold text-foreground">
                {profile?.full_name || "User"}
              </h2>
              {isProvider && isVerified && (
                <span className="text-xs bg-primary/10 text-primary px-2 py-0.5 rounded-full font-medium">
                  Verified
                </span>
              )}
            </div>
            <p className="text-sm text-muted-foreground capitalize">{profile?.role || "Client"}</p>
          </div>
        </div>

        {/* Personal Information */}
        <section className="bg-card rounded-xl shadow-card border border-border overflow-hidden animate-fade-in">
          <div className="p-4 border-b border-border">
            <h3 className="font-semibold text-foreground">Personal Information</h3>
            <p className="text-sm text-muted-foreground">Your account details</p>
          </div>
          
          <div className="p-4 space-y-4">
            <div>
              <label className="text-xs text-muted-foreground uppercase tracking-wide">Name</label>
              <p className="font-medium text-foreground">{profile?.full_name || "User"}</p>
            </div>
            <div>
              <label className="text-xs text-muted-foreground uppercase tracking-wide">Email</label>
              <p className="font-medium text-foreground">{user?.email || "No email"}</p>
            </div>
            <div>
              <label className="text-xs text-muted-foreground uppercase tracking-wide">Phone</label>
              <p className="font-medium text-foreground">{profile?.phone || "Not set"}</p>
            </div>
            <div>
              <label className="text-xs text-muted-foreground uppercase tracking-wide">Account Type</label>
              <div className="flex items-center gap-2">
                <p className="font-medium text-primary capitalize">{profile?.role || "Client"}</p>
                {isProvider && isVerified && (
                  <BadgeCheck className="w-4 h-4 text-primary" />
                )}
              </div>
            </div>
          </div>
        </section>

        {/* Settings */}
        <section className="bg-card rounded-xl shadow-card border border-border overflow-hidden animate-slide-up">
          <div className="p-4 border-b border-border">
            <h3 className="font-semibold text-foreground">Settings</h3>
          </div>
          
          <div className="divide-y divide-border">
            <SettingsItem 
              icon={Edit} 
              label="Edit Profile" 
              onClick={() => setEditProfileOpen(true)}
            />
            <SettingsItem 
              icon={Lock} 
              label="Change Password" 
              onClick={() => setChangePasswordOpen(true)}
            />
            <SettingsItem 
              icon={Bell} 
              label="Notification Preferences" 
              onClick={() => setNotificationOpen(true)}
            />
          </div>
        </section>

        {/* Logout Button */}
        <div className="animate-slide-up">
          <Button 
            onClick={handleLogout}
            variant="destructive"
            className="w-full flex items-center justify-center gap-2"
          >
            <LogOut className="w-5 h-5" />
            Logout
          </Button>
        </div>
      </main>

      {/* Edit Profile Dialog */}
      <Dialog open={editProfileOpen} onOpenChange={setEditProfileOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Edit Profile</DialogTitle>
          </DialogHeader>
          <div className="space-y-6 py-4">
            {/* Avatar Upload */}
            <div className="flex flex-col items-center gap-4">
              <div className="relative">
                <Avatar className="h-24 w-24 border-2 border-border">
                  <AvatarImage src={editAvatarPreview || profile?.avatar_url || undefined} />
                  <AvatarFallback className="text-3xl bg-primary/10 text-primary">
                    {editName?.charAt(0) || "U"}
                  </AvatarFallback>
                </Avatar>
                <label 
                  htmlFor="avatar-upload"
                  className="absolute bottom-0 right-0 bg-primary rounded-full p-2 cursor-pointer hover:bg-primary/90 transition-colors"
                >
                  <Camera className="w-4 h-4 text-primary-foreground" />
                </label>
                <input
                  id="avatar-upload"
                  type="file"
                  accept="image/*"
                  onChange={handleAvatarChange}
                  className="hidden"
                />
              </div>
              <p className="text-sm text-muted-foreground">Tap to change photo</p>
            </div>

            {/* Name */}
            <div className="space-y-2">
              <Label htmlFor="edit-name">Full Name</Label>
              <Input
                id="edit-name"
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                placeholder="Enter your name"
              />
            </div>

            {/* Phone */}
            <div className="space-y-2">
              <Label htmlFor="edit-phone">Phone Number</Label>
              <Input
                id="edit-phone"
                value={editPhone}
                onChange={(e) => setEditPhone(e.target.value)}
                placeholder="Enter your phone number"
              />
            </div>

            <Button 
              onClick={handleSaveProfile} 
              className="w-full"
              disabled={savingProfile}
            >
              {savingProfile ? "Saving..." : "Save Changes"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Change Password Dialog */}
      <Dialog open={changePasswordOpen} onOpenChange={setChangePasswordOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Change Password</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="new-password">New Password</Label>
              <Input
                id="new-password"
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Enter new password"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="confirm-password">Confirm Password</Label>
              <Input
                id="confirm-password"
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Confirm new password"
              />
            </div>

            <Button 
              onClick={handleChangePassword} 
              className="w-full"
              disabled={savingPassword || !newPassword || !confirmPassword}
            >
              {savingPassword ? "Updating..." : "Update Password"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Notification Preferences Dialog */}
      <Dialog open={notificationOpen} onOpenChange={setNotificationOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Notification Preferences</DialogTitle>
          </DialogHeader>
          <div className="space-y-6 py-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium">Email Notifications</p>
                <p className="text-sm text-muted-foreground">Receive updates via email</p>
              </div>
              <Switch
                checked={emailNotifications}
                onCheckedChange={setEmailNotifications}
              />
            </div>

            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium">Push Notifications</p>
                <p className="text-sm text-muted-foreground">Receive push alerts</p>
              </div>
              <Switch
                checked={pushNotifications}
                onCheckedChange={setPushNotifications}
              />
            </div>

            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium">SMS Notifications</p>
                <p className="text-sm text-muted-foreground">Receive SMS updates</p>
              </div>
              <Switch
                checked={smsNotifications}
                onCheckedChange={setSmsNotifications}
              />
            </div>

            <Button 
              onClick={handleSaveNotifications} 
              className="w-full"
              disabled={savingNotifications}
            >
              {savingNotifications ? "Saving..." : "Save Preferences"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
