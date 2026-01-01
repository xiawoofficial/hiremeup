import React, { useEffect } from 'react';
import { Phone, PhoneOff, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { playNotificationSound } from '@/utils/notificationSound';

interface IncomingCallPopupProps {
  callerName: string;
  callerAvatar?: string;
  onAccept: () => void;
  onDecline: () => void;
}

const IncomingCallPopup: React.FC<IncomingCallPopupProps> = ({
  callerName,
  callerAvatar,
  onAccept,
  onDecline,
}) => {
  useEffect(() => {
    // Play ringtone repeatedly
    const interval = setInterval(() => {
      playNotificationSound();
    }, 2000);
    
    // Play immediately
    playNotificationSound();

    return () => clearInterval(interval);
  }, []);

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-sm">
      <div className="bg-card rounded-3xl p-8 w-80 text-center space-y-6 shadow-2xl animate-in fade-in zoom-in duration-300">
        {/* Caller Avatar with pulse animation */}
        <div className="relative mx-auto w-24 h-24">
          <div className="absolute inset-0 rounded-full bg-primary/30 animate-ping" />
          <Avatar className="h-24 w-24 border-4 border-primary relative">
            <AvatarImage src={callerAvatar} />
            <AvatarFallback className="bg-primary text-primary-foreground text-2xl">
              {callerName?.charAt(0) || 'U'}
            </AvatarFallback>
          </Avatar>
        </div>

        {/* Caller Info */}
        <div className="space-y-1">
          <h2 className="text-xl font-semibold">{callerName}</h2>
          <p className="text-muted-foreground text-sm">Incoming voice call...</p>
        </div>

        {/* Action Buttons */}
        <div className="flex justify-center gap-8 pt-4">
          <Button
            onClick={onDecline}
            size="icon"
            className="h-16 w-16 rounded-full bg-destructive hover:bg-destructive/90 text-white shadow-lg"
          >
            <PhoneOff className="h-7 w-7" />
          </Button>
          <Button
            onClick={onAccept}
            size="icon"
            className="h-16 w-16 rounded-full bg-green-500 hover:bg-green-600 text-white shadow-lg animate-pulse"
          >
            <Phone className="h-7 w-7" />
          </Button>
        </div>

        <div className="flex justify-center gap-4 text-xs text-muted-foreground">
          <span>Decline</span>
          <span className="w-16" />
          <span>Accept</span>
        </div>
      </div>
    </div>
  );
};

export default IncomingCallPopup;
