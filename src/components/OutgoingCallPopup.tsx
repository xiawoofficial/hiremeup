import React, { useEffect, useState } from 'react';
import { PhoneOff, Loader2, Phone } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';

interface OutgoingCallPopupProps {
  receiverName: string;
  receiverAvatar?: string;
  isReceiverOnline?: boolean;
  onCancel: () => void;
}

const OutgoingCallPopup: React.FC<OutgoingCallPopupProps> = ({
  receiverName,
  receiverAvatar,
  isReceiverOnline = false,
  onCancel,
}) => {
  const [dots, setDots] = useState('');

  useEffect(() => {
    const interval = setInterval(() => {
      setDots(prev => prev.length >= 3 ? '' : prev + '.');
    }, 500);
    return () => clearInterval(interval);
  }, []);

  const statusText = isReceiverOnline ? 'Ringing' : 'Calling';
  const pulseColor = isReceiverOnline ? 'bg-green-500/30' : 'bg-yellow-500/30';
  const borderColor = isReceiverOnline ? 'border-green-500' : 'border-yellow-500';
  const bgColor = isReceiverOnline ? 'bg-green-500' : 'bg-yellow-500';

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-sm">
      <div className="bg-card rounded-3xl p-8 w-80 text-center space-y-6 shadow-2xl animate-in fade-in zoom-in duration-300">
        {/* Receiver Avatar with pulse animation */}
        <div className="relative mx-auto w-24 h-24">
          <div className={`absolute inset-0 rounded-full ${pulseColor} animate-ping`} />
          <Avatar className={`h-24 w-24 border-4 ${borderColor} relative`}>
            <AvatarImage src={receiverAvatar} />
            <AvatarFallback className={`${bgColor} text-white text-2xl`}>
              {receiverName?.charAt(0) || 'U'}
            </AvatarFallback>
          </Avatar>
        </div>

        {/* Online/Offline Status Indicator */}
        <div className="flex items-center justify-center gap-2">
          <span className={`w-2 h-2 rounded-full ${isReceiverOnline ? 'bg-green-500' : 'bg-gray-400'}`} />
          <span className="text-xs text-muted-foreground">
            {isReceiverOnline ? 'Online' : 'Offline'}
          </span>
        </div>

        {/* Receiver Info */}
        <div className="space-y-1">
          <h2 className="text-xl font-semibold">{receiverName}</h2>
          <p className="text-muted-foreground text-sm flex items-center justify-center gap-1">
            {isReceiverOnline ? (
              <Phone className="h-4 w-4 animate-pulse" />
            ) : (
              <Loader2 className="h-4 w-4 animate-spin" />
            )}
            {statusText}{dots}
          </p>
        </div>

        {/* Cancel Button */}
        <div className="flex justify-center pt-4">
          <Button
            onClick={onCancel}
            size="icon"
            className="h-16 w-16 rounded-full bg-destructive hover:bg-destructive/90 text-white shadow-lg"
          >
            <PhoneOff className="h-7 w-7" />
          </Button>
        </div>

        <p className="text-xs text-muted-foreground">Tap to cancel</p>
      </div>
    </div>
  );
};

export default OutgoingCallPopup;
