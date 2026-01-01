import React, { useEffect, useState } from 'react';
import { PhoneOff, Mic, MicOff, Volume2, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';

interface ActiveCallUIProps {
  otherUserName: string;
  otherUserAvatar?: string;
  isMuted: boolean;
  isConnecting?: boolean;
  onToggleMute: () => void;
  onEndCall: () => void;
}

const ActiveCallUI: React.FC<ActiveCallUIProps> = ({
  otherUserName,
  otherUserAvatar,
  isMuted,
  isConnecting = false,
  onToggleMute,
  onEndCall,
}) => {
  const [callDuration, setCallDuration] = useState(0);

  useEffect(() => {
    // Only start counting when connected (not connecting)
    if (isConnecting) return;
    
    const interval = setInterval(() => {
      setCallDuration(prev => prev + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [isConnecting]);

  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="fixed inset-0 z-[100] flex flex-col items-center justify-between bg-gradient-to-b from-primary/90 to-primary-foreground/90 py-12">
      {/* Top section with user info */}
      <div className="text-center space-y-4 pt-8">
        <Avatar className="h-28 w-28 mx-auto border-4 border-white/30">
          <AvatarImage src={otherUserAvatar} />
          <AvatarFallback className="bg-white/20 text-white text-3xl">
            {otherUserName?.charAt(0) || 'U'}
          </AvatarFallback>
        </Avatar>
        <div>
          <h2 className="text-2xl font-semibold text-white">{otherUserName}</h2>
          <p className="text-white/80 text-sm flex items-center justify-center gap-2">
            {isConnecting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Connecting...
              </>
            ) : (
              <>
                <span className="w-2 h-2 bg-green-400 rounded-full animate-pulse" />
                {formatDuration(callDuration)}
              </>
            )}
          </p>
        </div>
      </div>

      {/* Sound waves animation */}
      <div className="flex items-center justify-center gap-1 opacity-50">
        {[...Array(5)].map((_, i) => (
          <div
            key={i}
            className={`w-1 bg-white rounded-full ${isConnecting ? 'opacity-30' : 'animate-pulse'}`}
            style={{
              height: `${20 + Math.random() * 30}px`,
              animationDelay: `${i * 0.1}s`,
            }}
          />
        ))}
      </div>

      {/* Bottom controls */}
      <div className="space-y-8 pb-8">
        <div className="flex justify-center gap-8">
          <Button
            onClick={onToggleMute}
            size="icon"
            variant="ghost"
            disabled={isConnecting}
            className={`h-16 w-16 rounded-full ${
              isMuted ? 'bg-white/20 text-white' : 'bg-white text-primary'
            } ${isConnecting ? 'opacity-50' : ''}`}
          >
            {isMuted ? <MicOff className="h-7 w-7" /> : <Mic className="h-7 w-7" />}
          </Button>
          <Button
            size="icon"
            variant="ghost"
            disabled={isConnecting}
            className={`h-16 w-16 rounded-full bg-white text-primary ${isConnecting ? 'opacity-50' : ''}`}
          >
            <Volume2 className="h-7 w-7" />
          </Button>
        </div>

        <div className="flex justify-center">
          <Button
            onClick={onEndCall}
            size="icon"
            className="h-16 w-16 rounded-full bg-destructive hover:bg-destructive/90 text-white shadow-lg"
          >
            <PhoneOff className="h-7 w-7" />
          </Button>
        </div>
      </div>
    </div>
  );
};

export default ActiveCallUI;
