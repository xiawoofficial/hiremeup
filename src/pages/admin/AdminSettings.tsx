import { AdminLayout } from "@/components/admin/AdminLayout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { useState, useEffect } from "react";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { Loader2 } from "lucide-react";

export default function AdminSettings() {
  const [settings, setSettings] = useState({ commissionRate: "15", maintenanceMode: false, newSignups: true });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    const fetchSettings = async () => {
      const { data, error } = await supabase
        .from("app_settings" as any)
        .select("key, value")
        .in("key", ["commission_percentage", "maintenance_mode", "allow_signups"]);

      if (!error && data) {
        const settingsMap: Record<string, string> = {};
        data.forEach((s: any) => {
          settingsMap[s.key] = s.value;
        });
        
        setSettings({
          commissionRate: settingsMap["commission_percentage"] || "15",
          maintenanceMode: settingsMap["maintenance_mode"] === "true",
          newSignups: settingsMap["allow_signups"] !== "false",
        });
      }
      setLoading(false);
    };

    fetchSettings();
  }, []);

  const handleSaveCommission = async () => {
    setSaving(true);
    try {
      const { error } = await supabase
        .from("app_settings" as any)
        .upsert({
          key: "commission_percentage",
          value: settings.commissionRate,
          description: "Platform commission percentage taken from provider earnings"
        }, { onConflict: "key" });

      if (error) throw error;
      
      toast({ title: "Commission rate saved", description: `Commission set to ${settings.commissionRate}%` });
    } catch (error) {
      toast({ title: "Error", description: "Failed to save settings", variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <AdminLayout>
        <div className="p-6 flex items-center justify-center">
          <Loader2 className="h-6 w-6 animate-spin" />
        </div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout>
      <div className="p-6 space-y-6">
        <div>
          <h1 className="text-2xl font-bold">Settings</h1>
          <p className="text-muted-foreground">Configure platform settings</p>
        </div>
        <div className="grid gap-6 max-w-2xl">
          <Card>
            <CardHeader>
              <CardTitle>Commission Settings</CardTitle>
              <CardDescription>Platform commission rate deducted from provider earnings</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label>Commission Rate (%)</Label>
                <Input 
                  type="number" 
                  min="0"
                  max="100"
                  value={settings.commissionRate} 
                  onChange={(e) => setSettings({...settings, commissionRate: e.target.value})} 
                />
                <p className="text-xs text-muted-foreground">
                  This percentage will be shown to providers on their earnings dashboard
                </p>
              </div>
              <Button onClick={handleSaveCommission} disabled={saving}>
                {saving && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                Save Changes
              </Button>
            </CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle>Platform Controls</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <div><p className="font-medium">Maintenance Mode</p><p className="text-sm text-muted-foreground">Temporarily disable the platform</p></div>
                <Switch checked={settings.maintenanceMode} onCheckedChange={(v) => setSettings({...settings, maintenanceMode: v})} />
              </div>
              <div className="flex items-center justify-between">
                <div><p className="font-medium">Allow New Signups</p><p className="text-sm text-muted-foreground">Enable user registration</p></div>
                <Switch checked={settings.newSignups} onCheckedChange={(v) => setSettings({...settings, newSignups: v})} />
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </AdminLayout>
  );
}