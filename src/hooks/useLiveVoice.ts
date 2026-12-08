/**
 * ============================================================================
 * GEMINI LIVE VOICE HOOK (useLiveVoice.ts)
 * ============================================================================
 * Gerencia conversas de voz em tempo real com o modelo gemini-3.8-live
 * via ponte WebSocket (/api/live).
 * - Captura PCM 16kHz do microfone
 * - Reprodução contínua (gapless) em 24kHz
 * - Suporte a interrupção imediata (barge-in)
 * - Transcrição bilateral em tempo real + sugestões de ações em 1 clique
 * - Seletor de voz persistido localmente
 */

import { useState, useRef, useEffect, useCallback } from 'react';
import { SuggestedAction } from '../types';

export type LiveVoiceName = 'Puck' | 'Zephyr' | 'Kore' | 'Charon' | 'Fenrir';

export interface LiveVoiceOption {
  id: LiveVoiceName;
  label: string;
  description: string;
}

export const LIVE_VOICE_OPTIONS: LiveVoiceOption[] = [
  { id: 'Puck', label: 'Puck', description: 'Energética e motivadora' },
  { id: 'Zephyr', label: 'Zephyr', description: 'Clara e amigável' },
  { id: 'Kore', label: 'Kore', description: 'Equilibrada e firme' },
  { id: 'Charon', label: 'Charon', description: 'Calma e focada' },
  { id: 'Fenrir', label: 'Fenrir', description: 'Grave e determinada' },
];

export type LiveConnectionStatus = 'disconnected' | 'connecting' | 'connected' | 'error';

export interface LiveTranscriptEntry {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  timestamp: string;
  isStreaming?: boolean;
}

export interface LiveSuggestedActionItem {
  id: string;
  action: SuggestedAction;
  added: boolean;
  createdAt: string;
}

const VOICE_STORAGE_KEY = 'tanjiro_live_voice_name';

function loadSavedVoice(): LiveVoiceName {
  try {
    const saved = localStorage.getItem(VOICE_STORAGE_KEY) as LiveVoiceName | null;
    if (saved && LIVE_VOICE_OPTIONS.some((v) => v.id === saved)) {
      return saved;
    }
  } catch {
    // ignore
  }
  return 'Puck';
}

function float32ToPcm16Base64(float32: Float32Array): string {
  const int16 = new Int16Array(float32.length);
  for (let i = 0; i < float32.length; i++) {
    const clamped = Math.max(-1, Math.min(1, float32[i]));
    int16[i] = clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff;
  }
  const bytes = new Uint8Array(int16.buffer);
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

function base64Pcm24ToFloat32(base64: string): Float32Array<ArrayBuffer> {
  const binary = atob(base64);
  const byteLength = binary.length;
  const bytes = new Uint8Array(byteLength);
  for (let i = 0; i < byteLength; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  const int16 = new Int16Array(bytes.buffer);
  const buffer = new ArrayBuffer(int16.length * 4);
  const float32 = new Float32Array(buffer);
  for (let i = 0; i < int16.length; i++) {
    float32[i] = int16[i] / 32768;
  }
  return float32;
}

export function useLiveVoice(appContext?: Record<string, any>) {
  const [status, setStatus] = useState<LiveConnectionStatus>('disconnected');
  const [voiceName, setVoiceNameState] = useState<LiveVoiceName>(loadSavedVoice);
  const [isMuted, setIsMuted] = useState(false);
  const [isModelSpeaking, setIsModelSpeaking] = useState(false);
  const [micLevel, setMicLevel] = useState(0);
  const [callSeconds, setCallSeconds] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [transcripts, setTranscripts] = useState<LiveTranscriptEntry[]>([]);
  const [suggestedActions, setSuggestedActions] = useState<LiveSuggestedActionItem[]>([]);

  const wsRef = useRef<WebSocket | null>(null);
  const inputAudioCtxRef = useRef<AudioContext | null>(null);
  const outputAudioCtxRef = useRef<AudioContext | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const sourceNodeRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const nextStartTimeRef = useRef<number>(0);
  const activeSourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());
  const isMutedRef = useRef<boolean>(false);
  const callTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const contextRef = useRef(appContext);
  const voiceRef = useRef<LiveVoiceName>(voiceName);

  useEffect(() => {
    contextRef.current = appContext;
  }, [appContext]);

  useEffect(() => {
    isMutedRef.current = isMuted;
    if (isMuted) setMicLevel(0);
  }, [isMuted]);

  const stopAllOutputAudio = useCallback(() => {
    activeSourcesRef.current.forEach((src) => {
      try {
        src.stop();
      } catch {
        // ignore
      }
    });
    activeSourcesRef.current.clear();
    nextStartTimeRef.current = 0;
    setIsModelSpeaking(false);
  }, []);

  const cleanupResources = useCallback(() => {
    if (callTimerRef.current) {
      clearInterval(callTimerRef.current);
      callTimerRef.current = null;
    }

    stopAllOutputAudio();

    if (processorRef.current) {
      try {
        processorRef.current.disconnect();
      } catch {
        // ignore
      }
      processorRef.current.onaudioprocess = null;
      processorRef.current = null;
    }

    if (sourceNodeRef.current) {
      try {
        sourceNodeRef.current.disconnect();
      } catch {
        // ignore
      }
      sourceNodeRef.current = null;
    }

    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((track) => track.stop());
      mediaStreamRef.current = null;
    }

    if (inputAudioCtxRef.current) {
      inputAudioCtxRef.current.close().catch(() => {});
      inputAudioCtxRef.current = null;
    }

    if (outputAudioCtxRef.current) {
      outputAudioCtxRef.current.close().catch(() => {});
      outputAudioCtxRef.current = null;
    }

    if (wsRef.current) {
      const ws = wsRef.current;
      wsRef.current = null;
      if (ws.readyState === WebSocket.OPEN || ws.readyState === WebSocket.CONNECTING) {
        try {
          ws.close();
        } catch {
          // ignore
        }
      }
    }

    setMicLevel(0);
    setIsModelSpeaking(false);
  }, [stopAllOutputAudio]);

  useEffect(() => {
    return () => {
      cleanupResources();
    };
  }, [cleanupResources]);

  const appendTranscriptDelta = useCallback((role: 'user' | 'assistant', chunk: string) => {
    if (!chunk) return;
    setTranscripts((prev) => {
      const last = prev[prev.length - 1];
      if (last && last.role === role && last.isStreaming) {
        const updated = {
          ...last,
          text: `${last.text}${chunk}`,
        };
        return [...prev.slice(0, -1), updated];
      }

      const nextList = prev.map((item) =>
        item.isStreaming ? { ...item, isStreaming: false } : item
      );
      return [
        ...nextList,
        {
          id: `live-tr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          role,
          text: chunk.trimStart(),
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          isStreaming: true,
        },
      ];
    });
  }, []);

  const finalizeStreamingTranscripts = useCallback(() => {
    setTranscripts((prev) =>
      prev.map((item) => (item.isStreaming ? { ...item, isStreaming: false } : item))
    );
  }, []);

  const playPcmChunk = useCallback((base64Audio: string) => {
    const outCtx = outputAudioCtxRef.current;
    if (!outCtx) return;

    if (outCtx.state === 'suspended') {
      outCtx.resume().catch(() => {});
    }

    const float32 = base64Pcm24ToFloat32(base64Audio);
    if (float32.length === 0) return;

    const audioBuffer = outCtx.createBuffer(1, float32.length, 24000);
    audioBuffer.copyToChannel(float32, 0);

    const source = outCtx.createBufferSource();
    source.buffer = audioBuffer;
    source.connect(outCtx.destination);

    const startTime = Math.max(outCtx.currentTime + 0.02, nextStartTimeRef.current);
    nextStartTimeRef.current = startTime + audioBuffer.duration;

    activeSourcesRef.current.add(source);
    setIsModelSpeaking(true);

    source.onended = () => {
      activeSourcesRef.current.delete(source);
      if (activeSourcesRef.current.size === 0) {
        setIsModelSpeaking(false);
      }
    };

    source.start(startTime);
  }, []);

  const connect = useCallback(
    async (overrideVoice?: LiveVoiceName) => {
      cleanupResources();
      setError(null);
      setStatus('connecting');
      setCallSeconds(0);

      const targetVoice = overrideVoice || voiceRef.current;

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: {
            channelCount: 1,
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true,
          },
        });
        mediaStreamRef.current = stream;

        const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
        const inputCtx = new AudioCtx({ sampleRate: 16000 });
        const outputCtx = new AudioCtx({ sampleRate: 24000 });
        inputAudioCtxRef.current = inputCtx;
        outputAudioCtxRef.current = outputCtx;

        if (inputCtx.state === 'suspended') await inputCtx.resume();
        if (outputCtx.state === 'suspended') await outputCtx.resume();

        const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
        const ws = new WebSocket(`${protocol}//${window.location.host}/api/live`);
        wsRef.current = ws;

        let isSessionReady = false;

        ws.onopen = () => {
          ws.send(
            JSON.stringify({
              type: 'setup',
              voiceName: targetVoice,
              context: contextRef.current,
            })
          );
        };

        ws.onmessage = (event) => {
          try {
            const msg = JSON.parse(event.data);

            if (msg.type === 'ready') {
              isSessionReady = true;
              setStatus('connected');
              setError(null);

              // Start 16kHz PCM streaming from mic once Live session is ready
              const source = inputCtx.createMediaStreamSource(stream);
              const processor = inputCtx.createScriptProcessor(4096, 1, 1);
              sourceNodeRef.current = source;
              processorRef.current = processor;

              processor.onaudioprocess = (e) => {
                if (
                  !isSessionReady ||
                  isMutedRef.current ||
                  !wsRef.current ||
                  wsRef.current.readyState !== WebSocket.OPEN
                ) {
                  return;
                }

                const channelData = e.inputBuffer.getChannelData(0);

                // Calculate RMS mic level for responsive UI feedback
                let sumSquares = 0;
                for (let i = 0; i < channelData.length; i += 8) {
                  sumSquares += channelData[i] * channelData[i];
                }
                const rms = Math.sqrt(sumSquares / (channelData.length / 8));
                setMicLevel(Math.min(1, rms * 6));

                const base64Pcm = float32ToPcm16Base64(channelData);
                wsRef.current.send(
                  JSON.stringify({
                    type: 'audio',
                    audio: base64Pcm,
                  })
                );
              };

              source.connect(processor);
              processor.connect(inputCtx.destination);

              if (!callTimerRef.current) {
                callTimerRef.current = setInterval(() => {
                  setCallSeconds((prev) => prev + 1);
                }, 1000);
              }
            } else if (msg.type === 'audio' && msg.audio) {
              playPcmChunk(msg.audio);
            } else if (msg.type === 'interrupted') {
              stopAllOutputAudio();
              finalizeStreamingTranscripts();
            } else if (msg.type === 'turnComplete') {
              finalizeStreamingTranscripts();
            } else if (msg.type === 'inputTranscript' && msg.text) {
              appendTranscriptDelta('user', msg.text);
            } else if (msg.type === 'outputTranscript' && msg.text) {
              appendTranscriptDelta('assistant', msg.text);
            } else if (msg.type === 'suggestedAction' && msg.action) {
              setSuggestedActions((prev) => [
                {
                  id: `live-act-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                  action: msg.action,
                  added: false,
                  createdAt: new Date().toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit',
                  }),
                },
                ...prev,
              ]);
            } else if (msg.type === 'error') {
              setError(msg.error || 'Erro na sessão de voz em tempo real.');
              setStatus('error');
              cleanupResources();
            } else if (msg.type === 'closed') {
              finalizeStreamingTranscripts();
              setStatus('disconnected');
              cleanupResources();
            }
          } catch (parseErr) {
            console.error('Erro ao processar pacote Live API:', parseErr);
          }
        };

        ws.onerror = () => {
          setError('Falha na conexão WebSocket com o servidor de voz.');
          setStatus('error');
          cleanupResources();
        };

        ws.onclose = () => {
          finalizeStreamingTranscripts();
          setStatus((curr) => (curr === 'error' ? 'error' : 'disconnected'));
          cleanupResources();
        };
      } catch (err: any) {
        cleanupResources();
        let msg = 'Não foi possível iniciar o áudio para a chamada ao vivo.';
        if (err?.name === 'NotAllowedError' || err?.name === 'PermissionDeniedError') {
          msg = 'Permissão de microfone negada. Autorize o microfone nas configurações do navegador.';
        } else if (err?.name === 'NotFoundError' || err?.name === 'DevicesNotFoundError') {
          msg = 'Nenhum microfone encontrado neste dispositivo.';
        }
        setError(msg);
        setStatus('error');
      }
    },
    [
      appendTranscriptDelta,
      cleanupResources,
      finalizeStreamingTranscripts,
      playPcmChunk,
      stopAllOutputAudio,
    ]
  );

  const disconnect = useCallback(() => {
    finalizeStreamingTranscripts();
    cleanupResources();
    setStatus('disconnected');
  }, [cleanupResources, finalizeStreamingTranscripts]);

  const setVoiceName = useCallback(
    (nextVoice: LiveVoiceName) => {
      voiceRef.current = nextVoice;
      setVoiceNameState(nextVoice);
      try {
        localStorage.setItem(VOICE_STORAGE_KEY, nextVoice);
      } catch {
        // ignore
      }
      if (status === 'connected' || status === 'connecting') {
        connect(nextVoice);
      }
    },
    [connect, status]
  );

  const toggleMute = useCallback(() => {
    setIsMuted((prev) => !prev);
  }, []);

  const markActionAdded = useCallback((actionId: string) => {
    setSuggestedActions((prev) =>
      prev.map((item) => (item.id === actionId ? { ...item, added: true } : item))
    );
  }, []);

  const clearSessionHistory = useCallback(() => {
    setTranscripts([]);
    setSuggestedActions([]);
  }, []);

  return {
    status,
    voiceName,
    setVoiceName,
    isMuted,
    toggleMute,
    isModelSpeaking,
    micLevel,
    callSeconds,
    error,
    transcripts,
    suggestedActions,
    connect,
    disconnect,
    markActionAdded,
    clearSessionHistory,
  };
}
