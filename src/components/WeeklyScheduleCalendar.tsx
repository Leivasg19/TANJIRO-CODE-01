import React, { useState, useEffect } from 'react';
import { 
  Calendar as CalendarIcon, 
  Clock, 
  Briefcase, 
  Dumbbell, 
  GraduationCap, 
  Plus, 
  Trash2, 
  Edit3, 
  Bot, 
  X,
  BookOpen,
  Bus,
  Check,
  Sparkles,
  ArrowRight,
  Flame,
  RefreshCw
} from 'lucide-react';
import { RecurringCommitment, CommitmentCategory, Subject, AppTheme } from '../types';
import { TanjiroBadge } from './TanjiroBadge';
import { syncStudyBlocks } from '../services/calendarService.js';
import { ensureGoogleAccessToken } from '../services/authService.js';

interface WeeklyScheduleCalendarProps {
  commitments: RecurringCommitment[];
  onAddCommitment: (comm: Omit<RecurringCommitment, 'id'>) => void;
  onUpdateCommitment: (comm: RecurringCommitment) => void;
  onDeleteCommitment: (id: string) => void;
  subjects: Subject[];
  onAskAIWithPrompt: (prompt: string) => void;
  theme?: AppTheme;
}

export const WeeklyScheduleCalendar: React.FC<WeeklyScheduleCalendarProps> = ({
  commitments,
  onAddCommitment,
  onUpdateCommitment,
  onDeleteCommitment,
  subjects,
  onAskAIWithPrompt,
  theme = 'light',
}) => {
  const isDark = theme === 'dark' || theme === 'yellow' || theme === 'astral';
  
  // View mode: 'semana' (all 7 columns), 'hoje' (current day), or a specific day id (0-6)
  const [selectedDayTab, setSelectedDayTab] = useState<'semana' | 'hoje' | number>('semana');
  
  // Modal state for full edit or new block
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCommitment, setEditingCommitment] = useState<RecurringCommitment | null>(null);
  const [editingSourceDayId, setEditingSourceDayId] = useState<number | null>(null);

  // Form states
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<CommitmentCategory>('transporte');
  const [targetDay, setTargetDay] = useState<number>(1);
  const [startTime, setStartTime] = useState('18:15');
  const [endTime, setEndTime] = useState('18:55');
  const [location, setLocation] = useState('');
  const [notes, setNotes] = useState('');

  // Inline quick-edit state for real-time edits right on the card
  const [quickEditingId, setQuickEditingId] = useState<string | null>(null);
  const [quickStart, setQuickStart] = useState<string>('');
  const [quickEnd, setQuickEnd] = useState<string>('');
  const [quickTitle, setQuickTitle] = useState<string>('');

  // Inline quick-add state per day column
  const [quickAddDayId, setQuickAddDayId] = useState<number | null>(null);
  const [quickAddTitle, setQuickAddTitle] = useState<string>('');
  const [quickAddStart, setQuickAddStart] = useState<string>('18:15');
  const [quickAddEnd, setQuickAddEnd] = useState<string>('19:00');
  const [quickAddCategory, setQuickAddCategory] = useState<CommitmentCategory>('transporte');

  // Real-time current time tracker
  const [currentTime, setCurrentTime] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 30000);
    return () => clearInterval(timer);
  }, []);

  // Google Calendar sync state
  const [isSyncingCalendar, setIsSyncingCalendar] = useState(false);
  const [syncCalendarStatus, setSyncCalendarStatus] = useState<string | null>(null);
  const [confirmCalendarSync, setConfirmCalendarSync] = useState(false);

  const handleSyncGoogleCalendar = async () => {
    try {
      setConfirmCalendarSync(false);
      setIsSyncingCalendar(true);
      setSyncCalendarStatus(null);

      await ensureGoogleAccessToken();

      // Converte os blocos da grade para eventos dos próximos 7 dias
      const studyBlocksToSync: Array<{
        title: string;
        subjectName?: string;
        startDateTime: string;
        endDateTime: string;
        notes?: string;
        category?: 'faculdade' | 'especializacao' | 'rotina' | 'devocional';
      }> = [];

      const today = new Date();
      // Mapeia para cada dia da semana atual
      for (let offset = 0; offset < 7; offset++) {
        const targetDate = new Date();
        targetDate.setDate(today.getDate() + offset);
        const dayOfWeek = targetDate.getDay(); // 0-6
        const dateStr = targetDate.toISOString().split('T')[0];

        const dayCommitments = commitments.filter((c) => c.daysOfWeek.includes(dayOfWeek));
        for (const comm of dayCommitments) {
          const startIso = `${dateStr}T${comm.startTime}:00`;
          const endIso = `${dateStr}T${comm.endTime}:00`;
          studyBlocksToSync.push({
            title: comm.title,
            startDateTime: startIso,
            endDateTime: endIso,
            notes: comm.notes || `Compromisso da rotina Tanjiro (${comm.category})`,
            category: comm.category === 'faculdade' ? 'faculdade' : comm.category === 'estudos' ? 'especializacao' : 'rotina',
          });
        }
      }

      const res = await syncStudyBlocks(studyBlocksToSync);
      if (res.created.length === 0 && res.errors.length > 0) {
        setSyncCalendarStatus(`Aviso: ${res.errors[0].error}`);
      } else {
        setSyncCalendarStatus(`Grade sincronizada com sucesso! ${res.created.length} blocos criados no Google Calendar.`);
      }
      setTimeout(() => setSyncCalendarStatus(null), 5000);
    } catch (err: any) {
      console.error('Erro ao sincronizar com Google Calendar:', err);
      setSyncCalendarStatus(`Aviso: ${err?.message || 'Falha ao sincronizar'}`);
      setTimeout(() => setSyncCalendarStatus(null), 6000);
    } finally {
      setIsSyncingCalendar(false);
    }
  };

  const currentDayOfWeek = currentTime.getDay(); // 0 = Domingo, 1 = Segunda, ..., 6 = Sábado
  const currentHour = currentTime.getHours();
  const currentMinute = currentTime.getMinutes();
  const currentTimeMinutes = currentHour * 60 + currentMinute;

  const DAYS = [
    { id: 1, name: 'Segunda-feira', short: 'SEG', borderAccent: 'border-t-[#FC6E20]' },
    { id: 2, name: 'Terça-feira', short: 'TER', borderAccent: 'border-t-[#FC6E20]' },
    { id: 3, name: 'Quarta-feira', short: 'QUA', borderAccent: 'border-t-[#FC6E20]' },
    { id: 4, name: 'Quinta-feira', short: 'QUI', borderAccent: 'border-t-[#FC6E20]' },
    { id: 5, name: 'Sexta-feira', short: 'SEX', borderAccent: 'border-t-emerald-500' },
    { id: 6, name: 'Sábado', short: 'SÁB', borderAccent: 'border-t-amber-500' },
    { id: 0, name: 'Domingo', short: 'DOM', borderAccent: 'border-t-purple-500' },
  ];

  const parseTimeToMinutes = (t: string) => {
    if (!t) return 0;
    const [h, m] = t.split(':').map(Number);
    return (h || 0) * 60 + (m || 0);
  };

  // Open modal to add a new block specifically for a target day
  const handleOpenAdd = (targetDayId?: number) => {
    const day = targetDayId !== undefined 
      ? targetDayId 
      : (selectedDayTab === 'hoje' ? currentDayOfWeek : (typeof selectedDayTab === 'number' ? selectedDayTab : 1));
    
    setEditingCommitment(null);
    setEditingSourceDayId(day);
    setTargetDay(day);
    setTitle('');
    setCategory('transporte');
    setStartTime('18:15');
    setEndTime('18:55');
    setLocation('');
    setNotes('');
    setIsModalOpen(true);
  };

  // Open modal to edit an existing block FOR THIS SPECIFIC DAY ONLY
  const handleOpenEdit = (comm: RecurringCommitment, sourceDayId: number) => {
    setEditingCommitment(comm);
    setEditingSourceDayId(sourceDayId);
    setTargetDay(sourceDayId);
    setTitle(comm.title);
    setCategory(comm.category);
    setStartTime(comm.startTime);
    setEndTime(comm.endTime);
    setLocation(comm.location || '');
    setNotes(comm.notes || '');
    setIsModalOpen(true);
  };

  // Start real-time inline edit directly on the card
  const handleStartQuickEdit = (comm: RecurringCommitment, e: React.MouseEvent) => {
    e.stopPropagation();
    setQuickEditingId(comm.id);
    setQuickTitle(comm.title);
    setQuickStart(comm.startTime);
    setQuickEnd(comm.endTime);
  };

  // Save real-time inline edit
  const handleSaveQuickEdit = (comm: RecurringCommitment, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!quickTitle.trim()) return;

    onUpdateCommitment({
      ...comm,
      title: quickTitle.trim(),
      startTime: quickStart,
      endTime: quickEnd,
    });
    setQuickEditingId(null);
  };

  // Cancel inline edit
  const handleCancelQuickEdit = (e: React.MouseEvent) => {
    e.stopPropagation();
    setQuickEditingId(null);
  };

  // Save quick add in column
  const handleSaveQuickAdd = (dayId: number) => {
    if (!quickAddTitle.trim()) return;

    onAddCommitment({
      title: quickAddTitle.trim(),
      category: quickAddCategory,
      daysOfWeek: [dayId],
      startTime: quickAddStart,
      endTime: quickAddEnd,
      notes: 'Adicionado na grade em tempo real',
    });

    setQuickAddTitle('');
    setQuickAddDayId(null);
  };

  // Form submit from modal: ALWAYS ISOLATES THIS DAY TO PREVENT MUTATING OTHERS!
  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    if (editingCommitment && editingSourceDayId !== null) {
      // If the commitment was shared by multiple days, detach this specific day
      if (editingCommitment.daysOfWeek.length > 1) {
        // 1. Remove this specific day from original commitment
        const remainingDays = editingCommitment.daysOfWeek.filter((d) => d !== editingSourceDayId);
        onUpdateCommitment({
          ...editingCommitment,
          daysOfWeek: remainingDays,
        });

        // 2. Add an independent single-day commitment for this day
        onAddCommitment({
          title: title.trim(),
          category,
          daysOfWeek: [editingSourceDayId],
          startTime,
          endTime,
          location: location.trim() || undefined,
          notes: notes.trim() || undefined,
        });
      } else {
        // Already a single day commitment - update it directly without affecting any other day
        onUpdateCommitment({
          ...editingCommitment,
          title: title.trim(),
          category,
          daysOfWeek: [targetDay],
          startTime,
          endTime,
          location: location.trim() || undefined,
          notes: notes.trim() || undefined,
        });
      }
    } else {
      // New commitment for this specific individual day
      onAddCommitment({
        title: title.trim(),
        category,
        daysOfWeek: [targetDay],
        startTime,
        endTime,
        location: location.trim() || undefined,
        notes: notes.trim() || undefined,
      });
    }

    setIsModalOpen(false);
  };

  const getCategoryStyles = (cat: CommitmentCategory) => {
    switch (cat) {
      case 'transporte':
        return {
          bg: isDark ? 'bg-[#262626]' : 'bg-[#FFF2E5]',
          border: isDark ? 'border-[#FC6E20]/50' : 'border-[#F8CBB0]',
          badge: 'bg-[#FC6E20]/20 text-[#FC6E20] border border-[#FC6E20]/40 font-bold',
          icon: <Bus className="w-3.5 h-3.5 text-[#FC6E20]" />,
          label: 'Condução / Ônibus',
        };
      case 'faculdade':
        return {
          bg: isDark ? 'bg-[#2B2B2B]' : 'bg-[#FDF6EE]',
          border: isDark ? 'border-[#FC6E20]/40' : 'border-[#FFE7D0]',
          badge: 'bg-[#FC6E20] text-white font-extrabold',
          icon: <GraduationCap className="w-3.5 h-3.5" />,
          label: 'Faculdade',
        };
      case 'estagio':
        return {
          bg: isDark ? 'bg-[#222222]' : 'bg-[#FAFAFA]',
          border: isDark ? 'border-emerald-500/40' : 'border-emerald-200',
          badge: 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 font-bold',
          icon: <Briefcase className="w-3.5 h-3.5 text-emerald-400" />,
          label: 'Estágio',
        };
      case 'academia':
        return {
          bg: isDark ? 'bg-[#28221D]' : 'bg-[#FFF9F2]',
          border: isDark ? 'border-amber-500/40' : 'border-amber-200',
          badge: 'bg-amber-500/20 text-amber-400 border border-amber-500/40 font-bold',
          icon: <Dumbbell className="w-3.5 h-3.5 text-amber-400" />,
          label: 'Academia',
        };
      case 'estudos':
        return {
          bg: isDark ? 'bg-[#2A2A2A]' : 'bg-[#F7F7F7]',
          border: isDark ? 'border-[#4A4A4A]' : 'border-slate-300',
          badge: 'bg-[#FC6E20]/15 text-[#FC6E20] border border-[#FC6E20]/30 font-bold',
          icon: <BookOpen className="w-3.5 h-3.5 text-[#FC6E20]" />,
          label: 'Estudos',
        };
      default:
        return {
          bg: isDark ? 'bg-[#242424]' : 'bg-[#F9F9F9]',
          border: isDark ? 'border-[#4A4A4A]' : 'border-slate-200',
          badge: 'bg-slate-500/20 text-slate-300 font-bold',
          icon: <Clock className="w-3.5 h-3.5" />,
          label: 'Rotina',
        };
    }
  };

  const visibleDays =
    selectedDayTab === 'semana'
      ? DAYS
      : selectedDayTab === 'hoje'
        ? DAYS.filter((d) => d.id === currentDayOfWeek)
        : DAYS.filter((d) => d.id === selectedDayTab);

  return (
    <div className="space-y-6">
      {/* Top Banner with Tanjiro Haori & New Image 1 Palette */}
      <div className={`p-5 rounded-2xl border transition-colors ${
        isDark ? 'bg-[#323232] border-[#4A4A4A] text-white' : 'bg-white border-[#F0D5C0] text-[#1B1B1B] shadow-xs'
      }`}>
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <TanjiroBadge size="sm" showSubtitle={false} theme={theme} />
              <span className={`text-xs font-semibold px-2.5 py-0.5 rounded-full border ${
                isDark ? 'bg-[#1B1B1B] text-[#FC6E20] border-[#FC6E20]/40' : 'bg-[#FFE7D0] text-[#FC6E20] border-[#FC6E20]/40'
              }`}>
                Edição Individual por Dia Ativa
              </span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black mt-1">
              Grade Semanal & Horários Individuais
            </h2>
            <p className={`text-xs mt-1 ${isDark ? 'text-[#E0D3C7]' : 'text-[#5A524C]'}`}>
              Cada dia e condução é <strong>100% independente</strong>. Ao alterar o horário de um dia de ônibus ou aula, <strong>os outros dias permanecem intactos</strong>. Você também pode criar novos blocos em tempo real diretamente na grade.
            </p>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              onClick={() => setConfirmCalendarSync(true)}
              disabled={isSyncingCalendar}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer flex items-center gap-1.5 ${
                isDark 
                  ? 'bg-[#1B1B1B] hover:bg-[#262626] text-emerald-400 border-emerald-500/40 shadow-xs' 
                  : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border-emerald-300 shadow-xs'
              } ${isSyncingCalendar ? 'opacity-70 pointer-events-none' : ''}`}
              title="Sincronizar blocos da grade e estudos com seu Google Agenda oficial"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isSyncingCalendar ? 'animate-spin' : ''}`} />
              <span>{isSyncingCalendar ? 'Sincronizando...' : 'Sincronizar Google Agenda'}</span>
            </button>

            <button
              onClick={() => handleOpenAdd()}
              className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-[#FC6E20] hover:bg-[#E45B10] shadow-md shadow-[#FC6E20]/25 transition-all cursor-pointer flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              <span>Novo Bloco na Grade</span>
            </button>

            <button
              onClick={() => onAskAIWithPrompt(
                'Tanjiro, por favor analise minha grade semanal atual dia a dia. Identifique onde tenho janelas livres para estudos práticos de Python e me oriente sem me sobrecarregar.'
              )}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer flex items-center gap-1.5 ${
                isDark ? 'bg-[#1B1B1B] hover:bg-[#262626] text-[#FC6E20] border-[#4A4A4A]' : 'bg-[#FFE7D0] hover:bg-[#FBE5D5] text-[#1B1B1B] border-[#F0D5C0]'
              }`}
            >
              <Bot className="w-4 h-4 text-[#FC6E20]" />
              <span>Consultar Tanjiro</span>
            </button>
          </div>
        </div>

        {confirmCalendarSync && (
          <div className="mt-3 p-3.5 rounded-xl border border-emerald-500/40 bg-emerald-500/10 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <span>
              Confirmar envio dos blocos dos próximos 7 dias ({commitments.length} compromissos da grade) para o seu <strong>Google Agenda</strong>?
            </span>
            <div className="flex items-center gap-2 shrink-0">
              <button
                onClick={() => setConfirmCalendarSync(false)}
                className="px-3 py-1.5 rounded-lg border border-slate-500/40 font-bold cursor-pointer"
              >
                Cancelar
              </button>
              <button
                onClick={handleSyncGoogleCalendar}
                className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold cursor-pointer"
              >
                Confirmar Envio
              </button>
            </div>
          </div>
        )}

        {syncCalendarStatus && (
          <div className={`mt-3 p-3 rounded-xl border text-xs font-semibold flex items-center justify-between gap-3 ${
            syncCalendarStatus.includes('Erro') || syncCalendarStatus.includes('Aviso')
              ? 'bg-amber-500/10 border-amber-500/40 text-amber-500'
              : 'bg-emerald-500/10 border-emerald-500/40 text-emerald-500'
          }`}>
            <span>{syncCalendarStatus}</span>
            <button onClick={() => setSyncCalendarStatus(null)} className="cursor-pointer text-xs underline shrink-0">Fechar</button>
          </div>
        )}

        {/* View Switcher Tabs */}
        <div className="mt-4 pt-3 border-t border-black/10 dark:border-white/10 flex items-center gap-1.5 flex-wrap">
          <button
            onClick={() => setSelectedDayTab('semana')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              selectedDayTab === 'semana'
                ? 'bg-[#FC6E20] text-white shadow-xs'
                : isDark ? 'bg-[#1B1B1B] text-[#E0D3C7] hover:bg-[#262626]' : 'bg-[#FFE7D0] text-[#5A524C] hover:bg-[#FBE5D5]'
            }`}
          >
            Semana Completa (7 Dias)
          </button>

          <button
            onClick={() => setSelectedDayTab('hoje')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              selectedDayTab === 'hoje'
                ? 'bg-[#FC6E20] text-white shadow-xs'
                : isDark ? 'bg-[#1B1B1B] text-[#E0D3C7] hover:bg-[#262626]' : 'bg-[#FFE7D0] text-[#5A524C] hover:bg-[#FBE5D5]'
            }`}
          >
            Hoje ({DAYS.find((d) => d.id === currentDayOfWeek)?.short})
          </button>

          <div className="h-4 w-px bg-slate-300 dark:bg-slate-700 mx-1 hidden sm:block" />

          {DAYS.map((d) => (
            <button
              key={d.id}
              onClick={() => setSelectedDayTab(d.id)}
              className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                selectedDayTab === d.id
                  ? 'bg-[#FC6E20] text-white font-bold'
                  : isDark ? 'text-[#A3968A] hover:text-white' : 'text-[#8E8277] hover:text-[#1B1B1B]'
              }`}
            >
              {d.short}
            </button>
          ))}
        </div>
      </div>

      {/* Week Columns Grid */}
      <div className={`grid gap-4 ${
        visibleDays.length === 1 ? 'grid-cols-1 max-w-xl mx-auto' : 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4'
      }`}>
        {visibleDays.map((day) => {
          const isToday = day.id === currentDayOfWeek;
          const dayCommitments = commitments
            .filter((c) => c.daysOfWeek.includes(day.id))
            .sort((a, b) => parseTimeToMinutes(a.startTime) - parseTimeToMinutes(b.startTime));

          return (
            <div
              key={day.id}
              className={`rounded-2xl border p-4 transition-all flex flex-col justify-between border-t-4 ${day.borderAccent} ${
                isDark 
                  ? 'bg-[#323232] border-[#4A4A4A]' 
                  : 'bg-white border-[#F0D5C0] shadow-xs'
              } ${isToday ? 'ring-2 ring-[#FC6E20]' : ''}`}
            >
              <div>
                {/* Day Header */}
                <div className="flex items-center justify-between pb-2 mb-3 border-b border-black/10 dark:border-white/10">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-black">{day.name}</span>
                    {isToday && (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-[#FC6E20] text-white uppercase">
                        Hoje
                      </span>
                    )}
                  </div>

                  <button
                    onClick={() => setQuickAddDayId(quickAddDayId === day.id ? null : day.id)}
                    className="p-1 rounded-lg bg-[#FC6E20]/15 hover:bg-[#FC6E20] text-[#FC6E20] hover:text-white transition-all cursor-pointer"
                    title={`Adicionar novo campo/bloco em ${day.name}`}
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Inline Quick Add Form for this specific day */}
                {quickAddDayId === day.id && (
                  <div className={`p-3 rounded-xl border mb-3 space-y-2 animate-fade-in ${
                    isDark ? 'bg-[#1B1B1B] border-[#FC6E20]' : 'bg-[#FFF8F2] border-[#FC6E20]'
                  }`}>
                    <div className="flex items-center justify-between text-xs font-bold text-[#FC6E20]">
                      <span>+ Criar Bloco em {day.short}</span>
                      <button onClick={() => setQuickAddDayId(null)} className="cursor-pointer">
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <input
                      type="text"
                      placeholder="Nome do bloco (ex: Ônibus, Treino)"
                      value={quickAddTitle}
                      onChange={(e) => setQuickAddTitle(e.target.value)}
                      className={`w-full p-1.5 rounded-lg border text-xs focus:outline-hidden ${
                        isDark ? 'bg-[#262626] border-[#4A4A4A] text-white focus:border-[#FC6E20]' : 'bg-white border-[#F0D5C0] text-[#1B1B1B] focus:border-[#FC6E20]'
                      }`}
                    />

                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="text-[10px] block opacity-75 font-semibold">Início</label>
                        <input
                          type="time"
                          value={quickAddStart}
                          onChange={(e) => setQuickAddStart(e.target.value)}
                          className={`w-full p-1 rounded-md border text-xs font-mono ${
                            isDark ? 'bg-[#262626] border-[#4A4A4A] text-white' : 'bg-white border-[#F0D5C0]'
                          }`}
                        />
                      </div>
                      <div>
                        <label className="text-[10px] block opacity-75 font-semibold">Fim</label>
                        <input
                          type="time"
                          value={quickAddEnd}
                          onChange={(e) => setQuickAddEnd(e.target.value)}
                          className={`w-full p-1 rounded-md border text-xs font-mono ${
                            isDark ? 'bg-[#262626] border-[#4A4A4A] text-white' : 'bg-white border-[#F0D5C0]'
                          }`}
                        />
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-1">
                      <select
                        value={quickAddCategory}
                        onChange={(e) => setQuickAddCategory(e.target.value as CommitmentCategory)}
                        className={`p-1 rounded-md text-[11px] border ${
                          isDark ? 'bg-[#262626] border-[#4A4A4A] text-white' : 'bg-white border-[#F0D5C0]'
                        }`}
                      >
                        <option value="transporte">Condução</option>
                        <option value="faculdade">Faculdade</option>
                        <option value="estagio">Estágio</option>
                        <option value="academia">Academia</option>
                        <option value="estudos">Estudos</option>
                        <option value="rotina">Rotina</option>
                      </select>

                      <button
                        type="button"
                        onClick={() => handleSaveQuickAdd(day.id)}
                        className="px-2.5 py-1 rounded-lg text-xs font-bold bg-[#FC6E20] hover:bg-[#E45B10] text-white cursor-pointer"
                      >
                        Salvar
                      </button>
                    </div>
                  </div>
                )}

                {/* Day Commitments */}
                <div className="space-y-2.5">
                  {dayCommitments.length === 0 ? (
                    <div className={`p-5 text-center rounded-xl border border-dashed ${
                      isDark ? 'border-[#4A4A4A] text-[#A3968A]' : 'border-[#F0D5C0] text-[#8E8277]'
                    }`}>
                      <p className="text-xs font-bold">Nenhum bloco cadastrado</p>
                      <button
                        onClick={() => handleOpenAdd(day.id)}
                        className="mt-2 text-xs font-bold text-[#FC6E20] hover:underline cursor-pointer"
                      >
                        + Adicionar Bloco
                      </button>
                    </div>
                  ) : (
                    dayCommitments.map((comm) => {
                      const styles = getCategoryStyles(comm.category);
                      const isNow =
                        isToday &&
                        currentTimeMinutes >= parseTimeToMinutes(comm.startTime) &&
                        currentTimeMinutes <= parseTimeToMinutes(comm.endTime);
                      const isQuickEditing = quickEditingId === comm.id;

                      return (
                        <div
                          key={`${comm.id}-${day.id}`}
                          className={`p-3 rounded-xl border transition-all ${
                            isNow
                              ? 'border-[#FC6E20] bg-[#FC6E20]/10 shadow-sm ring-1 ring-[#FC6E20]'
                              : `${styles.bg} ${styles.border}`
                          }`}
                        >
                          {isQuickEditing ? (
                            /* Inline Real-time quick edit */
                            <div className="space-y-2 animate-fade-in" onClick={(e) => e.stopPropagation()}>
                              <div className="flex items-center justify-between text-[11px] font-bold text-[#FC6E20]">
                                <span>Ajustar Horário de {day.short}</span>
                                <button onClick={handleCancelQuickEdit} className="cursor-pointer">
                                  <X className="w-3.5 h-3.5" />
                                </button>
                              </div>

                              <input
                                type="text"
                                value={quickTitle}
                                onChange={(e) => setQuickTitle(e.target.value)}
                                className={`w-full p-1.5 rounded-lg border text-xs ${
                                  isDark ? 'bg-[#1B1B1B] border-[#4A4A4A] text-white' : 'bg-white border-[#F0D5C0]'
                                }`}
                              />

                              <div className="grid grid-cols-2 gap-2">
                                <input
                                  type="time"
                                  value={quickStart}
                                  onChange={(e) => setQuickStart(e.target.value)}
                                  className={`p-1 rounded-md border text-xs font-mono ${
                                    isDark ? 'bg-[#1B1B1B] border-[#4A4A4A] text-white' : 'bg-white border-[#F0D5C0]'
                                  }`}
                                />
                                <input
                                  type="time"
                                  value={quickEnd}
                                  onChange={(e) => setQuickEnd(e.target.value)}
                                  className={`p-1 rounded-md border text-xs font-mono ${
                                    isDark ? 'bg-[#1B1B1B] border-[#4A4A4A] text-white' : 'bg-white border-[#F0D5C0]'
                                  }`}
                                />
                              </div>

                              <div className="flex items-center justify-end gap-1.5 pt-1">
                                <button
                                  onClick={handleCancelQuickEdit}
                                  className="px-2 py-0.5 text-[10px] font-semibold cursor-pointer"
                                >
                                  Cancelar
                                </button>
                                <button
                                  onClick={(e) => handleSaveQuickEdit(comm, e)}
                                  className="px-3 py-1 rounded-md text-xs font-bold bg-[#FC6E20] text-white cursor-pointer"
                                >
                                  Salvar Agora
                                </button>
                              </div>
                            </div>
                          ) : (
                            /* Standard Card View with Quick Edit Button */
                            <div>
                              <div className="flex items-center justify-between gap-1 mb-1.5">
                                <span className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] uppercase ${styles.badge}`}>
                                  {styles.icon}
                                  <span>{styles.label}</span>
                                </span>

                                <div className="flex items-center gap-1">
                                  <button
                                    onClick={(e) => handleStartQuickEdit(comm, e)}
                                    className="p-1 rounded-md hover:bg-black/10 dark:hover:bg-white/10 text-[#FC6E20] transition-colors cursor-pointer"
                                    title="Ajustar horário deste dia em tempo real"
                                  >
                                    <Clock className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    onClick={() => handleOpenEdit(comm, day.id)}
                                    className="p-1 rounded-md hover:bg-black/10 dark:hover:bg-white/10 opacity-70 hover:opacity-100 transition-colors cursor-pointer"
                                    title="Editar detalhes completos"
                                  >
                                    <Edit3 className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    onClick={() => onDeleteCommitment(comm.id)}
                                    className="p-1 rounded-md hover:bg-rose-500/20 text-rose-500 transition-colors cursor-pointer"
                                    title="Excluir este bloco"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </div>

                              <p className="text-xs font-bold leading-snug">
                                {comm.title}
                              </p>

                              <div className="flex items-center gap-1 text-[11px] font-mono mt-1 font-semibold text-[#FC6E20]">
                                <Clock className="w-3 h-3" />
                                <span>{comm.startTime} - {comm.endTime}</span>
                              </div>

                              {comm.notes && (
                                <p className={`text-[10px] mt-1 line-clamp-1 italic ${
                                  isDark ? 'text-[#E0D3C7]' : 'text-[#5A524C]'
                                }`}>
                                  {comm.notes}
                                </p>
                              )}

                              {isNow && (
                                <span className="mt-1.5 inline-flex items-center gap-1 text-[9px] font-bold text-[#FC6E20] uppercase animate-pulse">
                                  <span className="w-1.5 h-1.5 rounded-full bg-[#FC6E20]"></span>
                                  Em andamento agora
                                </span>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>
              </div>

              {/* Column Footer */}
              <button
                onClick={() => handleOpenAdd(day.id)}
                className={`mt-3 w-full py-1.5 rounded-xl text-[11px] font-bold border transition-colors cursor-pointer flex items-center justify-center gap-1 ${
                  isDark 
                    ? 'bg-[#1B1B1B] hover:bg-[#262626] text-[#FC6E20] border-[#4A4A4A]' 
                    : 'bg-[#FFF8F2] hover:bg-[#FFE7D0] text-[#FC6E20] border-[#F0D5C0]'
                }`}
              >
                <Plus className="w-3 h-3" />
                <span>+ Bloco neste dia</span>
              </button>
            </div>
          );
        })}
      </div>

      {/* Modal: Adicionar ou Editar Bloco Individual */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs">
          <div className={`w-full max-w-md rounded-2xl border p-6 shadow-2xl ${
            isDark ? 'bg-[#323232] border-[#4A4A4A] text-white' : 'bg-white border-[#F0D5C0] text-[#1B1B1B]'
          }`}>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <CalendarIcon className="w-5 h-5 text-[#FC6E20]" />
                <h3 className="text-base font-bold">
                  {editingCommitment ? `Editar Bloco (${DAYS.find(d => d.id === targetDay)?.name})` : 'Novo Bloco na Grade'}
                </h3>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-1 rounded-lg hover:bg-slate-500/20 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleFormSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold mb-1 opacity-80">
                  Dia da Semana (Individual)
                </label>
                <select
                  value={targetDay}
                  onChange={(e) => setTargetDay(Number(e.target.value))}
                  className={`w-full p-2.5 rounded-xl border text-xs focus:outline-hidden ${
                    isDark ? 'bg-[#1B1B1B] border-[#4A4A4A] text-white focus:border-[#FC6E20]' : 'bg-white border-[#F0D5C0] text-[#1B1B1B] focus:border-[#FC6E20]'
                  }`}
                >
                  {DAYS.map((d) => (
                    <option key={d.id} value={d.id}>{d.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold mb-1 opacity-80">
                  Título do Bloco / Nome
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className={`w-full p-2.5 rounded-xl border text-xs focus:outline-hidden ${
                    isDark ? 'bg-[#1B1B1B] border-[#4A4A4A] text-white focus:border-[#FC6E20]' : 'bg-white border-[#F0D5C0] text-[#1B1B1B] focus:border-[#FC6E20]'
                  }`}
                  placeholder="Ex: Ônibus Ida, Aula de Redes, Treino"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold mb-1 opacity-80">
                    Horário Início
                  </label>
                  <input
                    type="time"
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                    className={`w-full p-2.5 rounded-xl border text-xs font-mono font-bold ${
                      isDark ? 'bg-[#1B1B1B] border-[#4A4A4A] text-white' : 'bg-white border-[#F0D5C0]'
                    }`}
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1 opacity-80">
                    Horário Fim
                  </label>
                  <input
                    type="time"
                    value={endTime}
                    onChange={(e) => setEndTime(e.target.value)}
                    className={`w-full p-2.5 rounded-xl border text-xs font-mono font-bold ${
                      isDark ? 'bg-[#1B1B1B] border-[#4A4A4A] text-white' : 'bg-white border-[#F0D5C0]'
                    }`}
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold mb-1 opacity-80">
                  Categoria
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as CommitmentCategory)}
                  className={`w-full p-2.5 rounded-xl border text-xs focus:outline-hidden ${
                    isDark ? 'bg-[#1B1B1B] border-[#4A4A4A] text-white focus:border-[#FC6E20]' : 'bg-white border-[#F0D5C0] text-[#1B1B1B] focus:border-[#FC6E20]'
                  }`}
                >
                  <option value="transporte">Condução / Ônibus</option>
                  <option value="faculdade">Faculdade</option>
                  <option value="estagio">Estágio</option>
                  <option value="academia">Academia</option>
                  <option value="estudos">Estudos</option>
                  <option value="rotina">Rotina</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold mb-1 opacity-80">
                  Observações
                </label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className={`w-full p-2.5 rounded-xl border text-xs focus:outline-hidden ${
                    isDark ? 'bg-[#1B1B1B] border-[#4A4A4A] text-white focus:border-[#FC6E20]' : 'bg-white border-[#F0D5C0] text-[#1B1B1B] focus:border-[#FC6E20]'
                  }`}
                  placeholder="Ex: Leitura no ônibus, saída antecipada"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-bold cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl text-xs font-bold bg-[#FC6E20] hover:bg-[#E45B10] text-white transition-colors cursor-pointer shadow-md"
                >
                  Salvar Apenas Este Dia
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
