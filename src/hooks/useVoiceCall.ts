import { useCallback, useEffect, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/AuthContext";

interface UseVoiceCallOptions {
  bookingId: string;
  otherUserName: string;
}

type OutgoingSignal =
  | {
      type: "offer";
      to?: string;
      sdp: RTCSessionDescriptionInit;
    }
  | {
      type: "answer";
      to?: string;
      sdp: RTCSessionDescriptionInit;
    }
  | {
      type: "ice";
      to?: string;
      candidate: RTCIceCandidateInit;
    }
  | {
      type: "hangup";
      to?: string;
    };

type SignalMessage = (OutgoingSignal & { from: string });

export const useVoiceCall = ({ bookingId, otherUserName }: UseVoiceCallOptions) => {
  const { toast } = useToast();
  const { user } = useAuth();

  const [isConnected, setIsConnected] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [connectionState, setConnectionState] = useState<string>("new");

  const pcRef = useRef<RTCPeerConnection | null>(null);
  const channelRef = useRef<any>(null);
  const audioElRef = useRef<HTMLAudioElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const audioTrackRef = useRef<MediaStreamTrack | null>(null);

  const otherUserIdRef = useRef<string | null>(null);
  const roleRef = useRef<"caller" | "receiver" | "unknown">("unknown");
  const pendingIceRef = useRef<RTCIceCandidateInit[]>([]);
  const isConnectingRef = useRef(false);

  const cleanup = useCallback(async () => {
    // Stop local tracks
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    audioTrackRef.current = null;

    // Close peer connection
    if (pcRef.current) {
      try {
        pcRef.current.ontrack = null;
        pcRef.current.onicecandidate = null;
        pcRef.current.onconnectionstatechange = null;
        pcRef.current.close();
      } catch {
        // ignore
      }
      pcRef.current = null;
    }

    // Remove audio element
    if (audioElRef.current) {
      audioElRef.current.srcObject = null;
      audioElRef.current.remove();
      audioElRef.current = null;
    }

    // Unsubscribe signaling channel
    if (channelRef.current) {
      try {
        await supabase.removeChannel(channelRef.current);
      } catch {
        // ignore
      }
      channelRef.current = null;
    }

    pendingIceRef.current = [];
    otherUserIdRef.current = null;
    roleRef.current = "unknown";
    isConnectingRef.current = false;

    setIsConnected(false);
    setIsConnecting(false);
    setConnectionState("closed");
    setTranscript("");
  }, []);

  const sendSignal = useCallback(
    async (msg: OutgoingSignal) => {
      if (!channelRef.current || !user?.id) return;

      const full: SignalMessage = {
        ...(msg as any),
        from: user.id,
      };

      console.log("[voice] send", full.type, { to: (full as any).to });

      try {
        await channelRef.current.send({
          type: "broadcast",
          event: "webrtc",
          payload: full,
        });
      } catch (err) {
        console.error("[voice] failed to send signal", err);
      }
    },
    [user?.id]
  );

  const ensurePeerConnection = useCallback(async () => {
    if (pcRef.current) return pcRef.current;

    console.log("[voice] creating RTCPeerConnection");

    const pc = new RTCPeerConnection({
      iceServers: [
        { urls: "stun:stun.l.google.com:19302" },
        { urls: "stun:stun1.l.google.com:19302" },
      ],
    });

    pc.onconnectionstatechange = () => {
      const state = pc.connectionState;
      console.log("[voice] connectionState", state);
      setConnectionState(state);

      if (state === "connected") {
        setIsConnected(true);
        setIsConnecting(false);
      }

      if (state === "failed" || state === "disconnected") {
        setIsConnected(false);
        setIsConnecting(false);
        toast({
          title: "Call connection issue",
          description: `Connection ${state}. Try ending and calling again.`,
          variant: "destructive",
        });
      }
    };

    pc.onicecandidate = (e) => {
      if (!e.candidate) return;
      const to = otherUserIdRef.current ?? undefined;
      // candidate.toJSON() is supported in most browsers; fallback keeps shape similar.
      const candidateInit =
        typeof (e.candidate as any).toJSON === "function"
          ? (e.candidate as any).toJSON()
          : {
              candidate: e.candidate.candidate,
              sdpMid: e.candidate.sdpMid,
              sdpMLineIndex: e.candidate.sdpMLineIndex,
              usernameFragment: (e.candidate as any).usernameFragment,
            };

      console.log("[voice] local ICE candidate", {
        hasTo: Boolean(to),
        sdpMid: candidateInit.sdpMid,
      });

      sendSignal({ type: "ice", to, candidate: candidateInit });
    };

    // Remote audio element
    audioElRef.current = document.createElement("audio");
    audioElRef.current.autoplay = true;
    audioElRef.current.setAttribute("playsinline", "true");
    audioElRef.current.style.display = "none";
    document.body.appendChild(audioElRef.current);

    pc.ontrack = (e) => {
      console.log("[voice] remote track", e.track.kind);
      const stream = e.streams?.[0];
      if (!stream || !audioElRef.current) return;

      audioElRef.current.srcObject = stream;
      audioElRef.current.play().catch((err) => {
        console.log("[voice] autoplay blocked (will play after user gesture)", err);
      });
    };

    pcRef.current = pc;
    return pc;
  }, [sendSignal, toast]);

  const ensureChannel = useCallback(async () => {
    if (channelRef.current) return channelRef.current;
    if (!bookingId) throw new Error("Missing bookingId");

    console.log("[voice] subscribing to signaling channel", bookingId);

    const channel = supabase.channel(`webrtc-voice-${bookingId}`);

    channel.on("broadcast", { event: "webrtc" }, async ({ payload }) => {
      const msg = payload as SignalMessage;

      if (!user?.id) return;
      if (!msg || (msg as any).from === user.id) return;
      if ((msg as any).to && (msg as any).to !== user.id) return;

      console.log("[voice] recv", msg.type, { from: msg.from });

      try {
        const pc = await ensurePeerConnection();

        if (msg.type === "offer") {
          otherUserIdRef.current = msg.from;

          if (!streamRef.current) {
            console.log("[voice] receiver: requesting mic (on offer)");
            streamRef.current = await navigator.mediaDevices.getUserMedia({
              audio: {
                echoCancellation: true,
                noiseSuppression: true,
                autoGainControl: true,
              },
            });
            audioTrackRef.current = streamRef.current.getAudioTracks()[0];
            pc.addTrack(audioTrackRef.current, streamRef.current);
          }

          await pc.setRemoteDescription(msg.sdp);

          // Apply any buffered ICE candidates now that remote description is set
          for (const c of pendingIceRef.current) {
            try {
              await pc.addIceCandidate(c);
            } catch (err) {
              console.warn("[voice] failed to apply buffered ICE", err);
            }
          }
          pendingIceRef.current = [];

          const answer = await pc.createAnswer();
          await pc.setLocalDescription(answer);
          await sendSignal({ type: "answer", to: msg.from, sdp: answer });
          return;
        }

        if (msg.type === "answer") {
          await pc.setRemoteDescription(msg.sdp);

          for (const c of pendingIceRef.current) {
            try {
              await pc.addIceCandidate(c);
            } catch (err) {
              console.warn("[voice] failed to apply buffered ICE", err);
            }
          }
          pendingIceRef.current = [];
          return;
        }

        if (msg.type === "ice") {
          if (pc.remoteDescription) {
            await pc.addIceCandidate(msg.candidate);
          } else {
            pendingIceRef.current.push(msg.candidate);
          }
          return;
        }

        if (msg.type === "hangup") {
          console.log("[voice] remote hangup");
          await cleanup();
          return;
        }
      } catch (err) {
        console.error("[voice] error handling signal", msg.type, err);
      }
    });

    const status = await new Promise<string>((resolve) => {
      channel.subscribe((s) => resolve(s));
    });

    console.log("[voice] channel subscribe status", status);
    channelRef.current = channel;
    return channel;
  }, [bookingId, cleanup, ensurePeerConnection, sendSignal, user?.id]);

  const connect = useCallback(async () => {
    if (!bookingId || !user?.id) return;
    if (isConnecting || isConnected || isConnectingRef.current) return;

    isConnectingRef.current = true;
    setIsConnecting(true);

    try {
      console.log("[voice] connect start");

      // Determine who is calling vs receiving based on the active answered call
      const { data: callRows, error: callError } = await supabase
        .from("voice_calls")
        .select("caller_id, receiver_id, status")
        .eq("booking_id", bookingId)
        .eq("status", "answered")
        .order("created_at", { ascending: false })
        .limit(1);

      if (callError) {
        console.error("[voice] failed to load call", callError);
      }

      const activeCall = (callRows as any[])?.[0];
      if (!activeCall) {
        toast({
          title: "Call not ready",
          description: "Please start and accept the call first.",
          variant: "destructive",
        });
        setIsConnecting(false);
        isConnectingRef.current = false;
        return;
      }

      const isCaller = activeCall.caller_id === user.id;
      roleRef.current = isCaller ? "caller" : "receiver";
      otherUserIdRef.current = isCaller ? activeCall.receiver_id : activeCall.caller_id;

      console.log("[voice] role", roleRef.current, { otherUserName, otherUserId: otherUserIdRef.current });

      // Subscribe signaling first so we don't miss messages
      await ensureChannel();

      // Request microphone and add track
      console.log("[voice] requesting mic");
      streamRef.current = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });
      audioTrackRef.current = streamRef.current.getAudioTracks()[0];

      const pc = await ensurePeerConnection();
      pc.addTrack(audioTrackRef.current, streamRef.current);

      // Caller creates offer
      if (roleRef.current === "caller") {
        console.log("[voice] caller creating offer");
        const offer = await pc.createOffer({ offerToReceiveAudio: true });
        await pc.setLocalDescription(offer);
        await sendSignal({ type: "offer", to: otherUserIdRef.current ?? undefined, sdp: offer });
      } else {
        console.log("[voice] receiver waiting for offer...");
      }

      // connectionState handler will flip connected/connecting
    } catch (err) {
      console.error("[voice] connect failed", err);
      toast({
        title: "Voice call failed",
        description: err instanceof Error ? err.message : "Could not start voice call",
        variant: "destructive",
      });
      await cleanup();
    }
  }, [bookingId, cleanup, ensureChannel, ensurePeerConnection, isConnected, isConnecting, otherUserName, sendSignal, toast, user?.id]);

  const disconnect = useCallback(async () => {
    console.log("[voice] disconnect");
    try {
      const to = otherUserIdRef.current ?? undefined;
      await sendSignal({ type: "hangup", to });
    } catch {
      // ignore
    }
    await cleanup();
  }, [cleanup, sendSignal]);

  const toggleMute = useCallback(() => {
    if (!audioTrackRef.current) return;

    const nextMuted = !isMuted;
    audioTrackRef.current.enabled = !nextMuted;
    setIsMuted(nextMuted);

    console.log("[voice] mute", nextMuted);
  }, [isMuted]);

  useEffect(() => {
    return () => {
      cleanup();
    };
  }, [cleanup]);

  return {
    isConnected,
    isConnecting,
    isMuted,
    transcript,
    connectionState,
    connect,
    disconnect,
    toggleMute,
  };
};
