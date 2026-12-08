import React, { useState } from 'react';
import { X, Send, Loader2, Maximize2, Phone } from 'lucide-react';
import { ChatMessage, SuggestedAction, AppTheme } from '../types';
import { VoiceMicButton } from './VoiceMicButton';

interface QuickAIAssistantDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  onNavigateToFullChat: () => void;
  onOpenLiveVoice?: () => void;
  messages: ChatMessage[];
  onSendMessage: (messageText: string, includeContext: boolean) => Promise<void>;
  isLoading: boolean;
  onAddSuggestedAction: (action: SuggestedAction) => void;
  theme?: AppTheme;
}

export const QuickAIAssistantDrawer: React.FC<QuickAIAssistantDrawerProps> = ({
  isOpen,
  onClose,
  onNavigateToFullChat,
  onOpenLiveVoice,
  messages,
  onSendMessage,
  isLoading,
  theme = 'astral',
}) => {
  const [inputText, setInputText] = useState('');

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim() || isLoading) return;
    const text = inputText.trim();
    setInputText('');
    await onSendMessage(text, true);
  };

  const lastAssistantMessage = [...messages].reverse().find((m) => m.role === 'assistant');

  return (
    <div className="fixed bottom-6 right-6 z-50 w-full max-w-md bg-[#323232] border border-[#4A4A4A] rounded-3xl shadow-2xl overflow-hidden flex flex-col h-[520px]">
      {/* Drawer Header */}
      <div className="p-3.5 bg-[#323232] border-b border-[#4A4A4A] flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-lg overflow-hidden shadow-sm border border-black/40 shrink-0">
            <div className="w-full h-full tanjiro-haori-pattern" />
          </div>
          <div>
            <h4 className="text-xs font-bold text-white leading-tight">Tanjiro • IA do Leivas</h4>
            <p className="text-[10px] text-[#E0D3C7]">Rotina • Estudos • Finanças</p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          {onOpenLiveVoice && (
            <button
              type="button"
              onClick={onOpenLiveVoice}
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#FC6E20] hover:bg-[#E45B10] text-white text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0"
              title="Iniciar conversa por voz em tempo real com o Tanjiro"
            >
              <Phone className="w-3.5 h-3.5" />
              <span>Ao Vivo</span>
            </button>
          )}
          <button
            onClick={() => {
              onClose();
              onNavigateToFullChat();
            }}
            className="p-1.5 text-[#E0D3C7] hover:text-[#FC6E20] hover:bg-[#1B1B1B] rounded-lg transition-colors cursor-pointer"
            title="Expandir para o Chat Completo"
          >
            <Maximize2 className="w-4 h-4" />
          </button>
          <button
            onClick={onClose}
            className="p-1.5 text-[#E0D3C7] hover:text-white hover:bg-[#1B1B1B] rounded-lg transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Message preview area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-[#1B1B1B]">
        {lastAssistantMessage ? (
          <div className="bg-[#323232] border border-[#4A4A4A] p-3.5 rounded-2xl text-xs text-[#FFE7D0] leading-relaxed">
            <span className="font-bold text-[#FC6E20] block mb-1">Última orientação do Tanjiro:</span>
            <p className="line-clamp-6 whitespace-pre-wrap">{lastAssistantMessage.content}</p>
          </div>
        ) : (
          <div className="text-center py-10 text-[#A3968A] text-xs">
            Pergunte algo ao Tanjiro para obter orientação rápida sobre sua rotina, estudos ou finanças.
          </div>
        )}

        {isLoading && (
          <div className="p-3 rounded-2xl bg-[#323232] border border-[#4A4A4A] flex items-center gap-2 text-xs text-[#E0D3C7]">
            <Loader2 className="w-4 h-4 animate-spin text-[#FC6E20]" />
            <span>Consultando Tanjiro...</span>
          </div>
        )}
      </div>

      {/* Input Form */}
      <form onSubmit={handleSubmit} className="p-3 bg-[#323232] border-t border-[#4A4A4A] flex items-center gap-2">
        <input
          type="text"
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          disabled={isLoading}
          placeholder="Pergunta rápida ao Tanjiro..."
          className="flex-1 bg-[#1B1B1B] border border-[#4A4A4A] rounded-xl px-3 py-2 text-xs text-white placeholder-[#A3968A] focus:outline-none focus:border-[#FC6E20]"
        />

        <VoiceMicButton
          theme={theme}
          tooltip="Gravar pergunta para transcrever com Gemini"
          onTranscriptChange={(text) => {
            setInputText((prev) => (prev.trim() ? `${prev.trim()} ${text}` : text));
          }}
        />

        <button
          type="submit"
          disabled={isLoading || !inputText.trim()}
          className="px-4 py-2 rounded-xl bg-[#FC6E20] hover:bg-[#E45B10] disabled:opacity-40 text-white font-bold text-xs shadow-md transition-all cursor-pointer flex items-center justify-center"
        >
          {isLoading ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Send className="w-4 h-4" />
          )}
        </button>
      </form>
    </div>
  );
};
