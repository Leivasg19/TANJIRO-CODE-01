import React from 'react';
import { Mic, Square, Loader2, AlertCircle } from 'lucide-react';
import { useAudioTranscription } from '../hooks/useAudioTranscription';
import { AppTheme } from '../types';

interface VoiceMicButtonProps {
  onTranscriptChange: (text: string, isFinal: boolean) => void;
  className?: string;
  theme?: AppTheme;
  tooltip?: string;
}

function formatSeconds(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export const VoiceMicButton: React.FC<VoiceMicButtonProps> = ({
  onTranscriptChange,
  className = '',
  theme = 'light',
  tooltip = 'Gravar áudio para transcrever com Gemini',
}) => {
  const isAstral = theme === 'astral';
  const isYellow = theme === 'yellow';
  const isDark = theme === 'dark' || isYellow || isAstral;

  const {
    isRecording,
    isTranscribing,
    recordingSeconds,
    isSupported,
    error,
    toggleRecording,
    clearError,
  } = useAudioTranscription({
    onTranscript: (text) => {
      onTranscriptChange(text, true);
    },
  });

  if (!isSupported) {
    return null;
  }

  return (
    <div className="relative inline-flex items-center">
      <button
        type="button"
        onClick={() => {
          if (error) clearError();
          toggleRecording();
        }}
        disabled={isTranscribing}
        className={`min-h-[40px] min-w-[40px] px-2.5 py-2 rounded-xl border transition-all cursor-pointer flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 disabled:opacity-70 disabled:cursor-wait ${
          isRecording
            ? 'bg-rose-600 hover:bg-rose-700 text-white border-rose-500 ring-2 ring-rose-400/50 shadow-md'
            : isTranscribing
            ? isYellow
              ? 'bg-[#2c2f38] text-[#ffcd00] border-[#ffcd00]/60'
              : 'bg-[#262626] text-[#FC6E20] border-[#FC6E20]/50'
            : isDark
            ? 'bg-[#1B1B1B] hover:bg-[#262626] text-[#E0D3C7] hover:text-[#FC6E20] border-[#4A4A4A]'
            : 'bg-[#FFF8F2] hover:bg-[#FFE7D0] text-[#5A524C] hover:text-[#FC6E20] border-[#F0D5C0]'
        } ${className}`}
        title={
          isRecording
            ? 'Gravando áudio... Clique para parar e transcrever'
            : isTranscribing
            ? 'Transcrevendo áudio com Gemini...'
            : tooltip
        }
        aria-label={
          isRecording
            ? 'Parar gravação e transcrever'
            : isTranscribing
            ? 'Transcrevendo áudio'
            : tooltip
        }
      >
        {isTranscribing ? (
          <>
            <Loader2 className="w-4 h-4 animate-spin" />
            <span className="text-[11px] font-semibold hidden sm:inline">Transcrevendo...</span>
          </>
        ) : isRecording ? (
          <>
            <Square className="w-3.5 h-3.5 fill-current" />
            <span className="text-[11px] font-mono font-bold tabular-nums">
              {formatSeconds(recordingSeconds)}
            </span>
          </>
        ) : (
          <Mic className="w-4 h-4" />
        )}
      </button>

      {error && (
        <div
          role="alert"
          onClick={clearError}
          className="absolute bottom-full right-0 mb-2 w-64 p-2.5 rounded-xl bg-rose-950 text-rose-100 border border-rose-500/60 shadow-xl text-[11px] leading-snug z-50 cursor-pointer flex items-start gap-2"
          title="Clique para fechar o aviso"
        >
          <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}
    </div>
  );
};
