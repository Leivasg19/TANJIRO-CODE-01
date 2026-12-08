/**
 * ============================================================================
 * GEMINI AUDIO TRANSCRIPTION HOOK (useAudioTranscription.ts)
 * ============================================================================
 * Grava áudio do microfone via MediaRecorder e envia para o backend
 * (/api/audio/transcribe) usando o modelo gemini-3.5-transcribe.
 */

import { useState, useRef, useEffect, useCallback } from 'react';

export type TranscriptionStatus = 'idle' | 'recording' | 'transcribing';

export interface UseAudioTranscriptionOptions {
  onTranscript?: (text: string) => void;
  onError?: (errorMessage: string) => void;
}

export interface UseAudioTranscriptionReturn {
  status: TranscriptionStatus;
  isRecording: boolean;
  isTranscribing: boolean;
  recordingSeconds: number;
  isSupported: boolean;
  error: string | null;
  startRecording: () => Promise<void>;
  stopRecording: () => void;
  toggleRecording: () => Promise<void>;
  clearError: () => void;
}

function selectSupportedMimeType(): string {
  if (typeof MediaRecorder === 'undefined') return 'audio/webm';
  const candidates = [
    'audio/webm;codecs=opus',
    'audio/webm',
    'audio/mp4',
    'audio/ogg;codecs=opus',
    'audio/ogg',
  ];
  for (const type of candidates) {
    if (MediaRecorder.isTypeSupported(type)) {
      return type;
    }
  }
  return '';
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === 'string') {
        const commaIndex = reader.result.indexOf(',');
        resolve(commaIndex >= 0 ? reader.result.slice(commaIndex + 1) : reader.result);
      } else {
        reject(new Error('Falha ao converter áudio para Base64.'));
      }
    };
    reader.onerror = () => reject(new Error('Erro de leitura do áudio gravado.'));
    reader.readAsDataURL(blob);
  });
}

export function useAudioTranscription(
  options: UseAudioTranscriptionOptions = {}
): UseAudioTranscriptionReturn {
  const [status, setStatus] = useState<TranscriptionStatus>('idle');
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const isMountedRef = useRef(true);

  const onTranscriptRef = useRef(options.onTranscript);
  const onErrorRef = useRef(options.onError);

  useEffect(() => {
    onTranscriptRef.current = options.onTranscript;
    onErrorRef.current = options.onError;
  }, [options.onTranscript, options.onError]);

  const isSupported =
    typeof window !== 'undefined' &&
    typeof navigator !== 'undefined' &&
    Boolean(navigator.mediaDevices?.getUserMedia) &&
    typeof MediaRecorder !== 'undefined';

  const cleanupMedia = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((track) => track.stop());
      mediaStreamRef.current = null;
    }
    mediaRecorderRef.current = null;
  }, []);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        try {
          mediaRecorderRef.current.stop();
        } catch {
          // ignore
        }
      }
      cleanupMedia();
    };
  }, [cleanupMedia]);

  const transcribeBlob = useCallback(async (blob: Blob, mimeType: string) => {
    if (blob.size < 250) {
      const msg = 'Áudio muito curto. Fale um pouco mais perto do microfone.';
      if (isMountedRef.current) {
        setError(msg);
        setStatus('idle');
      }
      onErrorRef.current?.(msg);
      return;
    }

    try {
      const audioBase64 = await blobToBase64(blob);
      const response = await fetch('/api/audio/transcribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          audioBase64,
          mimeType: mimeType || blob.type || 'audio/webm',
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data?.error || 'Erro ao transcrever áudio com o Gemini.');
      }

      const transcript = (data?.transcript || '').trim();
      if (!transcript) {
        const emptyMsg = 'Nenhuma fala reconhecida no áudio gravado.';
        if (isMountedRef.current) {
          setError(emptyMsg);
          setStatus('idle');
        }
        onErrorRef.current?.(emptyMsg);
        return;
      }

      if (isMountedRef.current) {
        setStatus('idle');
        setError(null);
      }
      onTranscriptRef.current?.(transcript);
    } catch (err: any) {
      const msg = err?.message || 'Erro ao enviar áudio para transcrição.';
      if (isMountedRef.current) {
        setError(msg);
        setStatus('idle');
      }
      onErrorRef.current?.(msg);
    }
  }, []);

  const startRecording = useCallback(async () => {
    if (!isSupported) {
      const msg = 'Seu navegador não suporta gravação de áudio pelo microfone.';
      setError(msg);
      onErrorRef.current?.(msg);
      return;
    }

    if (status !== 'idle') return;
    setError(null);
    setRecordingSeconds(0);
    chunksRef.current = [];

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;

      const preferredMime = selectSupportedMimeType();
      const recorder = preferredMime
        ? new MediaRecorder(stream, { mimeType: preferredMime })
        : new MediaRecorder(stream);

      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          chunksRef.current.push(event.data);
        }
      };

      recorder.onstop = () => {
        const actualMime = recorder.mimeType || preferredMime || 'audio/webm';
        const recordedBlob = new Blob(chunksRef.current, { type: actualMime });
        chunksRef.current = [];
        cleanupMedia();

        if (!isMountedRef.current) return;
        setStatus('transcribing');
        transcribeBlob(recordedBlob, actualMime);
      };

      recorder.onerror = () => {
        cleanupMedia();
        const msg = 'Falha durante a captura de áudio do microfone.';
        if (isMountedRef.current) {
          setError(msg);
          setStatus('idle');
        }
        onErrorRef.current?.(msg);
      };

      recorder.start(250);
      setStatus('recording');

      timerRef.current = setInterval(() => {
        setRecordingSeconds((prev) => prev + 1);
      }, 1000);
    } catch (err: any) {
      cleanupMedia();
      let msg = 'Não foi possível acessar o microfone.';
      if (err?.name === 'NotAllowedError' || err?.name === 'PermissionDeniedError') {
        msg = 'Permissão de microfone negada. Autorize o acesso na barra do navegador.';
      } else if (err?.name === 'NotFoundError' || err?.name === 'DevicesNotFoundError') {
        msg = 'Nenhum microfone detectado neste dispositivo.';
      }
      if (isMountedRef.current) {
        setError(msg);
        setStatus('idle');
      }
      onErrorRef.current?.(msg);
    }
  }, [cleanupMedia, isSupported, status, transcribeBlob]);

  const stopRecording = useCallback(() => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
      try {
        mediaRecorderRef.current.stop();
      } catch {
        cleanupMedia();
        setStatus('idle');
      }
    }
  }, [cleanupMedia]);

  const toggleRecording = useCallback(async () => {
    if (status === 'recording') {
      stopRecording();
    } else if (status === 'idle') {
      await startRecording();
    }
  }, [startRecording, status, stopRecording]);

  const clearError = useCallback(() => setError(null), []);

  return {
    status,
    isRecording: status === 'recording',
    isTranscribing: status === 'transcribing',
    recordingSeconds,
    isSupported,
    error,
    startRecording,
    stopRecording,
    toggleRecording,
    clearError,
  };
}
