import React, { useState, useRef, useEffect } from 'react';
import { 
  Bot, 
  Send, 
  Sparkles, 
  Check, 
  Copy, 
  Plus, 
  Trash2, 
  Database, 
  Loader2,
  History,
  Download,
  MessageSquare,
  Clock,
  X,
  CheckCircle2,
  BookOpen,
  Phone
} from 'lucide-react';
import { ChatMessage, SuggestedAction, Task, Subject, FinanceGoal, IncomeIdea, ChatSession, DailyNote, AppTheme } from '../types';
import { TanjiroBadge } from './TanjiroBadge';
import { VoiceMicButton } from './VoiceMicButton';

interface AIChatViewProps {
  sessions: ChatSession[];
  activeSessionId: string;
  onSelectSession: (sessionId: string) => void;
  onCreateNewSession: () => void;
  onDeleteSession: (sessionId: string) => void;
  onRenameSession?: (sessionId: string, newTitle: string) => void;
  messages: ChatMessage[];
  onSendMessage: (messageText: string, includeContext: boolean) => Promise<void>;
  isLoading: boolean;
  onAddSuggestedAction: (action: SuggestedAction) => void;
  onClearHistory: () => void;
  tasks?: Task[];
  subjects?: Subject[];
  financeGoals?: FinanceGoal[];
  incomeIdeas?: IncomeIdea[];
  dailyNotes?: DailyNote[];
  onOpenDailyNotepad?: (date?: string) => void;
  onOpenLiveVoice?: () => void;
  theme?: AppTheme;
}

export const AIChatView: React.FC<AIChatViewProps> = ({
  sessions,
  activeSessionId,
  onSelectSession,
  onCreateNewSession,
  onDeleteSession,
  messages,
  onSendMessage,
  isLoading,
  onAddSuggestedAction,
  onClearHistory,
  dailyNotes = [],
  onOpenDailyNotepad,
  onOpenLiveVoice,
  theme = 'astral',
}) => {
  const [inputText, setInputText] = useState('');
  const [includeContext, setIncludeContext] = useState(true);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [addedActions, setAddedActions] = useState<Record<string, boolean>>({});
  const [isHistoryDrawerOpen, setIsHistoryDrawerOpen] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isLoading]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim() || isLoading) return;

    const text = inputText.trim();
    setInputText('');
    await onSendMessage(text, includeContext);
  };

  const handleCopy = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleAddAction = (actionKey: string, action: SuggestedAction) => {
    onAddSuggestedAction(action);
    setAddedActions((prev) => ({ ...prev, [actionKey]: true }));
  };

  // Export current conversation to a Markdown file
  const handleExportChat = () => {
    const activeSession = sessions.find((s) => s.id === activeSessionId);
    const sessionTitle = activeSession?.title || 'conversa-tanjiro';
    
    let mdContent = `# Conversa com Tanjiro, assistente de IA do Leivas\n`;
    mdContent += `**Sessão:** ${sessionTitle}\n`;
    mdContent += `**Data:** ${new Date().toLocaleDateString('pt-BR')}\n\n---\n\n`;

    messages.forEach((m) => {
      const sender = m.role === 'user' ? 'Leivas' : 'Tanjiro';
      mdContent += `### [${m.timestamp}] ${sender}\n${m.content}\n\n`;
    });

    const blob = new Blob([mdContent], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `tanjiro-${sessionTitle.toLowerCase().replace(/[^a-z0-9]/g, '-')}-${new Date().toISOString().split('T')[0]}.md`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const renderFormattedContent = (content: string) => {
    const lines = content.split('\n');
    return (
      <div className="space-y-2 text-sm leading-relaxed text-[#FFE7D0]">
        {lines.map((line, index) => {
          const trimmed = line.trim();

          if (trimmed.startsWith('### ') || trimmed.startsWith('## ')) {
            const headerText = trimmed.replace(/^###?\s+/, '');
            return (
              <h4 key={index} className="text-base font-bold text-white pt-2 pb-1 border-b border-[#4A4A4A]">
                {headerText}
              </h4>
            );
          }

          if (trimmed.startsWith('* ') || trimmed.startsWith('- ')) {
            const bulletText = trimmed.replace(/^[\*\-]\s+/, '');
            return (
              <div key={index} className="flex items-start gap-2 pl-2">
                <span className="text-[#FC6E20] font-bold mt-1 text-xs">•</span>
                <span className="flex-1" dangerouslySetInnerHTML={{ __html: formatBold(bulletText) }} />
              </div>
            );
          }

          if (/^\d+\.\s+/.test(trimmed)) {
            const num = trimmed.match(/^(\d+\.)\s+/)?.[1] || '•';
            const numText = trimmed.replace(/^\d+\.\s+/, '');
            return (
              <div key={index} className="flex items-start gap-2 pl-2">
                <span className="text-[#FC6E20] font-bold mt-0.5 text-xs">{num}</span>
                <span className="flex-1" dangerouslySetInnerHTML={{ __html: formatBold(numText) }} />
              </div>
            );
          }

          if (!trimmed) {
            return <div key={index} className="h-1" />;
          }

          return (
            <p key={index} dangerouslySetInnerHTML={{ __html: formatBold(trimmed) }} />
          );
        })}
      </div>
    );
  };

  const formatBold = (str: string) => {
    return str.replace(/\*\*(.*?)\*\*/g, '<strong class="text-white font-bold">$1</strong>');
  };

  const currentSession = sessions.find((s) => s.id === activeSessionId);
  const todayStr = new Date().toISOString().split('T')[0];
  const todayNote = dailyNotes.find((n) => n.date === todayStr);
  const todayHasNote = Boolean(todayNote && (todayNote.content || todayNote.devotionalNotes));

  return (
    <div className="relative flex flex-col h-[calc(100vh-160px)] min-h-[600px] bg-[#1B1B1B] border border-[#4A4A4A] rounded-3xl overflow-hidden shadow-2xl">
      {/* Chat Header */}
      <div className="p-4 sm:p-5 bg-[#323232] border-b border-[#4A4A4A] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <TanjiroBadge size="lg" showSubtitle={false} theme={theme} />
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#FC6E20]/20 text-[#FC6E20] border border-[#FC6E20]/40">
                <CheckCircle2 className="w-3 h-3 text-[#FC6E20]" />
                <span>Histórico Ativo</span>
              </span>
            </div>
            <p className="text-xs text-[#E0D3C7] mt-0.5 flex items-center gap-2">
              <span>Conversa ativa: <strong className="text-white">{currentSession?.title || 'Geral'}</strong></span>
              <span>•</span>
              <span className="text-[#FC6E20]">Acesso à rotina & bloco de notas</span>
            </p>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-2 flex-wrap">
          {/* Live Voice Conversation Button */}
          {onOpenLiveVoice && (
            <button
              type="button"
              onClick={onOpenLiveVoice}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#FC6E20] hover:bg-[#E45B10] text-xs font-bold text-white transition-all cursor-pointer shadow-xs whitespace-nowrap shrink-0"
              title="Iniciar conversa por voz em tempo real com o Tanjiro"
            >
              <Phone className="w-3.5 h-3.5" />
              <span>Voz ao Vivo</span>
            </button>
          )}

          {/* Integrated Notepad Button */}
          <button
            onClick={() => onOpenDailyNotepad?.()}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#1B1B1B] hover:bg-[#262626] text-xs font-bold text-[#FFE7D0] border border-[#4A4A4A] transition-all cursor-pointer shadow-xs"
            title="Abrir o Bloco de Notas Diário integrado do Leivas"
          >
            <BookOpen className="w-3.5 h-3.5 text-[#FC6E20]" />
            <span>Bloco de Notas</span>
            {todayHasNote ? (
              <span className="w-2 h-2 rounded-full bg-emerald-400" title="Considerações de hoje anotadas" />
            ) : (
              <span className="w-2 h-2 rounded-full bg-[#FC6E20]" title="Anotar considerações de hoje" />
            )}
          </button>

          {/* History Drawer Toggle Button */}
          <button
            onClick={() => setIsHistoryDrawerOpen(!isHistoryDrawerOpen)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
              isHistoryDrawerOpen
                ? 'bg-[#FC6E20] text-white border-[#FC6E20]'
                : 'bg-[#1B1B1B] text-[#FFE7D0] border-[#4A4A4A] hover:border-[#FC6E20]'
            }`}
            title="Abrir histórico de conversas anteriores"
          >
            <History className="w-3.5 h-3.5" />
            <span>Histórico ({sessions.length})</span>
          </button>

          {/* New Chat Button */}
          <button
            onClick={onCreateNewSession}
            className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#1B1B1B] hover:bg-[#262626] text-xs font-bold text-white border border-[#4A4A4A] hover:border-[#FC6E20] transition-all cursor-pointer"
            title="Iniciar uma nova conversa com o Tanjiro"
          >
            <Plus className="w-3.5 h-3.5 text-[#FC6E20]" />
            <span>Novo Chat</span>
          </button>

          {/* Export to File Button */}
          <button
            onClick={handleExportChat}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-[#1B1B1B] hover:bg-[#262626] text-xs font-semibold text-[#A3968A] hover:text-white border border-[#4A4A4A] transition-all cursor-pointer"
            title="Baixar conversa em arquivo .md"
          >
            <Download className="w-3.5 h-3.5 text-[#FC6E20]" />
            <span className="hidden md:inline">Exportar</span>
          </button>

          {/* Context Sync Toggle */}
          <button
            onClick={() => setIncludeContext(!includeContext)}
            className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
              includeContext
                ? 'bg-[#1B1B1B] border-[#FC6E20]/50 text-[#FC6E20]'
                : 'bg-[#1B1B1B] border-[#4A4A4A] text-[#A3968A]'
            }`}
            title="Permite que o Tanjiro consulte suas tarefas, bloco de notas e rotina"
          >
            <Database className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Contexto: {includeContext ? 'Ativo' : 'Off'}</span>
          </button>

          <button
            onClick={onClearHistory}
            className="p-1.5 text-[#A3968A] hover:text-rose-400 hover:bg-[#1B1B1B] rounded-xl transition-colors cursor-pointer"
            title="Limpar mensagens desta conversa"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Suggested Quick Topics Bar (Image 1 Palette) */}
      <div className="bg-[#262626] px-4 py-2.5 border-b border-[#4A4A4A] overflow-x-auto flex items-center gap-2 text-xs">
        <span className="text-[#E0D3C7] font-semibold whitespace-nowrap flex items-center gap-1">
          <Sparkles className="w-3.5 h-3.5 text-[#FC6E20]" />
          <span>Temas com o Tanjiro:</span>
        </span>

        {/* Quick Notepad Analysis Button */}
        <button
          onClick={() =>
            onSendMessage(
              'Tanjiro, por favor analise as considerações e anotações que fiz no meu Bloco de Notas Diário para hoje. Me dê uma devolutiva estruturada em tópicos: o que funcionou bem, pontos de atenção para ajustar amanhã e qual o foco prioritário para o próximo bloco de estudos.',
              includeContext
            )
          }
          className="whitespace-nowrap px-3 py-1 rounded-lg bg-[#323232] hover:bg-[#3D3D3D] text-[#FFE7D0] border border-[#FC6E20]/50 text-xs font-semibold transition-colors cursor-pointer flex items-center gap-1.5 shadow-xs"
        >
          <BookOpen className="w-3.5 h-3.5 text-[#FC6E20]" />
          <span>📝 Analisar Considerações de Hoje</span>
        </button>

        <button
          onClick={() =>
            onSendMessage(
              'Tanjiro, o tema de hoje é: Organização da minha rotina diária e estudos. Como planejar o dia com blocos de alta produtividade sem sobrecarga?',
              includeContext
            )
          }
          className="whitespace-nowrap px-3 py-1 rounded-lg bg-[#323232] hover:bg-[#3D3D3D] text-[#FFE7D0] border border-[#4A4A4A] text-xs font-medium transition-colors cursor-pointer"
        >
          📋 Rotina de Hoje
        </button>

        <button
          onClick={() =>
            onSendMessage(
              'Tanjiro, o tema de hoje é: Destravar matérias atrasadas e metodologia de estudo rápido. Analise minhas matérias pendentes e proponha um cronograma objetivo.',
              includeContext
            )
          }
          className="whitespace-nowrap px-3 py-1 rounded-lg bg-[#323232] hover:bg-[#3D3D3D] text-[#FFE7D0] border border-[#4A4A4A] text-xs font-medium transition-colors cursor-pointer"
        >
          📚 Matérias Pendentes
        </button>

        <button
          onClick={() =>
            onSendMessage(
              'Tanjiro, o tema de hoje é: Formas de aumentar meus ganhos e fazer renda extra (+R$ 250 a 500). Me apresente 3 opções práticas e realistas com roteiro para monetizar rápido.',
              includeContext
            )
          }
          className="whitespace-nowrap px-3 py-1 rounded-lg bg-[#323232] hover:bg-[#3D3D3D] text-[#FFE7D0] border border-[#4A4A4A] text-xs font-medium transition-colors cursor-pointer"
        >
          💰 Fazer Renda Extra (+R$ 250-500)
        </button>

        <button
          onClick={() =>
            onSendMessage(
              'Tanjiro, o tema de hoje é: Gestão de metas financeiras e carrinho de compras. Como equilibrar meus R$ 1600 fixos com investimentos para o futuro?',
              includeContext
            )
          }
          className="whitespace-nowrap px-3 py-1 rounded-lg bg-[#323232] hover:bg-[#3D3D3D] text-[#FFE7D0] border border-[#4A4A4A] text-xs font-medium transition-colors cursor-pointer"
        >
          🎯 Metas Financeiras
        </button>
      </div>

      {/* Main Body: Messages & History Sidebar Drawer */}
      <div className="flex-1 flex overflow-hidden relative">
        {/* Messages Scroll Area */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6 bg-[#1B1B1B]">
          {messages.map((msg) => {
            const isUser = msg.role === 'user';
            return (
              <div
                key={msg.id}
                className={`flex gap-3 sm:gap-4 ${isUser ? 'justify-end' : 'justify-start'}`}
              >
                {!isUser && (
                  <div className="w-8 h-8 rounded-xl overflow-hidden shadow-md shrink-0 border border-black/40">
                    <div className="w-full h-full tanjiro-haori-pattern" />
                  </div>
                )}

                <div
                  className={`max-w-2xl rounded-2xl p-4 sm:p-5 shadow-sm relative group ${
                    isUser
                      ? 'bg-[#FC6E20] text-white border border-[#FC6E20] rounded-tr-xs'
                      : 'bg-[#323232] border border-[#4A4A4A] text-[#FFE7D0] rounded-tl-xs'
                  }`}
                >
                  {/* Message Header */}
                  <div className="flex items-center justify-between text-[11px] text-[#E0D3C7] mb-2">
                    <span className="font-semibold text-white">{isUser ? 'Leivas' : 'Tanjiro, assistente de IA do Leivas'}</span>
                    <div className="flex items-center gap-2">
                      <span className="opacity-75">{msg.timestamp}</span>
                      {!isUser && (
                        <button
                          onClick={() => handleCopy(msg.id, msg.content)}
                          className="text-[#E0D3C7] hover:text-[#FC6E20] p-1 rounded transition-colors cursor-pointer"
                          title="Copiar resposta"
                        >
                          {copiedId === msg.id ? (
                            <Check className="w-3.5 h-3.5 text-[#FC6E20]" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Content */}
                  <div className="text-sm">
                    {isUser ? (
                      <p className="whitespace-pre-wrap leading-relaxed text-white">{msg.content}</p>
                    ) : (
                      renderFormattedContent(msg.content)
                    )}
                  </div>

                  {/* Suggested Actions Block (1-click to add to Tasks) */}
                  {msg.suggestedActions && msg.suggestedActions.length > 0 && (
                    <div className="mt-4 pt-3 border-t border-[#4A4A4A]">
                      <p className="text-[11px] font-bold text-[#FC6E20] uppercase tracking-wider mb-2 flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>Ações Práticas Sugeridas (1-clique para adicionar às tarefas):</span>
                      </p>

                      <div className="space-y-2">
                        {msg.suggestedActions.map((action, aIdx) => {
                          const actionKey = `${msg.id}-${aIdx}`;
                          const isAdded = addedActions[actionKey];

                          return (
                            <div
                              key={aIdx}
                              className="bg-[#1B1B1B] border border-[#4A4A4A] rounded-xl p-2.5 flex items-center justify-between gap-3"
                            >
                              <div className="flex-1 min-w-0">
                                <p className="text-xs font-semibold text-white">{action.title}</p>
                                <div className="flex items-center gap-2 text-[10px] text-[#E0D3C7] mt-0.5">
                                  <span className="uppercase font-bold text-[#FC6E20]">
                                    {action.category}
                                  </span>
                                  <span>• Prioridade {action.priority}</span>
                                  {action.estimatedMinutes && (
                                    <span>• {action.estimatedMinutes} min</span>
                                  )}
                                </div>
                              </div>

                              <button
                                onClick={() => handleAddAction(actionKey, action)}
                                disabled={isAdded}
                                className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1 transition-all cursor-pointer ${
                                  isAdded
                                    ? 'bg-[#FC6E20]/20 text-[#FC6E20] border border-[#FC6E20]/40 cursor-default'
                                    : 'bg-[#FC6E20] hover:bg-[#E45B10] text-white shadow-sm'
                                }`}
                              >
                                {isAdded ? (
                                  <>
                                    <Check className="w-3 h-3" />
                                    <span>Adicionado</span>
                                  </>
                                ) : (
                                  <>
                                    <Plus className="w-3 h-3" />
                                    <span>Adicionar</span>
                                  </>
                                )}
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            );
          })}

          {isLoading && (
            <div className="flex gap-3 justify-start">
              <div className="w-8 h-8 rounded-xl overflow-hidden shadow-md shrink-0 border border-black/40 animate-pulse">
                <div className="w-full h-full tanjiro-haori-pattern" />
              </div>
              <div className="bg-[#323232] border border-[#4A4A4A] rounded-2xl rounded-tl-xs p-4 flex items-center gap-3 text-[#E0D3C7] text-xs">
                <Loader2 className="w-4 h-4 animate-spin text-[#FC6E20]" />
                <span>
                  Tanjiro está estruturando sua orientação com foco nas suas rotinas, estudos e finanças...
                </span>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* History Sessions Drawer */}
        {isHistoryDrawerOpen && (
          <div className="absolute inset-y-0 right-0 z-30 w-80 bg-[#323232] border-l border-[#4A4A4A] shadow-2xl flex flex-col animate-in slide-in-from-right duration-200">
            {/* Drawer Header */}
            <div className="p-4 border-b border-[#4A4A4A] flex items-center justify-between bg-[#323232]">
              <div className="flex items-center gap-2">
                <History className="w-4 h-4 text-[#FC6E20]" />
                <h3 className="text-sm font-bold text-white">Histórico de Conversas</h3>
              </div>
              <button
                onClick={() => setIsHistoryDrawerOpen(false)}
                className="p-1 rounded-lg text-[#E0D3C7] hover:text-white hover:bg-[#1B1B1B] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Sessions List */}
            <div className="flex-1 overflow-y-auto p-3 space-y-2 bg-[#1B1B1B]">
              <button
                onClick={() => {
                  onCreateNewSession();
                  setIsHistoryDrawerOpen(false);
                }}
                className="w-full flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-[#FC6E20] hover:bg-[#E45B10] text-white font-bold text-xs shadow-md transition-all cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Iniciar Nova Conversa</span>
              </button>

              <div className="pt-2">
                <p className="text-[11px] font-semibold text-[#A3968A] uppercase tracking-wider px-2 mb-2">
                  Sessões Salvas ({sessions.length}):
                </p>

                <div className="space-y-1.5">
                  {sessions.map((sess) => {
                    const isActive = sess.id === activeSessionId;
                    return (
                      <div
                        key={sess.id}
                        onClick={() => {
                          onSelectSession(sess.id);
                          setIsHistoryDrawerOpen(false);
                        }}
                        className={`p-3 rounded-xl border text-left cursor-pointer transition-all flex items-start justify-between gap-2 group ${
                          isActive
                            ? 'bg-[#323232] border-[#FC6E20] text-white shadow-xs'
                            : 'bg-[#262626] border-[#4A4A4A] hover:border-[#FC6E20]/60 text-[#E0D3C7] hover:text-white'
                        }`}
                      >
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-bold truncate flex items-center gap-1.5">
                            <MessageSquare className="w-3.5 h-3.5 text-[#FC6E20] flex-shrink-0" />
                            <span className="truncate">{sess.title}</span>
                          </p>
                          <div className="flex items-center gap-2 text-[10px] text-[#A3968A] mt-1">
                            <span className="flex items-center gap-1">
                              <Clock className="w-3 h-3 text-[#4A4A4A]" />
                              {sess.createdAt}
                            </span>
                            <span>•</span>
                            <span>{sess.messages.length} msgs</span>
                          </div>
                        </div>

                        {sessions.length > 1 && (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              if (window.confirm(`Excluir o histórico de "${sess.title}"?`)) {
                                onDeleteSession(sess.id);
                              }
                            }}
                            className="opacity-0 group-hover:opacity-100 p-1 text-[#A3968A] hover:text-rose-400 rounded transition-opacity"
                            title="Excluir esta conversa"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Drawer Footer */}
            <div className="p-3 border-t border-[#4A4A4A] bg-[#323232] text-[11px] text-[#A3968A] text-center">
              <span>Armazenado com segurança no seu navegador.</span>
            </div>
          </div>
        )}
      </div>

      {/* Input Form */}
      <div className="p-4 bg-[#323232] border-t border-[#4A4A4A]">
        <form onSubmit={handleSubmit} className="flex items-center gap-2">
          <input
            type="text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            disabled={isLoading}
            placeholder="Pergunte ou fale com o Tanjiro (Ex: Agende 1h de Python hoje às 20h)..."
            className="flex-1 bg-[#1B1B1B] border border-[#4A4A4A] rounded-2xl px-4 py-3 text-sm text-white placeholder-[#A3968A] focus:outline-none focus:border-[#FC6E20] disabled:opacity-50"
          />

          {/* Voice Microphone Input */}
          <VoiceMicButton
            theme={theme}
            tooltip="Gravar áudio para transcrever com Gemini"
            onTranscriptChange={(text) => {
              setInputText((prev) => (prev.trim() ? `${prev.trim()} ${text}` : text));
            }}
          />

          <button
            type="submit"
            disabled={isLoading || !inputText.trim()}
            className="px-5 py-3 rounded-2xl bg-[#FC6E20] hover:bg-[#E45B10] disabled:opacity-40 text-white font-bold text-sm shadow-lg shadow-[#FC6E20]/20 transition-all hover:scale-102 flex items-center justify-center cursor-pointer"
            title="Enviar mensagem para o Tanjiro"
          >
            {isLoading ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              <Send className="w-5 h-5" />
            )}
          </button>
        </form>
        <div className="flex items-center justify-between text-[11px] text-[#A3968A] mt-2 px-1">
          <span>Pressione Enter para enviar.</span>
          <span className="flex items-center gap-1 text-[#FC6E20]">
            <CheckCircle2 className="w-3 h-3" />
            <span>Salvo no seu histórico</span>
          </span>
        </div>
      </div>
    </div>
  );
};
