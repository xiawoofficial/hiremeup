import { AdminLayout } from "@/components/admin/AdminLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Bell, Send } from "lucide-react";
import { useState } from "react";
import { useToast } from "@/hooks/use-toast";

export default function AdminNotifications() {
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const { toast } = useToast();

  const handleSend = () => {
    toast({ title: "Notification sent", description: "Push notification has been sent to all users." });
    setTitle("");
    setMessage("");
  };

  return (
    <AdminLayout>
      <div className="p-6 space-y-6">
        <div>
          <h1 className="text-2xl font-bold">Push Notifications</h1>
          <p className="text-muted-foreground">Send notifications to users</p>
        </div>
        <Card className="max-w-2xl">
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><Bell className="h-5 w-5" /> Send Notification</CardTitle>
            <CardDescription>Broadcast a message to all users</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Input placeholder="Notification title" value={title} onChange={(e) => setTitle(e.target.value)} />
            <Textarea placeholder="Message content" value={message} onChange={(e) => setMessage(e.target.value)} rows={4} />
            <Button onClick={handleSend} disabled={!title || !message}><Send className="h-4 w-4 mr-2" /> Send Notification</Button>
          </CardContent>
        </Card>
      </div>
    </AdminLayout>
  );
}
