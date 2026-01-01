import React from 'react';
import { Phone, PhoneOff, Mic, MicOff, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useVoiceCall } from '@/hooks/useVoiceCall';

interface VoiceCallButtonProps {
  bookingId: string;
  otherUserName: string;
}

const VoiceCallButton: React.FC<VoiceCallButtonProps> = ({ bookingId, otherUserName }) => {
  const {
    isConnected,
    isConnecting,
    isMuted,
    transcript,
    connect,
    disconnect,
    toggleMute,
  } = useVoiceCall({ bookingId, otherUserName });

  if (isConnecting) {
    return (
      <div className="flex items-center gap-2">
        <Button disabled className="gap-2">
          <Loader2 className="h-4 w-4 animate-spin" />
          Connecting...
        </Button>
      </div>
    );
  }

  if (!isConnected) {
    return (
      <Button onClick={connect} className="gap-2 bg-green-600 hover:bg-green-700">
        <Phone className="h-4 w-4" />
        Start Voice Call
      </Button>
    );
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center gap-2">
        <Button
          onClick={toggleMute}
          variant={isMuted ? "destructive" : "secondary"}
          size="icon"
        >
          {isMuted ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
        </Button>
        <Button onClick={disconnect} variant="destructive" className="gap-2">
          <PhoneOff className="h-4 w-4" />
          End Call
        </Button>
      </div>
      {transcript && (
        <p className="text-sm text-muted-foreground italic">"{transcript}"</p>
      )}
    </div>
  );
};

export default VoiceCallButton;
