import React, { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import {
  Phone,
  PhoneOff,
  Mic,
  MicOff,
  X,
  Volume2,
  Plus,
  Check,
  Sparkles,
  Loader2,
  AlertCircle,
  Trash2,
} from 'lucide-react';
import {
  useLiveVoice,
  LIVE_VOICE_OPTIONS,
  LiveVoiceName,
} from '../hooks/useLiveVoice';
import { AppTheme, SuggestedAction } from '../types';

interface LiveVoiceModalProps {
  isOpen: boolean;
  onClose: () => void;
  appContext?: Record<string, any>;
  onAddSuggestedAction: (action: SuggestedAction) => void;
  theme?: AppTheme;
}

function formatCallDuration(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
}

export const LiveVoiceModal: React.FC<LiveVoiceModalProps> = ({
  isOpen,
  onClose,
  appContext,
  onAddSuggestedAction,
  theme = 'yellow',
}) => {
  const isAstral = theme === 'astral';
  const isYellow = theme === 'yellow';
  const isDark = theme === 'dark' || isYellow || isAstral;

  const {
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
  } = useLiveVoice(appContext);

  const transcriptEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    transcriptEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [transcripts]);

  // Block body scroll and support Escape key while open
  useEffect(() => {
    if (!isOpen || typeof document === 'undefined') return;

    const originalOverflow = document.body.style.overflow;
    const originalTouchAction = document.body.style.touchAction;
    document.body.style.overflow = 'hidden';
    document.body.style.touchAction = 'none';

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        disconnect();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = originalOverflow;
      document.body.style.touchAction = originalTouchAction;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [disconnect, isOpen, onClose]);

  const handleCloseModal = () => {
    disconnect();
    onClose();
  };

  if (!isOpen || typeof document === 'undefined') return null;

  const isConnected = status === 'connected';
  const isConnecting = status === 'connecting';

  const activeAccentClass = isAstral
    ? 'bg-[#24476C] text-[#E6E8E6] hover:bg-[#2E5885]'
    : isYellow
    ? 'bg-[#ffcd00] text-[#192230] hover:bg-[#e6b800]'
    : 'bg-[#FC6E20] text-white hover:bg-[#E45B10]';

  const cardSurfaceClass = isAstral
    ? 'astral-surface bg-[#1B1B1B] border-[#A8A9AD]/20 text-[#E6E8E6]'
    : isYellow
    ? 'bg-[#192230] border-[#3d474e] text-white'
    : isDark
    ? 'bg-[#262626] border-[#4A4A4A] text-white'
    : 'bg-white border-[#F0D5C0] text-[#1B1B1B]';

  const subSurfaceClass = isAstral
    ? 'astral-well bg-[#0A122A] border-[#A8A9AD]/18'
    : isYellow
    ? 'bg-[#2c2f38] border-[#3d474e]'
    : isDark
    ? 'bg-[#1B1B1B] border-[#4A4A4A]'
    : 'bg-[#FFF8F2] border-[#F0D5C0]';

  return createPortal(
    <div
      className="fixed inset-0 flex items-center justify-center p-3 sm:p-4 bg-black/85 backdrop-blur-md"
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        width: '100vw',
        height: '100dvh',
        zIndex: 999999,
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          handleCloseModal();
        }
      }}
      role="dialog"
      aria-modal="true"
      aria-label="Conversa por Voz ao Vivo com Tanjiro"
    >
      <div
        className={`relative w-full max-w-[calc(100vw-24px)] sm:max-w-2xl max-h-[92dvh] flex flex-col rounded-3xl border shadow-2xl overflow-hidden ${cardSurfaceClass}`}
        style={{
          maxHeight: '92dvh',
          maxWidth: 'calc(100vw - 24px)',
          zIndex: 1000000,
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Bar */}
        <div
          className={`p-4 border-b shrink-0 flex items-center justify-between gap-3 ${
            isYellow
              ? 'border-[#3d474e] bg-[#192230]'
              : isDark
              ? 'border-white/10 bg-[#262626]'
              : 'border-black/10 bg-[#FFF8F2]'
          }`}
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl overflow-hidden border border-black/30 shrink-0">
              <div className="w-full h-full tanjiro-haori-pattern" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-xs font-semibold opacity-80">
                <span>Conversa ao Vivo</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">
                  {isConnected ? formatCallDuration(callSeconds) : 'Pronto'}
                </span>
              </div>
              <h3 className="text-base sm:text-lg font-black leading-tight truncate">
                Tanjiro por Voz em Tempo Real
              </h3>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {(transcripts.length > 0 || suggestedActions.length > 0) && (
              <button
                type="button"
                onClick={clearSessionHistory}
                className="min-h-[44px] min-w-[44px] p-2.5 rounded-xl opacity-75 hover:opacity-100 hover:bg-white/10 cursor-pointer transition-colors flex items-center justify-center"
                title="Limpar transcrição da chamada"
                aria-label="Limpar transcrição da chamada"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}
            <button
              type="button"
              onClick={handleCloseModal}
              className="min-h-[44px] min-w-[44px] p-2.5 rounded-xl opacity-75 hover:opacity-100 hover:bg-white/10 cursor-pointer transition-colors flex items-center justify-center"
              title="Fechar conversa ao vivo"
              aria-label="Fechar modal"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Voice Selector Bar */}
        <div
          className={`px-4 py-3 border-b shrink-0 flex flex-col sm:flex-row sm:items-center justify-between gap-2 ${
            isYellow
              ? 'border-[#3d474e] bg-[#2c2f38]/60'
              : isDark
              ? 'border-white/10 bg-[#1B1B1B]/60'
              : 'border-black/10 bg-[#FFF8F2]/80'
          }`}
        >
          <div className="flex items-center gap-2 text-xs font-bold">
            <Volume2 className={`w-4 h-4 ${isYellow ? 'text-[#ffcd00]' : 'text-[#FC6E20]'}`} />
            <span>Voz do Tanjiro:</span>
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
            {LIVE_VOICE_OPTIONS.map((opt) => {
              const selected = voiceName === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setVoiceName(opt.id as LiveVoiceName)}
                  title={opt.description}
                  className={`min-h-[36px] px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap shrink-0 border ${
                    selected
                      ? isYellow
                        ? 'bg-[#ffcd00] text-[#192230] border-[#ffcd00]'
                        : 'bg-[#FC6E20] text-white border-[#FC6E20]'
                      : isDark
                      ? 'bg-black/20 text-slate-300 border-white/10 hover:text-white'
                      : 'bg-white text-[#5A524C] border-[#F0D5C0] hover:text-[#1B1B1B]'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Scrollable Content Area */}
        <div className="flex-1 overflow-y-auto overscroll-contain p-4 sm:p-5 space-y-4">
          {/* Live Audio Telemetry Card */}
          <div className={`p-4 rounded-2xl border flex items-center justify-between gap-4 ${subSurfaceClass}`}>
            <div className="flex items-center gap-3 min-w-0">
              <div
                className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 transition-transform ${
                  isConnected
                    ? isModelSpeaking
                      ? isYellow
                        ? 'bg-[#ffcd00] text-[#192230] scale-105'
                        : 'bg-[#FC6E20] text-white scale-105'
                      : 'bg-emerald-500/20 text-emerald-400'
                    : isConnecting
                    ? 'bg-amber-500/20 text-amber-400'
                    : isDark
                    ? 'bg-white/5 text-slate-400'
                    : 'bg-black/5 text-slate-500'
                }`}
              >
                {isConnecting ? (
                  <Loader2 className="w-6 h-6 animate-spin" />
                ) : isConnected && isModelSpeaking ? (
                  <Volume2 className="w-6 h-6 animate-pulse" />
                ) : isConnected && !isMuted ? (
                  <Mic className="w-6 h-6" />
                ) : (
                  <Phone className="w-6 h-6" />
                )}
              </div>

              <div className="min-w-0">
                <p className="text-sm font-bold leading-snug">
                  {isConnecting
                    ? 'Conectando chamada ao vivo...'
                    : isConnected
                    ? isModelSpeaking
                      ? 'Tanjiro está falando...'
                      : isMuted
                      ? 'Microfone silenciado'
                      : 'Ouvindo você em tempo real'
                    : status === 'error'
                    ? 'Conexão interrompida'
                    : 'Toque em Iniciar Conversa para falar'}
                </p>
                <p className={`text-xs mt-0.5 ${isDark ? 'text-slate-300' : 'text-[#5A524C]'}`}>
                  {LIVE_VOICE_OPTIONS.find((v) => v.id === voiceName)?.label} ·{' '}
                  {LIVE_VOICE_OPTIONS.find((v) => v.id === voiceName)?.description}
                </p>
              </div>
            </div>

            {/* Real-time Audio Level Meter (only animated during live stream) */}
            {isConnected && (
              <div className="flex items-end gap-1 h-8 shrink-0" aria-hidden="true">
                {[0.25, 0.55, 0.85, 0.65, 0.35].map((weight, idx) => {
                  const activeHeight = isModelSpeaking
                    ? Math.round(35 + weight * 60)
                    : isMuted
                    ? 15
                    : Math.round(18 + Math.min(1, micLevel * 1.4) * weight * 82);
                  return (
                    <span
                      key={idx}
                      className={`w-1.5 rounded-full transition-all duration-100 ${
                        isModelSpeaking
                          ? isYellow
                            ? 'bg-[#ffcd00]'
                            : 'bg-[#FC6E20]'
                          : 'bg-emerald-400'
                      }`}
                      style={{ height: `${activeHeight}%` }}
                    />
                  );
                })}
              </div>
            )}
          </div>

          {/* Error Banner */}
          {error && (
            <div
              role="alert"
              className="p-3.5 rounded-2xl border border-rose-500/50 bg-rose-950/70 text-rose-100 text-xs flex items-start gap-2.5"
            >
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {/* Suggested Actions 1-Click Cards */}
          {suggestedActions.length > 0 && (
            <div className={`p-4 rounded-2xl border space-y-2.5 ${subSurfaceClass}`}>
              <div className="flex items-center gap-2 text-xs font-bold">
                <Sparkles className={`w-4 h-4 ${isYellow ? 'text-[#ffcd00]' : 'text-[#FC6E20]'}`} />
                <span>Ações sugeridas na conversa (1-clique para salvar)</span>
              </div>

              <div className="space-y-2">
                {suggestedActions.map((item) => (
                  <div
                    key={item.id}
                    className={`p-3 rounded-xl border flex items-center justify-between gap-3 ${
                      isDark ? 'bg-black/25 border-white/10' : 'bg-white border-[#F0D5C0]'
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold leading-snug">{item.action.title}</p>
                      <p className={`text-[11px] mt-0.5 ${isDark ? 'text-slate-300' : 'text-[#5A524C]'}`}>
                        {item.action.category} · prioridade {item.action.priority}
                        {item.action.estimatedMinutes ? ` · ${item.action.estimatedMinutes} min` : ''}
                      </p>
                    </div>

                    <button
                      type="button"
                      disabled={item.added}
                      onClick={() => {
                        onAddSuggestedAction(item.action);
                        markActionAdded(item.id);
                      }}
                      className={`min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                        item.added
                          ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 cursor-default'
                          : activeAccentClass
                      }`}
                    >
                      {item.added ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          <span>Adicionado</span>
                        </>
                      ) : (
                        <>
                          <Plus className="w-3.5 h-3.5" />
                          <span>Adicionar</span>
                        </>
                      )}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Live Transcript Feed */}
          <div className="space-y-2.5">
            {transcripts.length === 0 ? (
              <div
                className={`p-6 rounded-2xl border text-center text-xs leading-relaxed ${subSurfaceClass} ${
                  isDark ? 'text-slate-300' : 'text-[#5A524C]'
                }`}
              >
                {isConnected
                  ? 'Pode falar normalmente! Pergunte sobre sua rotina, estudos ou peça para criar uma tarefa.'
                  : 'Quando iniciar a conversa, sua fala e as respostas do Tanjiro aparecerão transcritas aqui em tempo real.'}
              </div>
            ) : (
              transcripts.map((entry) => {
                const isUser = entry.role === 'user';
                return (
                  <div
                    key={entry.id}
                    className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}
                  >
                    <div
                      className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-xs sm:text-sm leading-relaxed border ${
                        isUser
                          ? isYellow
                            ? 'bg-[#ffcd00] text-[#192230] border-[#ffcd00] font-medium'
                            : 'bg-[#FC6E20] text-white border-[#FC6E20]'
                          : isDark
                          ? 'bg-[#2c2f38] text-white border-white/10'
                          : 'bg-[#FFF8F2] text-[#1B1B1B] border-[#F0D5C0]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-3 text-[10px] opacity-75 mb-1 font-semibold">
                        <span>{isUser ? 'Leivas' : 'Tanjiro'}</span>
                        <span className="font-mono tabular-nums">{entry.timestamp}</span>
                      </div>
                      <p className="whitespace-pre-wrap">{entry.text}</p>
                    </div>
                  </div>
                );
              })
            )}
            <div ref={transcriptEndRef} />
          </div>
        </div>

        {/* Bottom Thumb-Zone Controls */}
        <div
          className={`p-4 border-t shrink-0 flex items-center justify-between gap-3 ${
            isYellow
              ? 'border-[#3d474e] bg-[#192230]'
              : isDark
              ? 'border-white/10 bg-[#262626]'
              : 'border-black/10 bg-[#FFF8F2]'
          }`}
        >
          {isConnected ? (
            <>
              <button
                type="button"
                onClick={toggleMute}
                className={`min-h-[48px] px-4 py-2.5 rounded-2xl text-xs sm:text-sm font-bold border transition-all cursor-pointer flex items-center justify-center gap-2 whitespace-nowrap shrink-0 ${
                  isMuted
                    ? 'bg-amber-500/20 text-amber-300 border-amber-500/50'
                    : isDark
                    ? 'bg-[#2c2f38] text-white border-white/15 hover:bg-white/10'
                    : 'bg-white text-[#1B1B1B] border-[#F0D5C0] hover:bg-[#FFE7D0]'
                }`}
              >
                {isMuted ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                <span>{isMuted ? 'Ativar Microfone' : 'Mutar Microfone'}</span>
              </button>

              <button
                type="button"
                onClick={disconnect}
                className="flex-1 min-h-[48px] px-5 py-2.5 rounded-2xl bg-rose-600 hover:bg-rose-700 text-white text-xs sm:text-sm font-bold shadow-lg transition-all cursor-pointer flex items-center justify-center gap-2 whitespace-nowrap"
              >
                <PhoneOff className="w-4 h-4" />
                <span>Encerrar Conversa</span>
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => connect()}
              disabled={isConnecting}
              className={`w-full min-h-[48px] px-6 py-3 rounded-2xl text-sm font-bold shadow-lg transition-all cursor-pointer flex items-center justify-center gap-2 disabled:opacity-60 ${activeAccentClass}`}
            >
              {isConnecting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Conectando ao Tanjiro Live...</span>
                </>
              ) : (
                <>
                  <Phone className="w-4 h-4" />
                  <span>Iniciar Conversa por Voz</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
};
