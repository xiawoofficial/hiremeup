import React, { useEffect, useState, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Phone, Info, Send, Image, Smile, Mic, Loader2, MapPin, X, Copy, Check } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import LiveLocationMap from '@/components/LiveLocationMap';
import { useLocationTracking } from '@/hooks/useLocationTracking';
import { useToast } from '@/hooks/use-toast';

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
  client_phone?: string;
  provider_phone?: string;
}

interface Message {
  id: string;
  booking_id: string;
  sender_id: string;
  content: string;
  message_type: string;
  created_at: string;
}

const BookingChatPage: React.FC = () => {
  const { bookingId } = useParams<{ bookingId: string }>();
  const navigate = useNavigate();
  const { user, profile } = useAuth();
  const { toast } = useToast();
  const [booking, setBooking] = useState<BookingDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [showMap, setShowMap] = useState(false);
  const [copiedPhone, setCopiedPhone] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const isProvider = profile?.role === 'provider';
  const otherUserName = isProvider ? booking?.client_name : booking?.provider_name;
  const otherUserAvatar = isProvider ? booking?.client_avatar : booking?.provider_avatar;
  const otherUserPhone = isProvider ? booking?.client_phone : booking?.provider_phone;

  const { myLocation, otherLocation, isTracking } = useLocationTracking({
    bookingId: bookingId || '',
    isProvider,
    enabled: !!bookingId && booking?.status === 'confirmed',
  });

  // Scroll to bottom on new messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Fetch booking details
  useEffect(() => {
    const fetchBooking = async () => {
      if (!bookingId) return;

      const { data, error } = await supabase
        .from('bookings')
        .select('*')
        .eq('id', bookingId)
        .single();

      if (error) {
        console.error('Error fetching booking:', error);
        toast({
          title: "Error",
          description: "Failed to load booking details",
          variant: "destructive",
        });
        return;
      }

      let clientName = 'Client';
      let providerName = 'Provider';
      let clientAvatar = '';
      let providerAvatar = '';
      let clientPhone = '';
      let providerPhone = '';

      if (data.client_id) {
        const { data: clientProfile } = await supabase
          .from('profiles')
          .select('full_name, avatar_url, phone')
          .eq('user_id', data.client_id)
          .single();
        if (clientProfile) {
          clientName = clientProfile.full_name;
          clientAvatar = clientProfile.avatar_url || '';
          clientPhone = clientProfile.phone || '';
        }
      }

      if (data.provider_id) {
        const { data: providerProfile } = await supabase
          .from('profiles')
          .select('full_name, avatar_url, phone')
          .eq('user_id', data.provider_id)
          .single();
        if (providerProfile) {
          providerName = providerProfile.full_name;
          providerAvatar = providerProfile.avatar_url || '';
          providerPhone = providerProfile.phone || '';
        }
      }

      setBooking({
        ...data,
        client_name: clientName,
        provider_name: providerName,
        client_avatar: clientAvatar,
        provider_avatar: providerAvatar,
        client_phone: clientPhone,
        provider_phone: providerPhone,
      });
      setLoading(false);
    };

    fetchBooking();
  }, [bookingId, toast]);

  // Fetch messages
  useEffect(() => {
    const fetchMessages = async () => {
      if (!bookingId) return;

      const { data, error } = await supabase
        .from('messages')
        .select('*')
        .eq('booking_id', bookingId)
        .order('created_at', { ascending: true });

      if (!error && data) {
        setMessages(data);
      }
    };

    fetchMessages();

    // Subscribe to new messages
    const channel = supabase
      .channel(`messages-${bookingId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: `booking_id=eq.${bookingId}`,
        },
        (payload) => {
          setMessages((prev) => [...prev, payload.new as Message]);
        }
      )
      .subscribe();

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
          variant: "destructive",
        });
        navigate('/activity');
      }
    }
  }, [booking, user, navigate, toast]);

  const handleSendMessage = async () => {
    if (!newMessage.trim() || !bookingId || !user) return;

    setSending(true);
    const { error } = await supabase.from('messages').insert({
      booking_id: bookingId,
      sender_id: user.id,
      content: newMessage.trim(),
      message_type: 'text',
    });

    if (error) {
      toast({
        title: "Error",
        description: "Failed to send message",
        variant: "destructive",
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

  const handleCallPhone = () => {
    if (otherUserPhone) {
      // Try to open phone dialer, fallback to copy
      window.location.href = `tel:${otherUserPhone}`;
    }
  };

  const handleCopyPhone = async () => {
    if (otherUserPhone) {
      try {
        await navigator.clipboard.writeText(otherUserPhone);
        setCopiedPhone(true);
        toast({
          title: "Phone number copied",
          description: otherUserPhone,
        });
        setTimeout(() => setCopiedPhone(false), 2000);
      } catch {
        toast({
          title: "Copy failed",
          description: "Please copy manually: " + otherUserPhone,
          variant: "destructive",
        });
      }
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!booking) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-muted-foreground">Booking not found</div>
      </div>
    );
  }

  const clientLocation = myLocation && !isProvider ? myLocation : (otherLocation && isProvider ? otherLocation : null);
  const providerLocation = myLocation && isProvider ? myLocation : (otherLocation && !isProvider ? otherLocation : null);
  const isConfirmed = booking.status === 'confirmed';

  return (
    <div className="h-screen flex flex-col bg-background">
      {/* Instagram-style Header */}
      <div className="flex items-center gap-3 px-4 py-3 border-b bg-card">
        <Button variant="ghost" size="icon" className="shrink-0" onClick={() => navigate(-1)}>
          <ArrowLeft className="h-5 w-5" />
        </Button>
        
        <Avatar className="h-9 w-9">
          <AvatarImage src={otherUserAvatar} />
          <AvatarFallback className="bg-primary/10 text-primary text-sm">
            {otherUserName?.charAt(0) || 'U'}
          </AvatarFallback>
        </Avatar>
        
        <div className="flex-1 min-w-0">
          <h1 className="font-semibold text-sm truncate">{otherUserName}</h1>
          <p className="text-xs text-muted-foreground truncate capitalize">
            {booking.service_type.replace('_', ' ')} • {booking.status.replace('_', ' ')}
          </p>
        </div>

        {/* Header Actions */}
        <div className="flex items-center gap-1">
          {isConfirmed && (
            <Button 
              variant="ghost" 
              size="icon"
              onClick={() => setShowMap(!showMap)}
              className={showMap ? 'text-primary' : ''}
            >
              <MapPin className="h-5 w-5" />
            </Button>
          )}
          <Button variant="ghost" size="icon">
            <Info className="h-5 w-5" />
          </Button>
        </div>
      </div>

      {/* Phone Number Card - show when booking is confirmed */}
      {isConfirmed && otherUserPhone && (
        <div className="border-b bg-card px-4 py-3">
          <div className="flex items-center justify-between bg-secondary/50 rounded-lg px-4 py-3">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center">
                <Phone className="h-5 w-5 text-primary" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">{isProvider ? 'Client' : 'Provider'} Phone</p>
                <p className="font-medium">{otherUserPhone}</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="ghost"
                size="icon"
                onClick={handleCopyPhone}
                className="h-9 w-9"
              >
                {copiedPhone ? (
                  <Check className="h-4 w-4 text-green-600" />
                ) : (
                  <Copy className="h-4 w-4" />
                )}
              </Button>
              <Button
                onClick={handleCallPhone}
                size="sm"
                className="gap-2"
              >
                <Phone className="h-4 w-4" />
                Call
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Live Location Map (collapsible) */}
      {showMap && isConfirmed && (
        <div className="border-b bg-card">
          <div className="p-3">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium">Live Location</span>
                {isTracking && (
                  <span className="flex items-center gap-1 text-xs text-green-600">
                    <span className="w-1.5 h-1.5 bg-green-500 rounded-full animate-pulse" />
                    Tracking
                  </span>
                )}
              </div>
              <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => setShowMap(false)}>
                <X className="h-4 w-4" />
              </Button>
            </div>
            <div className="h-40 rounded-lg overflow-hidden">
              <LiveLocationMap
                clientLocation={clientLocation}
                providerLocation={providerLocation}
                isProvider={isProvider}
              />
            </div>
          </div>
        </div>
      )}

      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center">
            <Avatar className="h-16 w-16 mb-3">
              <AvatarImage src={otherUserAvatar} />
              <AvatarFallback className="bg-primary/10 text-primary text-xl">
                {otherUserName?.charAt(0) || 'U'}
              </AvatarFallback>
            </Avatar>
            <p className="font-medium">{otherUserName}</p>
            <p className="text-sm text-muted-foreground capitalize mb-4">
              {booking.service_type.replace('_', ' ')} Service
            </p>
            {!isConfirmed && (
              <p className="text-sm text-muted-foreground">
                {booking.status === 'pending'
                  ? 'Waiting for a provider to accept...'
                  : booking.status === 'completed'
                  ? 'This booking has been completed.'
                  : 'Chat available once booking is confirmed.'}
              </p>
            )}
            {isConfirmed && (
              <p className="text-sm text-muted-foreground">Send a message to start the conversation</p>
            )}
          </div>
        ) : (
          messages.map((msg) => {
            const isMe = msg.sender_id === user?.id;
            return (
              <div
                key={msg.id}
                className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}
              >
                <div className="flex items-end gap-2 max-w-[75%]">
                  {!isMe && (
                    <Avatar className="h-6 w-6">
                      <AvatarImage src={otherUserAvatar} />
                      <AvatarFallback className="bg-primary/10 text-primary text-xs">
                        {otherUserName?.charAt(0) || 'U'}
                      </AvatarFallback>
                    </Avatar>
                  )}
                  <div
                    className={`px-4 py-2 rounded-2xl ${
                      isMe
                        ? 'bg-primary text-primary-foreground rounded-br-md'
                        : 'bg-secondary text-secondary-foreground rounded-bl-md'
                    }`}
                  >
                    <p className="text-sm">{msg.content}</p>
                  </div>
                </div>
              </div>
            );
          })
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Instagram-style Message Input Bar */}
      {isConfirmed ? (
        <div className="border-t bg-card px-3 py-2 safe-area-bottom">
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="icon" className="shrink-0 text-primary">
              <Image className="h-6 w-6" />
            </Button>
            <div className="flex-1 flex items-center bg-secondary rounded-full px-4 py-2">
              <Input
                value={newMessage}
                onChange={(e) => setNewMessage(e.target.value)}
                onKeyPress={handleKeyPress}
                placeholder="Message..."
                className="flex-1 border-0 bg-transparent focus-visible:ring-0 focus-visible:ring-offset-0 p-0 h-auto text-sm"
                disabled={sending}
              />
              <Button variant="ghost" size="icon" className="shrink-0 h-6 w-6">
                <Smile className="h-5 w-5 text-muted-foreground" />
              </Button>
            </div>
            {newMessage.trim() ? (
              <Button
                variant="ghost"
                size="icon"
                className="shrink-0 text-primary"
                onClick={handleSendMessage}
                disabled={sending}
              >
                {sending ? (
                  <Loader2 className="h-5 w-5 animate-spin" />
                ) : (
                  <Send className="h-5 w-5" />
                )}
              </Button>
            ) : (
              <Button variant="ghost" size="icon" className="shrink-0">
                <Mic className="h-5 w-5" />
              </Button>
            )}
          </div>
        </div>
      ) : (
        <div className="border-t bg-card px-4 py-3 text-center safe-area-bottom">
          <p className="text-sm text-muted-foreground">
            Messaging available after booking is confirmed
          </p>
        </div>
      )}
    </div>
  );
};

export default BookingChatPage;
