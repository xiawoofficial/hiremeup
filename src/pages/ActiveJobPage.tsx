import React, { useEffect, useState, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Phone, Send, Loader2, MessageCircle, CheckCircle, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useVoiceCallSignaling } from '@/hooks/useVoiceCallSignaling';
import { useVoiceCall } from '@/hooks/useVoiceCall';
import LiveLocationMap from '@/components/LiveLocationMap';
import { useLocationTracking } from '@/hooks/useLocationTracking';
import { useToast } from '@/hooks/use-toast';
import IncomingCallPopup from '@/components/IncomingCallPopup';
import OutgoingCallPopup from '@/components/OutgoingCallPopup';
import ActiveCallUI from '@/components/ActiveCallUI';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
interface BookingDetails {
  id: string;
  client_id: string;
  provider_id: string | null;
  service_type: string;
  description: string;
  address: string | null;
  status: string;
  price: number | null;
  client_name?: string;
  provider_name?: string;
  client_avatar?: string;
  provider_avatar?: string;
}
interface Message {
  id: string;
  booking_id: string;
  sender_id: string;
  content: string;
  message_type: string;
  created_at: string;
}
const ActiveJobPage: React.FC = () => {
  const {
    bookingId
  } = useParams<{
    bookingId: string;
  }>();
  const navigate = useNavigate();
  const {
    user,
    profile
  } = useAuth();
  const {
    toast
  } = useToast();
  const [booking, setBooking] = useState<BookingDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [showChat, setShowChat] = useState(false);
  const [isCompleting, setIsCompleting] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const isProvider = profile?.role === 'provider';
  const otherUserName = isProvider ? booking?.client_name : booking?.provider_name;
  const otherUserAvatar = isProvider ? booking?.client_avatar : booking?.provider_avatar;
  const otherUserId = isProvider ? booking?.client_id : booking?.provider_id;
  const {
    myLocation,
    otherLocation,
    isTracking
  } = useLocationTracking({
    bookingId: bookingId || '',
    isProvider,
    enabled: !!bookingId && (booking?.status === 'confirmed' || booking?.status === 'on_the_way')
  });

  // WebRTC voice connection - declare first so callbacks can reference disconnectWebRTC
  const {
    isConnected: isWebRTCConnected,
    isConnecting: isWebRTCConnecting,
    isMuted,
    connect: connectWebRTC,
    disconnect: disconnectWebRTC,
    toggleMute
  } = useVoiceCall({
    bookingId: bookingId || '',
    otherUserName: otherUserName || 'User'
  });

  // Voice call signaling
  const {
    incomingCall,
    isOutgoingCall,
    isInCall,
    isReceiverOnline,
    initiateCall,
    acceptCall,
    declineCall,
    cancelCall,
    endCall
  } = useVoiceCallSignaling({
    bookingId: bookingId || '',
    receiverId: otherUserId || '',
    onCallAccepted: () => {},
    onCallEnded: () => {
      // Ensure WebRTC is disconnected when call ends (including remote hangup)
      disconnectWebRTC();
    }
  });

  // Connect WebRTC when call is accepted
  useEffect(() => {
    if (isInCall && !isWebRTCConnected) {
      connectWebRTC();
    }
  }, [isInCall, isWebRTCConnected, connectWebRTC]);

  // Scroll to bottom on new messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({
      behavior: 'smooth'
    });
  }, [messages]);

  // Fetch booking details and subscribe to changes
  useEffect(() => {
    const fetchBooking = async () => {
      if (!bookingId) return;
      const {
        data,
        error
      } = await supabase.from('bookings').select('*').eq('id', bookingId).single();
      if (error) {
        console.error('Error fetching booking:', error);
        toast({
          title: "Error",
          description: "Failed to load booking details",
          variant: "destructive"
        });
        return;
      }
      let clientName = 'Client';
      let providerName = 'Provider';
      let clientAvatar = '';
      let providerAvatar = '';
      if (data.client_id) {
        const {
          data: clientProfile
        } = await supabase.from('profiles').select('full_name, avatar_url').eq('user_id', data.client_id).single();
        if (clientProfile) {
          clientName = clientProfile.full_name;
          clientAvatar = clientProfile.avatar_url || '';
        }
      }
      if (data.provider_id) {
        const {
          data: providerProfile
        } = await supabase.from('profiles').select('full_name, avatar_url').eq('user_id', data.provider_id).single();
        if (providerProfile) {
          providerName = providerProfile.full_name;
          providerAvatar = providerProfile.avatar_url || '';
        }
      }
      setBooking({
        ...data,
        client_name: clientName,
        provider_name: providerName,
        client_avatar: clientAvatar,
        provider_avatar: providerAvatar
      });
      setLoading(false);
    };
    fetchBooking();

    // Subscribe to booking status changes
    const channel = supabase.channel(`booking-status-${bookingId}`).on('postgres_changes', {
      event: 'UPDATE',
      schema: 'public',
      table: 'bookings',
      filter: `id=eq.${bookingId}`
    }, payload => {
      const updated = payload.new as any;
      setBooking(prev => prev ? {
        ...prev,
        status: updated.status
      } : null);

      // Navigate away when job is completed
      if (updated.status === 'completed') {
        toast({
          title: "Job Completed",
          description: "The job has been marked as complete."
        });
        navigate('/activity');
      }
    }).subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [bookingId, toast, navigate]);

  // Fetch messages
  useEffect(() => {
    const fetchMessages = async () => {
      if (!bookingId) return;
      const {
        data,
        error
      } = await supabase.from('messages').select('*').eq('booking_id', bookingId).order('created_at', {
        ascending: true
      });
      if (!error && data) {
        setMessages(data);
      }
    };
    fetchMessages();
    const channel = supabase.channel(`messages-${bookingId}`).on('postgres_changes', {
      event: 'INSERT',
      schema: 'public',
      table: 'messages',
      filter: `booking_id=eq.${bookingId}`
    }, payload => {
      setMessages(prev => [...prev, payload.new as Message]);
    }).subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [bookingId]);

  // Check access
  useEffect(() => {
    if (booking && user) {
      if (booking.client_id !== user.id && booking.provider_id !== user.id) {
        toast({
          title: "Access denied",
          description: "You don't have access to this booking",
          variant: "destructive"
        });
        navigate('/');
      }
    }
  }, [booking, user, navigate, toast]);
  const handleSendMessage = async () => {
    if (!newMessage.trim() || !bookingId || !user) return;
    setSending(true);
    const {
      error
    } = await supabase.from('messages').insert({
      booking_id: bookingId,
      sender_id: user.id,
      content: newMessage.trim(),
      message_type: 'text'
    });
    if (error) {
      toast({
        title: "Error",
        description: "Failed to send message",
        variant: "destructive"
      });
    } else {
      setNewMessage('');
    }
    setSending(false);
  };
  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };
  const handleCompleteJob = async () => {
    if (!bookingId || !user) return;
    setIsCompleting(true);
    try {
      const { data, error } = await supabase.rpc('complete_booking', {
        _booking_id: bookingId,
        _provider_user_id: user.id
      });
      if (error) throw error;
      if (!data) {
        throw new Error('Failed to complete job');
      }
      toast({
        title: "Job Completed!",
        description: "The job has been marked as complete."
      });
      navigate('/');
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to complete job",
        variant: "destructive"
      });
    } finally {
      setIsCompleting(false);
    }
  };
  const handleEndCallAndDisconnect = async () => {
    disconnectWebRTC();
    await endCall();
  };
  const handleAcceptCall = async () => {
    await acceptCall();
  };
  const isActiveJob = booking?.status === 'confirmed' || booking?.status === 'on_the_way';

  // Redirect to activity if job is not active (completed/cancelled)
  useEffect(() => {
    if (booking && !isActiveJob) {
      navigate('/activity');
    }
  }, [booking, isActiveJob, navigate]);
  if (loading) {
    return <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>;
  }
  if (!booking) {
    return <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-muted-foreground">Booking not found</div>
      </div>;
  }
  if (!isActiveJob) {
    return <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>;
  }
  // Location mapping: myLocation is the current user's location, otherLocation is the other party's location
  // For the map, we need to know which is client and which is provider
  const clientLocation = isProvider ? otherLocation : myLocation;
  const providerLocation = isProvider ? myLocation : otherLocation;
  return <div className="h-screen flex flex-col bg-background relative">
      {/* Incoming Call Popup */}
      {incomingCall && <IncomingCallPopup callerName={otherUserName || 'User'} callerAvatar={otherUserAvatar} onAccept={handleAcceptCall} onDecline={declineCall} />}

      {/* Outgoing Call Popup */}
      {isOutgoingCall && !isInCall && <OutgoingCallPopup receiverName={otherUserName || 'User'} receiverAvatar={otherUserAvatar} isReceiverOnline={isReceiverOnline} onCancel={cancelCall} />}

      {/* Active Call UI */}
      {isInCall && (isWebRTCConnected || isWebRTCConnecting) && <ActiveCallUI otherUserName={otherUserName || 'User'} otherUserAvatar={otherUserAvatar} isMuted={isMuted} isConnecting={isWebRTCConnecting} onToggleMute={toggleMute} onEndCall={handleEndCallAndDisconnect} />}

      {/* Header Overlay */}
      <div className="absolute top-0 left-0 right-0 z-10 px-4 py-3 flex items-center justify-between">
        <Button variant="secondary" size="icon" className="h-10 w-10 rounded-full bg-card/90 backdrop-blur-sm shadow-md border border-border" onClick={() => navigate(-1)}>
          <ArrowLeft className="h-5 w-5" />
        </Button>

        <div className="flex items-center gap-2">
          {isTracking && <div className="bg-card/90 backdrop-blur-sm rounded-full px-3 py-1.5 flex items-center gap-2 shadow-md border border-border">
              <span className="w-2 h-2 bg-primary rounded-full animate-pulse" />
              <span className="text-xs font-medium">Live Tracking</span>
            </div>}
          <Button variant="secondary" size="icon" className="h-10 w-10 rounded-full bg-card/90 backdrop-blur-sm shadow-md border border-border" onClick={initiateCall} disabled={isOutgoingCall || isInCall}>
            <Phone className="h-5 w-5" />
          </Button>
        </div>
      </div>

      {/* Full Screen Map */}
      <div className="flex-1">
        <LiveLocationMap clientLocation={clientLocation} providerLocation={providerLocation} isProvider={isProvider} />
      </div>

      {/* Bottom Panel */}
      <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-background via-background/95 to-transparent pt-8 pb-4 px-4 safe-area-bottom py-[33px]">
        {/* User Info Card */}
        <div className="bg-card rounded-2xl p-4 shadow-lg border border-border mb-4">
          <div className="flex items-center gap-3">
            <Avatar className="h-12 w-12 border-2 border-primary">
              <AvatarImage src={otherUserAvatar} />
              <AvatarFallback className="bg-primary/10 text-primary">
                {otherUserName?.charAt(0) || 'U'}
              </AvatarFallback>
            </Avatar>
            <div className="flex-1">
              <h3 className="font-semibold text-foreground">{otherUserName}</h3>
              <p className="text-sm text-muted-foreground capitalize">
                {booking.service_type.replace('_', ' ')} • {booking.status.replace('_', ' ')}
              </p>
            </div>
            {booking.price && <div className="text-right">
                <p className="text-lg font-bold text-primary">PKR {booking.price}</p>
              </div>}
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex gap-3">
          <Sheet open={showChat} onOpenChange={setShowChat}>
            <SheetTrigger asChild>
              <Button variant="secondary" className="flex-1 h-12 rounded-xl gap-2">
                <MessageCircle className="h-5 w-5" />
                Chat
                {messages.length > 0 && <span className="bg-primary text-primary-foreground text-xs px-2 py-0.5 rounded-full">
                    {messages.length}
                  </span>}
              </Button>
            </SheetTrigger>
            <SheetContent side="bottom" className="h-[70vh] rounded-t-2xl p-0">
              <SheetHeader className="p-4 border-b border-border">
                <div className="flex items-center gap-3">
                  <Avatar className="h-10 w-10">
                    <AvatarImage src={otherUserAvatar} />
                    <AvatarFallback className="bg-primary/10 text-primary">
                      {otherUserName?.charAt(0) || 'U'}
                    </AvatarFallback>
                  </Avatar>
                  <SheetTitle>{otherUserName}</SheetTitle>
                </div>
              </SheetHeader>
              
              {/* Messages */}
              <div className="flex-1 overflow-y-auto p-4 space-y-3 h-[calc(100%-140px)]">
                {messages.length === 0 ? <div className="flex flex-col items-center justify-center h-full text-center">
                    <MessageCircle className="h-12 w-12 text-muted-foreground/30 mb-3" />
                    <p className="text-sm text-muted-foreground">No messages yet</p>
                    <p className="text-xs text-muted-foreground">Send a message to start the conversation</p>
                  </div> : messages.map(msg => {
                const isMe = msg.sender_id === user?.id;
                return <div key={msg.id} className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}>
                        <div className="flex items-end gap-2 max-w-[75%]">
                          {!isMe && <Avatar className="h-6 w-6">
                              <AvatarImage src={otherUserAvatar} />
                              <AvatarFallback className="bg-primary/10 text-primary text-xs">
                                {otherUserName?.charAt(0) || 'U'}
                              </AvatarFallback>
                            </Avatar>}
                          <div className={`px-4 py-2 rounded-2xl ${isMe ? 'bg-primary text-primary-foreground rounded-br-md' : 'bg-secondary text-secondary-foreground rounded-bl-md'}`}>
                            <p className="text-sm">{msg.content}</p>
                          </div>
                        </div>
                      </div>;
              })}
                <div ref={messagesEndRef} />
              </div>

              {/* Message Input */}
              <div className="border-t border-border px-4 py-3 safe-area-bottom">
                <div className="flex items-center gap-2">
                  <Input value={newMessage} onChange={e => setNewMessage(e.target.value)} onKeyPress={handleKeyPress} placeholder="Type a message..." className="flex-1 rounded-full" disabled={sending} />
                  <Button size="icon" className="rounded-full h-10 w-10" onClick={handleSendMessage} disabled={sending || !newMessage.trim()}>
                    {sending ? <Loader2 className="h-5 w-5 animate-spin" /> : <Send className="h-5 w-5" />}
                  </Button>
                </div>
              </div>
            </SheetContent>
          </Sheet>

          {isProvider && <Button variant="default" className="flex-1 h-12 rounded-xl gap-2" onClick={handleCompleteJob} disabled={isCompleting}>
              {isCompleting ? <Loader2 className="h-5 w-5 animate-spin" /> : <CheckCircle className="h-5 w-5" />}
              Complete Job
            </Button>}
        </div>
      </div>
    </div>;
};
export default ActiveJobPage;