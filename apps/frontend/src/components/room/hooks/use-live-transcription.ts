import { useEffect, useRef, useState, useCallback } from "react";
import { RoomEvent, type RemoteParticipant, type Room } from "livekit-client";
import { roomApi } from "@/lib/api";

export interface LiveTranscriptItem {
  id: string;
  participantId: string;
  speakerName: string;
  text: string;
  timestamp: number;
  isFinal?: boolean;
  duration?: number;
}

export interface ModerationAlertData {
  flaggedText: string;
  score: number;
  timestamp: number;
}

export interface ActiveCaption {
  speakerName: string;
  text: string;
  timestamp: number;
}

interface UseLiveTranscriptionOptions {
  roomId: string;
  participantId: string;
  guestName: string;
  isMicrophoneEnabled: boolean;
  localMediaStreamTrack?: MediaStreamTrack;
  room: Room;
}

/**
 * Manages live audio streaming to the GD Arena ML service,
 * real-time speech-to-text transcript updates, LiveKit data channel broadcasts,
 * and live subtitles / closed captions across all room peers.
 */
export function useLiveTranscription({
  roomId,
  participantId,
  guestName,
  isMicrophoneEnabled,
  localMediaStreamTrack,
  room,
}: UseLiveTranscriptionOptions) {
  const [liveTranscripts, setLiveTranscripts] = useState<LiveTranscriptItem[]>([]);
  const [activeCaption, setActiveCaption] = useState<ActiveCaption | null>(null);
  const [moderationAlert, setModerationAlert] = useState<ModerationAlertData | null>(null);
  const [isConnected, setIsConnected] = useState(false);

  const wsRef = useRef<WebSocket | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const scriptProcessorRef = useRef<ScriptProcessorNode | null>(null);
  const mediaStreamSourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const captionTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const alertTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const fallbackStreamRef = useRef<MediaStream | null>(null);

  // Helper to show temporary live subtitle captions
  const showCaption = useCallback((speaker: string, text: string) => {
    if (captionTimeoutRef.current) {
      clearTimeout(captionTimeoutRef.current);
    }
    setActiveCaption({
      speakerName: speaker,
      text,
      timestamp: Date.now(),
    });
    captionTimeoutRef.current = setTimeout(() => {
      setActiveCaption(null);
    }, 7000);
  }, []);

  // 1. WebSocket setup with the ML service
  useEffect(() => {
    if (!roomId || !participantId) return;

    let isSubscribed = true;
    let reconnectTimeout: ReturnType<typeof setTimeout> | null = null;

    function connectWs() {
      // Determine ML service WebSocket URL
      const host = window.location.hostname || "localhost";
      const customWsUrl = import.meta.env.VITE_ML_WS_URL;
      const wsUrl = customWsUrl
        ? `${customWsUrl.replace(/\/$/, "")}/audio/${encodeURIComponent(roomId)}/${encodeURIComponent(participantId)}`
        : `ws://${host}:8000/audio/${encodeURIComponent(roomId)}/${encodeURIComponent(participantId)}`;

      try {
        const ws = new WebSocket(wsUrl);
        ws.binaryType = "arraybuffer";
        wsRef.current = ws;

        ws.onopen = () => {
          if (!isSubscribed) return;
          setIsConnected(true);
        };

        ws.onmessage = (event) => {
          if (!isSubscribed) return;
          try {
            const data = JSON.parse(event.data);

            // A. Transcript Update event (turn completed via VAD silence or stop command)
            if (data.type === "transcript_update" && data.text) {
              const item: LiveTranscriptItem = {
                id: `local-${data.turn_id || Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                participantId,
                speakerName: guestName,
                text: data.text.trim(),
                timestamp: Date.now(),
                isFinal: Boolean(data.is_final),
                duration: data.duration,
              };

              setLiveTranscripts((prev) => [...prev, item]);
              showCaption(guestName, data.text.trim());

              // Broadcast transcript to other peers in the room via LiveKit data channel
              try {
                const broadcastPayload = JSON.stringify({
                  type: "TRANSCRIPT_UPDATE",
                  participantId,
                  speakerName: guestName,
                  text: data.text.trim(),
                  turnId: data.turn_id,
                  duration: data.duration,
                  timestamp: Date.now(),
                });
                room.localParticipant.publishData(
                  new TextEncoder().encode(broadcastPayload),
                  { reliable: true }
                );
              } catch (err) {
                console.warn("[LiveTranscription] Failed to broadcast transcript to peers:", err);
              }

              // Persist transcript turn to backend database
              const token = localStorage.getItem("accessToken");
              if (token) {
                roomApi
                  .addTranscript(
                    roomId,
                    {
                      text: data.text.trim(),
                      startMs: Math.round((data.start_time || 0) * 1000),
                      endMs: Math.round((data.end_time || 0) * 1000),
                      language: data.detected_language || "en",
                    },
                    token
                  )
                  .catch((err) => {
                    console.debug("[LiveTranscription] Could not persist transcript to DB:", err);
                  });
              }
            }

            // B. Real-Time Moderation Alert
            else if (data.type === "moderation_alert" && data.moderation?.flagged) {
              const alertData: ModerationAlertData = {
                flaggedText: data.moderation.flagged_text || "Inappropriate speech detected",
                score: data.moderation.score || 0.8,
                timestamp: Date.now(),
              };
              setModerationAlert(alertData);

              if (alertTimeoutRef.current) {
                clearTimeout(alertTimeoutRef.current);
              }
              alertTimeoutRef.current = setTimeout(() => {
                setModerationAlert(null);
              }, 8000);
            }
          } catch (err) {
            console.error("[LiveTranscription] Message parsing error:", err);
          }
        };

        ws.onclose = () => {
          if (!isSubscribed) return;
          setIsConnected(false);
          // Try to reconnect after 3 seconds
          reconnectTimeout = setTimeout(connectWs, 3000);
        };

        ws.onerror = (err) => {
          console.debug("[LiveTranscription] WebSocket error:", err);
        };
      } catch (err) {
        console.warn("[LiveTranscription] Failed to create WebSocket connection:", err);
        if (isSubscribed) {
          reconnectTimeout = setTimeout(connectWs, 3000);
        }
      }
    }

    connectWs();

    return () => {
      isSubscribed = false;
      if (reconnectTimeout) clearTimeout(reconnectTimeout);
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }
      setIsConnected(false);
    };
  }, [roomId, participantId, guestName, room, showCaption]);

  // 2. Audio Capture and Streaming to ML service
  useEffect(() => {
    let active = true;

    async function setupAudioPipeline() {
      // If mic is disabled, close any running pipeline and signal turn finish
      if (!isMicrophoneEnabled) {
        if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
          try {
            wsRef.current.send("stop");
          } catch {}
        }
        if (scriptProcessorRef.current) {
          scriptProcessorRef.current.disconnect();
          scriptProcessorRef.current = null;
        }
        if (mediaStreamSourceRef.current) {
          mediaStreamSourceRef.current.disconnect();
          mediaStreamSourceRef.current = null;
        }
        if (audioContextRef.current && audioContextRef.current.state !== "closed") {
          audioContextRef.current.close().catch(() => {});
          audioContextRef.current = null;
        }
        if (fallbackStreamRef.current) {
          fallbackStreamRef.current.getTracks().forEach((t) => t.stop());
          fallbackStreamRef.current = null;
        }
        return;
      }

      // Mic is enabled: acquire audio stream
      try {
        let stream: MediaStream | null = null;

        if (localMediaStreamTrack && localMediaStreamTrack.readyState === "live") {
          stream = new MediaStream([localMediaStreamTrack]);
        } else {
          // Fallback to getUserMedia directly
          stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
          fallbackStreamRef.current = stream;
        }

        if (!active || !stream) return;

        // Create 48 kHz Web Audio Context matching ML's expected input rate
        const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        const ctx = new AudioCtx({ sampleRate: 48000 });
        audioContextRef.current = ctx;

        if (ctx.state === "suspended") {
          await ctx.resume();
        }

        const source = ctx.createMediaStreamSource(stream);
        mediaStreamSourceRef.current = source;

        // Buffer size 4096 gives ~85ms chunks at 48 kHz
        const bufferSize = 4096;
        const processor = ctx.createScriptProcessor(bufferSize, 1, 1);
        scriptProcessorRef.current = processor;

        source.connect(processor);
        processor.connect(ctx.destination);

        processor.onaudioprocess = (e) => {
          const ws = wsRef.current;
          if (!ws || ws.readyState !== WebSocket.OPEN) return;

          const inputData = e.inputBuffer.getChannelData(0);
          const pcm16 = new Int16Array(inputData.length);
          for (let i = 0; i < inputData.length; i++) {
            const s = Math.max(-1, Math.min(1, inputData[i]));
            pcm16[i] = s < 0 ? s * 0x8000 : s * 0x7fff;
          }
          ws.send(pcm16.buffer);
        };
      } catch (err) {
        console.warn("[LiveTranscription] Error setting up audio pipeline:", err);
      }
    }

    setupAudioPipeline();

    return () => {
      active = false;
      if (scriptProcessorRef.current) {
        scriptProcessorRef.current.disconnect();
        scriptProcessorRef.current = null;
      }
      if (mediaStreamSourceRef.current) {
        mediaStreamSourceRef.current.disconnect();
        mediaStreamSourceRef.current = null;
      }
      if (audioContextRef.current && audioContextRef.current.state !== "closed") {
        audioContextRef.current.close().catch(() => {});
        audioContextRef.current = null;
      }
      if (fallbackStreamRef.current) {
        fallbackStreamRef.current.getTracks().forEach((t) => t.stop());
        fallbackStreamRef.current = null;
      }
    };
  }, [isMicrophoneEnabled, localMediaStreamTrack]);

  // 3. Listen for remote transcripts broadcast by other peers via LiveKit Data Channel
  useEffect(() => {
    const handleDataReceived = (payload: Uint8Array, participant?: RemoteParticipant) => {
      try {
        const text = new TextDecoder().decode(payload);
        const data = JSON.parse(text);

        if (data.type === "TRANSCRIPT_UPDATE" && data.text) {
          const speaker = data.speakerName || participant?.name || participant?.identity || "Participant";
          const remoteItem: LiveTranscriptItem = {
            id: `remote-${data.turnId || Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            participantId: data.participantId || participant?.identity || "remote",
            speakerName: speaker,
            text: data.text,
            timestamp: data.timestamp || Date.now(),
            isFinal: true,
            duration: data.duration,
          };

          setLiveTranscripts((prev) => [...prev, remoteItem]);
          showCaption(speaker, data.text);
        }
      } catch (err) {
        // Not a transcript data payload
      }
    };

    room.on(RoomEvent.DataReceived, handleDataReceived);

    return () => {
      room.off(RoomEvent.DataReceived, handleDataReceived);
    };
  }, [room, showCaption]);

  const clearModerationAlert = useCallback(() => {
    setModerationAlert(null);
  }, []);

  return {
    liveTranscripts,
    activeCaption,
    moderationAlert,
    clearModerationAlert,
    isTranscriptionConnected: isConnected,
  };
}
