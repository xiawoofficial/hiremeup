import { useState, useEffect, useCallback, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';

interface VoiceCall {
  id: string;
  booking_id: string;
  caller_id: string;
  receiver_id: string;
  status: 'ringing' | 'answered' | 'declined' | 'missed' | 'ended';
  started_at: string | null;
  ended_at: string | null;
  created_at: string;
}

interface UseVoiceCallSignalingOptions {
  bookingId: string;
  receiverId: string;
  onCallAccepted?: () => void;
  onCallEnded?: () => void;
}

export const useVoiceCallSignaling = ({
  bookingId,
  receiverId,
  onCallAccepted,
  onCallEnded,
}: UseVoiceCallSignalingOptions) => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [currentCall, setCurrentCall] = useState<VoiceCall | null>(null);
  const [incomingCall, setIncomingCall] = useState<VoiceCall | null>(null);
  const [isOutgoingCall, setIsOutgoingCall] = useState(false);
  const [isReceiverOnline, setIsReceiverOnline] = useState(false);
  const callTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const isInitiatingRef = useRef(false);
  const subscriptionReadyRef = useRef(false);
  const hasCheckedActiveCallsRef = useRef(false);

  // Check if receiver is online
  useEffect(() => {
    const checkReceiverOnline = async () => {
      if (!receiverId) return;
      
      const { data } = await supabase
        .from('service_providers')
        .select('is_online')
        .eq('user_id', receiverId)
        .single();
      
      setIsReceiverOnline(data?.is_online ?? false);
    };
    
    checkReceiverOnline();
  }, [receiverId]);

  // Check for active calls - only run once on mount
  const checkActiveCalls = useCallback(async () => {
    if (!user?.id || !bookingId || hasCheckedActiveCallsRef.current) return;
    
    hasCheckedActiveCallsRef.current = true;
    console.log('[call-signaling] Checking for active calls (one-time)...');
    
    const { data, error } = await supabase
      .from('voice_calls')
      .select('*')
      .eq('booking_id', bookingId)
      .in('status', ['ringing', 'answered'])
      .order('created_at', { ascending: false })
      .limit(1);

    if (error) {
      console.error('[call-signaling] Error checking active calls:', error);
      hasCheckedActiveCallsRef.current = false; // Allow retry on error
      return;
    }

    if (data && data.length > 0) {
      const call = data[0] as VoiceCall;
      console.log('[call-signaling] Found active call:', call.id, 'status:', call.status);
      
      if (call.status === 'ringing' && call.receiver_id === user.id) {
        setIncomingCall(call);
      } else if (call.status === 'answered') {
        setCurrentCall(call);
      } else if (call.status === 'ringing' && call.caller_id === user.id) {
        setIsOutgoingCall(true);
        setCurrentCall(call);
      }
    }
  }, [user?.id, bookingId]);

  // Subscribe to call updates
  useEffect(() => {
    if (!user?.id || !bookingId) return;

    // Reset the check flag when booking changes
    hasCheckedActiveCallsRef.current = false;

    console.log('[call-signaling] Setting up subscription for booking:', bookingId);

    const channel = supabase
      .channel(`voice-calls-${bookingId}-${user.id}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'voice_calls',
          filter: `booking_id=eq.${bookingId}`,
        },
        (payload) => {
          const call = payload.new as VoiceCall;
          console.log('[call-signaling] Realtime event:', payload.eventType, 'call:', call?.id, 'status:', call?.status);
          
          // Handle incoming call (I am the receiver)
          if (payload.eventType === 'INSERT' && call.receiver_id === user.id && call.status === 'ringing') {
            console.log('[call-signaling] Incoming call detected!');
            setIncomingCall(call);
          }
          
          // Handle call status updates
          if (payload.eventType === 'UPDATE') {
            if (call.status === 'answered') {
              console.log('[call-signaling] Call answered');
              setIncomingCall(null);
              setIsOutgoingCall(false);
              setCurrentCall(call);
              if (callTimeoutRef.current) {
                clearTimeout(callTimeoutRef.current);
                callTimeoutRef.current = null;
              }
              onCallAccepted?.();
            } else if (call.status === 'declined' || call.status === 'missed' || call.status === 'ended') {
              console.log('[call-signaling] Call ended/declined/missed');
              setIncomingCall(null);
              setIsOutgoingCall(false);
              setCurrentCall(null);
              if (callTimeoutRef.current) {
                clearTimeout(callTimeoutRef.current);
                callTimeoutRef.current = null;
              }
              if (call.caller_id === user.id && call.status === 'declined') {
                toast({
                  title: "Call Declined",
                  description: "The other user declined your call",
                });
              }
              onCallEnded?.();
            }
          }
        }
      )
      .subscribe((status) => {
        console.log('[call-signaling] Subscription status:', status);
        if (status === 'SUBSCRIBED') {
          subscriptionReadyRef.current = true;
          // Check for active calls after subscription is ready
          checkActiveCalls();
        }
      });

    return () => {
      console.log('[call-signaling] Cleaning up subscription');
      subscriptionReadyRef.current = false;
      hasCheckedActiveCallsRef.current = false;
      supabase.removeChannel(channel);
    };
  }, [user?.id, bookingId, onCallAccepted, onCallEnded, toast, checkActiveCalls]);

  const initiateCall = useCallback(async () => {
    if (!user?.id || !bookingId || !receiverId) {
      console.log('[call-signaling] Cannot initiate: missing data');
      return;
    }

    // Prevent double-clicks
    if (isInitiatingRef.current) {
      console.log('[call-signaling] Already initiating a call');
      return;
    }

    // Check if there's already an active call
    const { data: existingCalls } = await supabase
      .from('voice_calls')
      .select('*')
      .eq('booking_id', bookingId)
      .in('status', ['ringing', 'answered'])
      .limit(1);

    if (existingCalls && existingCalls.length > 0) {
      console.log('[call-signaling] Active call already exists');
      toast({
        title: "Call in progress",
        description: "There's already an active call",
      });
      return;
    }

    isInitiatingRef.current = true;

    // First request microphone permission
    try {
      await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch (error) {
      isInitiatingRef.current = false;
      toast({
        title: "Microphone Required",
        description: "Please allow microphone access to make voice calls",
        variant: "destructive",
      });
      return;
    }

    console.log('[call-signaling] Creating call...');

    const { data, error } = await supabase
      .from('voice_calls')
      .insert({
        booking_id: bookingId,
        caller_id: user.id,
        receiver_id: receiverId,
        status: 'ringing',
      })
      .select()
      .single();

    isInitiatingRef.current = false;

    if (error) {
      console.error('[call-signaling] Error creating call:', error);
      toast({
        title: "Error",
        description: "Failed to initiate call",
        variant: "destructive",
      });
      return;
    }

    console.log('[call-signaling] Call created:', data.id);
    setIsOutgoingCall(true);
    setCurrentCall(data as VoiceCall);

    // Auto-timeout after 30 seconds
    callTimeoutRef.current = setTimeout(async () => {
      console.log('[call-signaling] Call timeout - marking as missed');
      await supabase
        .from('voice_calls')
        .update({ status: 'missed' })
        .eq('id', data.id)
        .eq('status', 'ringing'); // Only update if still ringing
      
      setIsOutgoingCall(false);
      setCurrentCall(null);
      toast({
        title: "No Answer",
        description: "The call was not answered",
      });
    }, 30000);
  }, [user?.id, bookingId, receiverId, toast]);

  const acceptCall = useCallback(async () => {
    if (!incomingCall) {
      console.log('[call-signaling] No incoming call to accept');
      return;
    }

    console.log('[call-signaling] Accepting call:', incomingCall.id);

    // Request microphone permission first
    try {
      await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch (error) {
      toast({
        title: "Microphone Required",
        description: "Please allow microphone access to accept the call",
        variant: "destructive",
      });
      return;
    }

    const { error } = await supabase
      .from('voice_calls')
      .update({ 
        status: 'answered',
        started_at: new Date().toISOString(),
      })
      .eq('id', incomingCall.id)
      .eq('status', 'ringing'); // Only update if still ringing

    if (error) {
      console.error('[call-signaling] Error accepting call:', error);
      toast({
        title: "Error",
        description: "Failed to accept call",
        variant: "destructive",
      });
      return;
    }

    console.log('[call-signaling] Call accepted successfully');
    setIncomingCall(null);
  }, [incomingCall, toast]);

  const declineCall = useCallback(async () => {
    if (!incomingCall) return;

    console.log('[call-signaling] Declining call:', incomingCall.id);

    await supabase
      .from('voice_calls')
      .update({ status: 'declined' })
      .eq('id', incomingCall.id);

    setIncomingCall(null);
  }, [incomingCall]);

  const cancelCall = useCallback(async () => {
    if (!currentCall) return;

    console.log('[call-signaling] Canceling call:', currentCall.id);

    if (callTimeoutRef.current) {
      clearTimeout(callTimeoutRef.current);
      callTimeoutRef.current = null;
    }

    await supabase
      .from('voice_calls')
      .update({ status: 'ended' })
      .eq('id', currentCall.id);

    setIsOutgoingCall(false);
    setCurrentCall(null);
  }, [currentCall]);

  const endCall = useCallback(async () => {
    if (!currentCall) return;

    console.log('[call-signaling] Ending call:', currentCall.id);

    if (callTimeoutRef.current) {
      clearTimeout(callTimeoutRef.current);
      callTimeoutRef.current = null;
    }

    await supabase
      .from('voice_calls')
      .update({ 
        status: 'ended',
        ended_at: new Date().toISOString(),
      })
      .eq('id', currentCall.id);

    setCurrentCall(null);
    onCallEnded?.();
  }, [currentCall, onCallEnded]);

  // Cleanup timeout on unmount
  useEffect(() => {
    return () => {
      if (callTimeoutRef.current) {
        clearTimeout(callTimeoutRef.current);
      }
    };
  }, []);

  return {
    currentCall,
    incomingCall,
    isOutgoingCall,
    isReceiverOnline,
    isInCall: currentCall?.status === 'answered',
    initiateCall,
    acceptCall,
    declineCall,
    cancelCall,
    endCall,
  };
};
