import React, { useState, useEffect } from 'react';
import { 
  X, 
  Save, 
  Calendar, 
  Sparkles, 
  Bot, 
  Check, 
  ChevronLeft, 
  ChevronRight, 
  BookOpen, 
  HeartHandshake, 
  CheckCircle2, 
  AlertCircle, 
  Star, 
  Download,
  Trash2,
  FileText,
  Mic,
  RefreshCw
} from 'lucide-react';
import { DailyNote, AppTheme } from '../types';
import { VoiceMicButton } from './VoiceMicButton';

interface DailyNotepadModalProps {
  isOpen: boolean;
  onClose: () => void;
  dailyNotes: DailyNote[];
  onSaveNote: (note: DailyNote) => void;
  onDeleteNote: (noteId: string) => void;
  onAskTanjiroFeedback: (noteDate: string, noteContent: string) => void;
  theme?: AppTheme;
  initialDate?: string;
}

export const DailyNotepadModal: React.FC<DailyNotepadModalProps> = ({
  isOpen,
  onClose,
  dailyNotes,
  onSaveNote,
  onDeleteNote,
  onAskTanjiroFeedback,
  theme = 'light',
  initialDate,
}) => {
  const isYellow = theme === 'yellow';
  const isDark = theme === 'dark' || isYellow || theme === 'astral';
  const todayStr = new Date().toISOString().split('T')[0];

  const [selectedDate, setSelectedDate] = useState<string>(initialDate || todayStr);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [devotionalNotes, setDevotionalNotes] = useState('');
  const [whatWorked, setWhatWorked] = useState('');
  const [whatToImprove, setWhatToImprove] = useState('');
  const [dayRating, setDayRating] = useState<number>(5);
  const [activeTab, setActiveTab] = useState<'editor' | 'history'>('editor');
  const [saveStatus, setSaveStatus] = useState<'saved' | 'saving' | 'dirty'>('saved');

  // Refs to prevent background sync from wiping user text
  const lastLoadedDateRef = React.useRef<string | null>(null);
  const isDirtyRef = React.useRef<boolean>(false);
  const autoSaveTimerRef = React.useRef<any>(null);

  // Helper to load note for a specific date
  const loadNoteForDate = (dateToLoad: string) => {
    // Check if there is an unsaved local draft first
    let draftData: any = null;
    try {
      const rawDraft = localStorage.getItem(`tanjiro_notepad_draft_${dateToLoad}`);
      if (rawDraft) draftData = JSON.parse(rawDraft);
    } catch {
      // ignore
    }

    const existing = dailyNotes.find((n) => n.date === dateToLoad);
    const source = draftData || existing;

    if (source) {
      setTitle(source.title || '');
      setContent(source.content || '');
      setDevotionalNotes(source.devotionalNotes || '');
      setWhatWorked(source.whatWorked || '');
      setWhatToImprove(source.whatToImprove || '');
      setDayRating(source.dayRating || 5);
    } else {
      setTitle('');
      setContent('');
      setDevotionalNotes('');
      setWhatWorked('');
      setWhatToImprove('');
      setDayRating(5);
    }

    lastLoadedDateRef.current = dateToLoad;
    isDirtyRef.current = false;
    setSaveStatus('saved');
  };

  // Load note when modal opens or selectedDate explicitly changes
  useEffect(() => {
    if (isOpen) {
      if (initialDate && initialDate !== selectedDate) {
        setSelectedDate(initialDate);
        loadNoteForDate(initialDate);
      } else if (lastLoadedDateRef.current !== selectedDate) {
        loadNoteForDate(selectedDate);
      }
    } else {
      // Modal closed: reset loaded date ref
      lastLoadedDateRef.current = null;
    }
  }, [isOpen, selectedDate, initialDate]);

  // When external dailyNotes changes, only update if the user has NOT typed and date matches
  useEffect(() => {
    if (!isOpen) return;
    if (isDirtyRef.current) {
      // User is currently typing! DO NOT overwrite their text!
      return;
    }

    const existing = dailyNotes.find((n) => n.date === selectedDate);
    if (existing && lastLoadedDateRef.current === selectedDate) {
      // Only sync non-conflicting values if user hasn't made changes
      setTitle(existing.title || '');
      setContent(existing.content || '');
      setDevotionalNotes(existing.devotionalNotes || '');
      setWhatWorked(existing.whatWorked || '');
      setWhatToImprove(existing.whatToImprove || '');
      setDayRating(existing.dayRating || 5);
      setSaveStatus('saved');
    }
  }, [dailyNotes]);

  // Core save function
  const executeSave = (
    noteTitle: string = title,
    noteContent: string = content,
    noteDevotional: string = devotionalNotes,
    noteWorked: string = whatWorked,
    noteImprove: string = whatToImprove,
    noteRating: number = dayRating,
    targetDate: string = selectedDate
  ) => {
    const existing = dailyNotes.find((n) => n.date === targetDate);
    const updatedNote: DailyNote = {
      id: existing ? existing.id : `note-${Date.now()}`,
      date: targetDate,
      title: noteTitle.trim() || `Considerações de ${formatDateHuman(targetDate)}`,
      content: noteContent.trim(),
      devotionalNotes: noteDevotional.trim(),
      whatWorked: noteWorked.trim(),
      whatToImprove: noteImprove.trim(),
      dayRating: noteRating,
      updatedAt: new Date().toISOString(),
    };

    // Save to state & cloud
    onSaveNote(updatedNote);

    // Save to local draft backup
    try {
      localStorage.setItem(`tanjiro_notepad_draft_${targetDate}`, JSON.stringify(updatedNote));
    } catch {
      // ignore
    }

    isDirtyRef.current = false;
    setSaveStatus('saved');
  };

  // Schedule auto-save on typing (debounced by 700ms)
  const triggerAutoSave = (
    newTitle: string,
    newContent: string,
    newDevotional: string,
    newWorked: string,
    newImprove: string,
    newRating: number
  ) => {
    isDirtyRef.current = true;
    setSaveStatus('saving');

    if (autoSaveTimerRef.current) {
      clearTimeout(autoSaveTimerRef.current);
    }

    autoSaveTimerRef.current = setTimeout(() => {
      executeSave(newTitle, newContent, newDevotional, newWorked, newImprove, newRating, selectedDate);
    }, 700);
  };

  // Clean up timer on unmount
  useEffect(() => {
    return () => {
      if (autoSaveTimerRef.current) {
        clearTimeout(autoSaveTimerRef.current);
      }
    };
  }, []);

  if (!isOpen) return null;

  const handleSave = () => {
    if (autoSaveTimerRef.current) {
      clearTimeout(autoSaveTimerRef.current);
    }
    executeSave();
  };

  const handleDateShift = (days: number) => {
    // Flush current note before shifting date
    if (isDirtyRef.current) {
      executeSave();
    }
    const current = new Date(selectedDate + 'T12:00:00');
    current.setDate(current.getDate() + days);
    const newDateStr = current.toISOString().split('T')[0];
    setSelectedDate(newDateStr);
    loadNoteForDate(newDateStr);
  };

  const handleSelectDateExplicit = (newDateStr: string) => {
    if (isDirtyRef.current) {
      executeSave();
    }
    setSelectedDate(newDateStr);
    loadNoteForDate(newDateStr);
  };

  const formatDateHuman = (dStr: string) => {
    try {
      const [year, month, day] = dStr.split('-').map(Number);
      const date = new Date(year, month - 1, day);
      return new Intl.DateTimeFormat('pt-BR', {
        weekday: 'short',
        day: 'numeric',
        month: 'short',
      }).format(date);
    } catch {
      return dStr;
    }
  };

  const isToday = selectedDate === todayStr;

  const handleAskTanjiro = () => {
    handleSave();
    const summary = `Data: ${selectedDate} (${formatDateHuman(selectedDate)})\n\n` +
      `Título: ${title || 'Sem título'}\n` +
      `Considerações Gerais: ${content || 'Não preenchido'}\n` +
      `Devocional & Oração: ${devotionalNotes || 'Não preenchido'}\n` +
      `O que funcionou: ${whatWorked || 'Não preenchido'}\n` +
      `O que precisa de ajuste: ${whatToImprove || 'Não preenchido'}\n` +
      `Avaliação do dia: ${dayRating}/5 estrelas`;

    onAskTanjiroFeedback(selectedDate, summary);
    onClose();
  };

  const handleExportSingleNote = () => {
    let md = `# Considerações do Dia - ${selectedDate} (${formatDateHuman(selectedDate)})\n`;
    md += `Autor: Leivas\n`;
    md += `Avaliação: ${dayRating}/5 estrelas\n\n`;
    md += `## 🎯 Considerações Gerais\n${content || 'Nenhuma consideração anotada.'}\n\n`;
    md += `## 🙏 Devocional & Oração (40 min)\n${devotionalNotes || 'Nenhuma reflexão espiritual anotada.'}\n\n`;
    md += `## ✅ O que Funcionou Bem\n${whatWorked || 'Nenhum ponto registrado.'}\n\n`;
    md += `## 🔧 O que Ajustar para Amanhã\n${whatToImprove || 'Nenhum ajuste registrado.'}\n\n`;

    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `consideracoes-leivas-${selectedDate}.md`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/70 backdrop-blur-xs animate-in fade-in duration-150">
      <div 
        className={`w-full max-w-4xl max-h-[92vh] flex flex-col rounded-3xl border shadow-2xl overflow-hidden transition-all ${
          isDark 
            ? 'bg-[#323232] border-[#4A4A4A] text-white' 
            : 'bg-white border-[#F0D5C0] text-[#1B1B1B]'
        }`}
      >
        {/* Top Header */}
        <div className={`p-4 sm:p-5 border-b flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
          isDark ? 'bg-[#323232] border-[#4A4A4A]' : 'bg-[#FFF8F2] border-[#F0D5C0]'
        }`}>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl flex items-center justify-center font-bold shadow-md bg-[#FC6E20] text-white">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-base sm:text-lg font-bold">Bloco de Notas & Considerações Diárias</h3>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold border bg-[#FC6E20]/15 text-[#FC6E20] border-[#FC6E20]/30">
                  Integrado ao Tanjiro
                </span>
              </div>
              <p className={`text-xs mt-0.5 ${isDark ? 'text-[#E0D3C7]' : 'text-[#5A524C]'}`}>
                Anote suas reflexões, devocional e aprendizados de cada dia para o Leivas & Tanjiro consultarem.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* View Switcher: Editor vs Histórico */}
            <div className={`flex rounded-xl p-0.5 border text-xs font-semibold ${
              isDark ? 'bg-[#1B1B1B] border-[#4A4A4A]' : 'bg-white border-[#F0D5C0]'
            }`}>
              <button
                onClick={() => setActiveTab('editor')}
                className={`px-3 py-1.5 rounded-lg transition-colors cursor-pointer ${
                  activeTab === 'editor'
                    ? 'bg-[#FC6E20] text-white'
                    : isDark ? 'text-[#E0D3C7]' : 'text-[#5A524C]'
                }`}
              >
                Anotação do Dia
              </button>
              <button
                onClick={() => setActiveTab('history')}
                className={`px-3 py-1.5 rounded-lg transition-colors cursor-pointer ${
                  activeTab === 'history'
                    ? 'bg-[#FC6E20] text-white'
                    : isDark ? 'text-[#E0D3C7]' : 'text-[#5A524C]'
                }`}
              >
                Histórico ({dailyNotes.length})
              </button>
            </div>

            <button
              onClick={onClose}
              className={`p-2 rounded-xl transition-colors cursor-pointer ${
                isDark ? 'text-[#A3968A] hover:text-white hover:bg-[#1B1B1B]' : 'text-[#8E8277] hover:text-[#1B1B1B] hover:bg-[#FFE7D0]'
              }`}
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Content Area */}
        {activeTab === 'editor' ? (
          <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5">
            {/* Date Navigation Bar */}
            <div className={`p-3 rounded-2xl border flex flex-wrap items-center justify-between gap-3 ${
              isDark ? 'bg-[#051824] border-[#3b5265]/70' : 'bg-[#f4f7f9] border-[#cbd5e1]'
            }`}>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => handleDateShift(-1)}
                  className={`p-1.5 rounded-lg border transition-colors cursor-pointer ${
                    isDark ? 'bg-[#162936] border-[#3b5265] text-[#9fb3c4] hover:text-white' : 'bg-white border-[#cbd5e1] text-[#64748b] hover:text-[#0f172a]'
                  }`}
                  title="Dia anterior"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>

                <div className="flex items-center gap-2">
                  <Calendar className={`w-4 h-4 ${isDark ? 'text-[#27e9b5]' : 'text-[#0d9488]'}`} />
                  <input
                    type="date"
                    value={selectedDate}
                    onChange={(e) => handleSelectDateExplicit(e.target.value)}
                    className={`text-xs font-bold px-2.5 py-1.5 rounded-lg border focus:outline-none ${
                      isDark ? 'bg-[#162936] border-[#3b5265] text-white' : 'bg-white border-[#cbd5e1] text-[#15222e]'
                    }`}
                  />
                  <span className="text-xs font-semibold capitalize opacity-90">
                    ({formatDateHuman(selectedDate)})
                  </span>
                </div>

                <button
                  onClick={() => handleDateShift(1)}
                  className={`p-1.5 rounded-lg border transition-colors cursor-pointer ${
                    isDark ? 'bg-[#162936] border-[#3b5265] text-[#9fb3c4] hover:text-white' : 'bg-white border-[#cbd5e1] text-[#64748b] hover:text-[#0f172a]'
                  }`}
                  title="Próximo dia"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>

                {!isToday && (
                  <button
                    onClick={() => handleSelectDateExplicit(todayStr)}
                    className={`text-xs font-bold px-2.5 py-1 rounded-lg border cursor-pointer ${
                      isDark ? 'bg-[#27e9b5]/20 text-[#27e9b5] border-[#27e9b5]/30' : 'bg-[#0d9488]/15 text-[#0d9488] border-[#0d9488]/25'
                    }`}
                  >
                    Ir para Hoje
                  </button>
                )}
              </div>

              {/* Autosave & Day Rating */}
              <div className="flex items-center gap-3">
                {/* Autosave Status Pill */}
                <div className={`px-2.5 py-1 rounded-full text-[11px] font-semibold flex items-center gap-1.5 transition-all ${
                  saveStatus === 'saving'
                    ? 'bg-amber-500/20 text-amber-500 border border-amber-500/30'
                    : saveStatus === 'saved'
                    ? 'bg-emerald-500/20 text-emerald-500 border border-emerald-500/30'
                    : 'bg-slate-500/20 text-slate-400 border border-slate-500/30'
                }`}>
                  {saveStatus === 'saving' && (
                    <>
                      <span className="w-2 h-2 rounded-full bg-amber-400 animate-ping shrink-0" />
                      <span>Salvando...</span>
                    </>
                  )}
                  {saveStatus === 'saved' && (
                    <>
                      <Check className="w-3 h-3 text-emerald-400 shrink-0" />
                      <span>Salvo automaticamente</span>
                    </>
                  )}
                  {saveStatus === 'dirty' && (
                    <>
                      <span className="w-2 h-2 rounded-full bg-slate-400 shrink-0" />
                      <span>Não salvo</span>
                    </>
                  )}
                </div>

                <div className="flex items-center gap-1.5">
                  <span className={`text-xs font-semibold ${isDark ? 'text-[#9fb3c4]' : 'text-[#64748b]'}`}>
                    Nota do dia:
                  </span>
                  <div className="flex items-center gap-1">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => {
                          setDayRating(star);
                          triggerAutoSave(title, content, devotionalNotes, whatWorked, whatToImprove, star);
                        }}
                        className="p-1 cursor-pointer transition-transform hover:scale-120"
                        title={`${star} estrelas`}
                      >
                        <Star
                          className={`w-4 h-4 ${
                            star <= dayRating
                              ? 'text-amber-400 fill-amber-400'
                              : isDark ? 'text-[#3b5265]' : 'text-[#cbd5e1]'
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Title / Headline */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className={`text-xs font-bold ${isDark ? 'text-[#9fb3c4]' : 'text-[#52667a]'}`}>
                  Título ou Frase Síntese do Dia:
                </label>
                <span className={`text-[11px] ${isDark ? 'text-[#9fb3c4]/70' : 'text-[#64748b]'}`}>
                  {title.length} caracteres • salvamento instantâneo
                </span>
              </div>
              <input
                type="text"
                value={title}
                onChange={(e) => {
                  const val = e.target.value;
                  setTitle(val);
                  triggerAutoSave(val, content, devotionalNotes, whatWorked, whatToImprove, dayRating);
                }}
                placeholder="Ex: Foco no devocional matinal e bom avanço em Redes de Computadores..."
                className={`w-full text-sm font-semibold rounded-xl px-3.5 py-2.5 border focus:outline-none transition-colors ${
                  isDark 
                    ? 'bg-[#051824] border-[#3b5265] text-white focus:border-[#27e9b5]' 
                    : 'bg-white border-[#cbd5e1] text-[#15222e] focus:border-[#0d9488]'
                }`}
              />
            </div>

            {/* Field 1: Considerações Gerais do Dia */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className={`text-xs font-bold flex items-center gap-1.5 ${isDark ? 'text-white' : 'text-[#15222e]'}`}>
                  <FileText className={`w-3.5 h-3.5 ${isDark ? 'text-[#27e9b5]' : 'text-[#0d9488]'}`} />
                  <span>Considerações Gerais & Como Foi o Seu Dia:</span>
                </label>
                <div className="flex items-center gap-2">
                  <VoiceMicButton
                    theme={theme}
                    tooltip="Ditar considerações por voz (pt-BR)"
                    onTranscriptChange={(text) => {
                      setContent((prev) => {
                        const next = prev ? `${prev} ${text}` : text;
                        triggerAutoSave(title, next, devotionalNotes, whatWorked, whatToImprove, dayRating);
                        return next;
                      });
                    }}
                  />
                  <span className={`text-[11px] ${isDark ? 'text-[#9fb3c4]' : 'text-[#64748b]'}`}>
                    O que rolou na sua rotina, estágio, faculdade e energia
                  </span>
                </div>
              </div>
              <textarea
                rows={4}
                value={content}
                onChange={(e) => {
                  const val = e.target.value;
                  setContent(val);
                  triggerAutoSave(title, val, devotionalNotes, whatWorked, whatToImprove, dayRating);
                }}
                placeholder="Escreva ou dite sobre o seu dia: seus desafios, como gerenciou os horários de estágio e aula, como se sentiu e o que você aprendeu hoje..."
                className={`w-full text-sm rounded-xl p-3.5 border focus:outline-none transition-colors leading-relaxed ${
                  isDark 
                    ? 'bg-[#051824] border-[#3b5265] text-white placeholder-[#9fb3c4]/70 focus:border-[#27e9b5]' 
                    : 'bg-white border-[#cbd5e1] text-[#15222e] placeholder-[#94a3b8] focus:border-[#0d9488]'
                }`}
              />
            </div>

            {/* Field 2: Devocional & Oração (40 min) */}
            <div className={`p-4 rounded-2xl border ${
              isDark ? 'bg-[#051824]/60 border-[#3b5265]/80' : 'bg-[#f8fafc] border-[#cbd5e1]'
            }`}>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-bold flex items-center gap-1.5 text-amber-500">
                  <HeartHandshake className="w-4 h-4 text-amber-500" />
                  <span>🙏 Devocional & Oração (40 Minutos de Blindagem Espiritual):</span>
                </label>
                <div className="flex items-center gap-2">
                  <VoiceMicButton
                    theme={theme}
                    tooltip="Ditar notas do devocional por voz (pt-BR)"
                    onTranscriptChange={(text) => {
                      setDevotionalNotes((prev) => {
                        const next = prev ? `${prev} ${text}` : text;
                        triggerAutoSave(title, content, next, whatWorked, whatToImprove, dayRating);
                        return next;
                      });
                    }}
                  />
                  <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                    isDark ? 'bg-amber-400/15 text-amber-300' : 'bg-amber-100 text-amber-800'
                  }`}>
                    Hábito Inegociável
                  </span>
                </div>
              </div>
              <textarea
                rows={2}
                value={devotionalNotes}
                onChange={(e) => {
                  const val = e.target.value;
                  setDevotionalNotes(val);
                  triggerAutoSave(title, content, val, whatWorked, whatToImprove, dayRating);
                }}
                placeholder="Passagem bíblica lida, motivo de gratidão, reflexão e direcionamento de oração de hoje..."
                className={`w-full text-xs rounded-xl p-3 border focus:outline-none transition-colors ${
                  isDark 
                    ? 'bg-[#162936] border-[#3b5265] text-white placeholder-[#9fb3c4]/70 focus:border-amber-400' 
                    : 'bg-white border-[#cbd5e1] text-[#15222e] placeholder-[#94a3b8] focus:border-amber-500'
                }`}
              />
            </div>

            {/* Grid 2 cols: O que funcionou bem vs O que ajustar */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* O que funcionou bem */}
              <div className={`p-3.5 rounded-2xl border ${
                isDark ? 'bg-[#051824]/60 border-[#3b5265]/80' : 'bg-[#f0fdf4] border-[#bbf7d0]'
              }`}>
                <label className="text-xs font-bold flex items-center gap-1.5 text-emerald-500 mb-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                  <span>O que Funcionou Muito Bem Hoje:</span>
                </label>
                <textarea
                  rows={2}
                  value={whatWorked}
                  onChange={(e) => {
                    const val = e.target.value;
                    setWhatWorked(val);
                    triggerAutoSave(title, content, devotionalNotes, val, whatToImprove, dayRating);
                  }}
                  placeholder="Ex: Consegui acordar pontualmente, manter o foco na academia e não me dispersar no trabalho..."
                  className={`w-full text-xs rounded-xl p-2.5 border focus:outline-none ${
                    isDark 
                      ? 'bg-[#162936] border-[#3b5265] text-white focus:border-emerald-400' 
                      : 'bg-white border-[#cbd5e1] text-[#15222e] focus:border-emerald-500'
                  }`}
                />
              </div>

              {/* O que ajustar para amanhã */}
              <div className={`p-3.5 rounded-2xl border ${
                isDark ? 'bg-[#051824]/60 border-[#3b5265]/80' : 'bg-[#fff7ed] border-[#fed7aa]'
              }`}>
                <label className="text-xs font-bold flex items-center gap-1.5 text-orange-500 mb-1.5">
                  <AlertCircle className="w-4 h-4 text-orange-500" />
                  <span>O que Ajustar / Evitar Amanhã:</span>
                </label>
                <textarea
                  rows={2}
                  value={whatToImprove}
                  onChange={(e) => {
                    const val = e.target.value;
                    setWhatToImprove(val);
                    triggerAutoSave(title, content, devotionalNotes, whatWorked, val, dayRating);
                  }}
                  placeholder="Ex: Evitar mexer no celular no ônibus de ida; usar o tempo para ler documentação de Python..."
                  className={`w-full text-xs rounded-xl p-2.5 border focus:outline-none ${
                    isDark 
                      ? 'bg-[#162936] border-[#3b5265] text-white focus:border-orange-400' 
                      : 'bg-white border-[#cbd5e1] text-[#15222e] focus:border-orange-500'
                  }`}
                />
              </div>
            </div>
          </div>
        ) : (
          /* History View */
          <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-bold">Todas as Anotações e Considerações Salvas</h4>
              <span className={`text-xs ${isDark ? 'text-[#9fb3c4]' : 'text-[#64748b]'}`}>
                {dailyNotes.length} registro{dailyNotes.length !== 1 ? 's' : ''}
              </span>
            </div>

            {dailyNotes.length === 0 ? (
              <div className={`text-center py-12 rounded-2xl border border-dashed ${
                isDark ? 'border-[#3b5265] text-[#9fb3c4]' : 'border-[#cbd5e1] text-[#64748b]'
              }`}>
                Nenhuma anotação registrada ainda. Crie sua primeira nota na aba "Anotação do Dia"!
              </div>
            ) : (
              <div className="space-y-3">
                {dailyNotes
                  .sort((a, b) => b.date.localeCompare(a.date))
                  .map((note) => (
                    <div
                      key={note.id}
                      className={`p-4 rounded-2xl border transition-all ${
                        note.date === selectedDate
                          ? isDark ? 'bg-[#051824] border-[#27e9b5]' : 'bg-[#eef4f8] border-[#0d9488]'
                          : isDark ? 'bg-[#051824]/60 border-[#3b5265]/60 hover:border-[#3b5265]' : 'bg-[#f8fafc] border-[#e2e8f0] hover:border-[#cbd5e1]'
                      }`}
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2">
                        <div className="flex items-center gap-2">
                          <span className={`text-xs font-bold px-2 py-0.5 rounded-lg border ${
                            isDark ? 'bg-[#162936] border-[#3b5265] text-[#27e9b5]' : 'bg-white border-[#cbd5e1] text-[#0d9488]'
                          }`}>
                            📅 {formatDateHuman(note.date)} ({note.date})
                          </span>
                          <span className="text-sm font-bold">{note.title || 'Considerações do Dia'}</span>
                        </div>

                        <div className="flex items-center gap-2">
                          <div className="flex items-center gap-0.5">
                            {[1, 2, 3, 4, 5].map((s) => (
                              <Star
                                key={s}
                                className={`w-3.5 h-3.5 ${
                                  s <= (note.dayRating || 5)
                                    ? 'text-amber-400 fill-amber-400'
                                    : isDark ? 'text-[#3b5265]' : 'text-[#cbd5e1]'
                                }`}
                              />
                            ))}
                          </div>

                          <button
                            onClick={() => {
                              setSelectedDate(note.date);
                              setActiveTab('editor');
                            }}
                            className={`px-2.5 py-1 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                              isDark ? 'bg-[#162936] text-[#27e9b5] border-[#3b5265]' : 'bg-white text-[#0d9488] border-[#cbd5e1]'
                            }`}
                          >
                            Editar
                          </button>

                          <button
                            onClick={() => {
                              if (window.confirm(`Excluir as anotações do dia ${note.date}?`)) {
                                onDeleteNote(note.id);
                              }
                            }}
                            className="p-1 text-[#9fb3c4] hover:text-rose-400 rounded transition-colors cursor-pointer"
                            title="Excluir nota"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>

                      {note.content && (
                        <p className={`text-xs line-clamp-3 leading-relaxed ${isDark ? 'text-[#f1f7f9]' : 'text-[#334155]'}`}>
                          {note.content}
                        </p>
                      )}

                      {note.devotionalNotes && (
                        <div className="mt-2 text-[11px] text-amber-500 flex items-start gap-1">
                          <span>🙏 Devocional:</span>
                          <span className="line-clamp-1 italic">{note.devotionalNotes}</span>
                        </div>
                      )}
                    </div>
                  ))}
              </div>
            )}
          </div>
        )}

        {/* Modal Footer Controls */}
        <div className={`p-4 border-t flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
          isDark ? 'bg-[#323232] border-[#4A4A4A]' : 'bg-[#FFF8F2] border-[#F0D5C0]'
        }`}>
          <div className="flex items-center gap-2">
            <button
              onClick={handleExportSingleNote}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                isDark ? 'bg-[#1B1B1B] hover:bg-[#262626] text-[#E0D3C7] border-[#4A4A4A]' : 'bg-white hover:bg-[#FFE7D0] text-[#5A524C] border-[#F0D5C0]'
              }`}
              title="Baixar notas do dia em Markdown"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Exportar .md</span>
            </button>

            {saveStatus === 'saving' && (
              <span className="flex items-center gap-1.5 text-xs font-bold text-amber-500 animate-pulse">
                <span className="w-2 h-2 rounded-full bg-amber-400" />
                <span>Salvando alterações...</span>
              </span>
            )}
            {saveStatus === 'saved' && (
              <span className="flex items-center gap-1.5 text-xs font-bold text-emerald-500 animate-fade-in">
                <Check className="w-4 h-4 text-emerald-400" />
                <span>Salvo no Bloco de Notas</span>
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {/* Ask Tanjiro button */}
            <button
              onClick={handleAskTanjiro}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all shadow-md cursor-pointer ${
                isDark 
                  ? 'bg-[#1B1B1B] text-[#FC6E20] border border-[#FC6E20]/50 hover:bg-[#262626]' 
                  : 'bg-[#FFF8F2] text-[#FC6E20] border border-[#FC6E20]/50 hover:bg-[#FFE7D0]'
              }`}
              title="Pede uma análise e feedback completo do Tanjiro sobre as considerações deste dia"
            >
              <Bot className="w-4 h-4" />
              <span>Pedir Feedback do Tanjiro</span>
            </button>

            {/* Save Note Button */}
            <button
              onClick={handleSave}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold transition-all shadow-md hover:scale-102 cursor-pointer bg-[#FC6E20] hover:bg-[#E45B10] text-white shadow-[#FC6E20]/20"
            >
              <Save className="w-4 h-4" />
              <span>Salvar Considerações</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
