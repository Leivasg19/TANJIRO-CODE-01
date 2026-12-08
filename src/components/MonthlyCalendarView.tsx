import React, { useState, useEffect } from 'react';
import { 
  Calendar as CalendarIcon, 
  ChevronLeft, 
  ChevronRight, 
  Plus, 
  Clock, 
  MapPin, 
  AlertCircle, 
  Check, 
  X, 
  Edit2, 
  Trash2, 
  Sparkles, 
  GraduationCap, 
  Flag, 
  CheckCircle2, 
  Bot, 
  Sun,
  Bus,
  Briefcase,
  Dumbbell,
  RefreshCw,
} from 'lucide-react';
import { CalendarEvent, CalendarEventCategory, PriorityLevel, Task, RecurringCommitment, AppTheme } from '../types';
import { getBrazilianHolidays, getHolidayByDate, BrazilianHoliday } from '../utils/brazilianHolidays';
import { TanjiroBadge } from './TanjiroBadge';
import { ensureGoogleAccessToken } from '../services/authService.js';
import { listCalendarEvents, createCalendarEvent } from '../services/calendarService.js';

interface MonthlyCalendarViewProps {
  calendarEvents: CalendarEvent[];
  onAddCalendarEvent: (event: Omit<CalendarEvent, 'id'>) => void;
  onUpdateCalendarEvent: (event: CalendarEvent) => void;
  onDeleteCalendarEvent: (id: string) => void;
  tasks: Task[];
  onToggleTask?: (taskId: string) => void;
  commitments?: RecurringCommitment[];
  onAskAIWithPrompt: (prompt: string) => void;
  theme?: AppTheme;
}

export const MonthlyCalendarView: React.FC<MonthlyCalendarViewProps> = ({
  calendarEvents,
  onAddCalendarEvent,
  onUpdateCalendarEvent,
  onDeleteCalendarEvent,
  tasks,
  onToggleTask,
  commitments = [],
  onAskAIWithPrompt,
  theme = 'light',
}) => {
  const isDark = theme === 'dark' || theme === 'yellow' || theme === 'astral';

  // Real-time current date tracker
  const [currentRealTime, setCurrentRealTime] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => setCurrentRealTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const todayStr = currentRealTime.toISOString().split('T')[0];

  // Active view year and month (0-indexed: 0 = Jan, 10 = Nov, 11 = Dec)
  const [activeDate, setActiveDate] = useState(() => new Date());
  const activeYear = activeDate.getFullYear();
  const activeMonth = activeDate.getMonth();

  // Selected date for details drawer
  const [selectedDateStr, setSelectedDateStr] = useState<string>(todayStr);

  // Filter toggles
  const [showHolidays, setShowHolidays] = useState(true);
  const [showCommitments, setShowCommitments] = useState(true);
  const [showTasks, setShowTasks] = useState(true);

  // Modal State for Add / Edit Compromisso
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingEventId, setEditingEventId] = useState<string | null>(null);

  // Form states
  const [eventTitle, setEventTitle] = useState('');
  const [eventDate, setEventDate] = useState(todayStr);
  const [eventStartTime, setEventStartTime] = useState('');
  const [eventEndTime, setEventEndTime] = useState('');
  const [eventCategory, setEventCategory] = useState<CalendarEventCategory>('compromisso');
  const [eventPriority, setEventPriority] = useState<PriorityLevel>('media');
  const [eventLocation, setEventLocation] = useState('');
  const [eventNotes, setEventNotes] = useState('');

  // Brazilian holidays for the active year
  const holidays = getBrazilianHolidays(activeYear);
  const holidaysMap = new Map<string, BrazilianHoliday>();
  holidays.forEach((h) => holidaysMap.set(h.date, h));

  // Calendar calculations
  const firstDayOfMonth = new Date(activeYear, activeMonth, 1);
  const startingDayOfWeek = firstDayOfMonth.getDay(); // 0 = Dom, 1 = Seg, ..., 6 = Sáb
  const daysInMonth = new Date(activeYear, activeMonth + 1, 0).getDate();
  const daysInPrevMonth = new Date(activeYear, activeMonth, 0).getDate();

  // Navigation handlers
  const handlePrevMonth = () => {
    setActiveDate(new Date(activeYear, activeMonth - 1, 1));
  };

  const handleNextMonth = () => {
    setActiveDate(new Date(activeYear, activeMonth + 1, 1));
  };

  const handleGoToToday = () => {
    const now = new Date();
    setActiveDate(now);
    setSelectedDateStr(now.toISOString().split('T')[0]);
  };

  // Month Name in Portuguese
  const monthName = new Intl.DateTimeFormat('pt-BR', { month: 'long' }).format(activeDate);
  const capitalizedMonthName = monthName.charAt(0).toUpperCase() + monthName.slice(1);

  // Google Calendar integration state
  const [isSyncingGoogleCal, setIsSyncingGoogleCal] = useState(false);
  const [googleCalStatus, setGoogleCalStatus] = useState<string | null>(null);
  const [confirmGoogleCalExport, setConfirmGoogleCalExport] = useState(false);

  const handleImportGoogleCalendarMonth = async () => {
    try {
      setIsSyncingGoogleCal(true);
      setGoogleCalStatus(null);
      await ensureGoogleAccessToken();

      const monthStart = new Date(activeYear, activeMonth, 1, 0, 0, 0);
      const monthEnd = new Date(activeYear, activeMonth + 1, 0, 23, 59, 59);
      const remoteEvents = await listCalendarEvents({
        timeMin: monthStart.toISOString(),
        timeMax: monthEnd.toISOString(),
        maxResults: 60,
        singleEvents: true,
        orderBy: 'startTime',
      });

      const existingKeys = new Set(
        calendarEvents.map((e) => `${e.date}::${e.title.trim().toLowerCase()}`)
      );
      let imported = 0;

      for (const re of remoteEvents) {
        const rawStart = re.start?.dateTime || re.start?.date || '';
        const dateStr = rawStart.split('T')[0];
        if (!dateStr) continue;

        const cleanTitle = (re.summary || '(Sem título)').trim();
        const key = `${dateStr}::${cleanTitle.toLowerCase()}`;
        if (existingKeys.has(key)) continue;

        existingKeys.add(key);
        const startTimePart = re.start?.dateTime ? re.start.dateTime.slice(11, 16) : undefined;
        const endTimePart = re.end?.dateTime ? re.end.dateTime.slice(11, 16) : undefined;

        onAddCalendarEvent({
          title: cleanTitle,
          date: dateStr,
          startTime: startTimePart,
          endTime: endTimePart,
          category: 'compromisso',
          priority: 'media',
          location: re.location || undefined,
          notes: re.description || 'Importado do Google Agenda',
        });
        imported++;
      }

      setGoogleCalStatus(
        imported > 0
          ? `${imported} evento(s) importado(s) do Google Agenda para ${capitalizedMonthName}!`
          : `Google Agenda consultado (${remoteEvents.length} evento(s) encontrado(s), nenhum novo para importar).`
      );
      setTimeout(() => setGoogleCalStatus(null), 5000);
    } catch (err: any) {
      console.error('Erro ao importar Google Agenda:', err);
      setGoogleCalStatus(`Aviso: ${err?.message || 'Falha ao ler Google Agenda'}`);
      setTimeout(() => setGoogleCalStatus(null), 6000);
    } finally {
      setIsSyncingGoogleCal(false);
    }
  };

  const handleExportGoogleCalendarMonth = async () => {
    try {
      setConfirmGoogleCalExport(false);
      setIsSyncingGoogleCal(true);
      setGoogleCalStatus(null);
      await ensureGoogleAccessToken();

      const monthPrefix = `${activeYear}-${String(activeMonth + 1).padStart(2, '0')}`;
      const monthEvents = calendarEvents.filter((e) => e.date.startsWith(monthPrefix));

      let createdCount = 0;
      for (const ev of monthEvents) {
        const startIso = ev.startTime
          ? `${ev.date}T${ev.startTime}:00`
          : `${ev.date}T09:00:00`;
        const endIso = ev.endTime
          ? `${ev.date}T${ev.endTime}:00`
          : ev.startTime
          ? `${ev.date}T${ev.startTime}:00`
          : `${ev.date}T10:00:00`;

        await createCalendarEvent({
          summary: ev.title,
          description: ev.notes || 'Compromisso sincronizado do Tanjiro',
          location: ev.location || '',
          startDateTime: startIso,
          endDateTime: endIso,
          isAllDay: !ev.startTime,
          category: ev.category === 'faculdade' ? 'faculdade' : 'rotina',
        });
        createdCount++;
      }

      setGoogleCalStatus(`${createdCount} compromisso(s) de ${capitalizedMonthName} enviado(s) ao Google Agenda!`);
      setTimeout(() => setGoogleCalStatus(null), 5000);
    } catch (err: any) {
      console.error('Erro ao enviar para Google Agenda:', err);
      setGoogleCalStatus(`Aviso: ${err?.message || 'Falha ao enviar para Google Agenda'}`);
      setTimeout(() => setGoogleCalStatus(null), 6000);
    } finally {
      setIsSyncingGoogleCal(false);
    }
  };

  // Open modal handlers
  const handleOpenAddModal = (dateToUse?: string) => {
    setEditingEventId(null);
    setEventTitle('');
    setEventDate(dateToUse || selectedDateStr || todayStr);
    setEventStartTime('14:00');
    setEventEndTime('');
    setEventCategory('compromisso');
    setEventPriority('media');
    setEventLocation('');
    setEventNotes('');
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (event: CalendarEvent) => {
    setEditingEventId(event.id);
    setEventTitle(event.title);
    setEventDate(event.date);
    setEventStartTime(event.startTime || '');
    setEventEndTime(event.endTime || '');
    setEventCategory(event.category);
    setEventPriority(event.priority || 'media');
    setEventLocation(event.location || '');
    setEventNotes(event.notes || '');
    setIsModalOpen(true);
  };

  const handleSubmitModal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!eventTitle.trim()) return;

    if (editingEventId) {
      const existing = calendarEvents.find((evt) => evt.id === editingEventId);
      if (existing) {
        onUpdateCalendarEvent({
          ...existing,
          title: eventTitle.trim(),
          date: eventDate,
          startTime: eventStartTime || undefined,
          endTime: eventEndTime || undefined,
          category: eventCategory,
          priority: eventPriority,
          location: eventLocation.trim() || undefined,
          notes: eventNotes.trim() || undefined,
        });
      }
    } else {
      onAddCalendarEvent({
        title: eventTitle.trim(),
        date: eventDate,
        startTime: eventStartTime || undefined,
        endTime: eventEndTime || undefined,
        category: eventCategory,
        priority: eventPriority,
        location: eventLocation.trim() || undefined,
        notes: eventNotes.trim() || undefined,
      });
    }

    setIsModalOpen(false);
    setEditingEventId(null);
  };

  const handleDeleteWithConfirm = (id: string, _title: string) => {
    onDeleteCalendarEvent(id);
  };

  // Data for the currently selected day
  const selectedHoliday = holidaysMap.get(selectedDateStr);
  const selectedEvents = calendarEvents.filter((e) => e.date === selectedDateStr);
  const selectedTasks = tasks.filter((t) => t.date === selectedDateStr);

  const selectedDateObj = new Date(`${selectedDateStr}T12:00:00`);
  const selectedDayOfWeek = isNaN(selectedDateObj.getTime()) ? 0 : selectedDateObj.getDay();
  const selectedRecurringCommitments = commitments.filter((c) => c.daysOfWeek.includes(selectedDayOfWeek));

  const formattedSelectedDate = new Intl.DateTimeFormat('pt-BR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(selectedDateObj);

  // Weekday headers
  const WEEKDAYS = [
    { id: 0, label: 'Domingo', short: 'DOM' },
    { id: 1, label: 'Segunda', short: 'SEG' },
    { id: 2, label: 'Terça', short: 'TER' },
    { id: 3, label: 'Quarta', short: 'QUA' },
    { id: 4, label: 'Quinta', short: 'QUI' },
    { id: 5, label: 'Sexta', short: 'SEX' },
    { id: 6, label: 'Sábado', short: 'SÁB' },
  ];

  // Build grid days
  interface DayCell {
    dayNumber: number;
    dateStr: string;
    isCurrentMonth: boolean;
    isToday: boolean;
    isSelected: boolean;
    holiday?: BrazilianHoliday;
    events: CalendarEvent[];
    tasks: Task[];
  }

  const calendarDays: DayCell[] = [];

  // 1. Previous month trailing days
  for (let i = startingDayOfWeek - 1; i >= 0; i--) {
    const dayNum = daysInPrevMonth - i;
    const prevMonthDate = new Date(activeYear, activeMonth - 1, dayNum);
    const dateStr = prevMonthDate.toISOString().split('T')[0];
    calendarDays.push({
      dayNumber: dayNum,
      dateStr,
      isCurrentMonth: false,
      isToday: dateStr === todayStr,
      isSelected: dateStr === selectedDateStr,
      holiday: getHolidayByDate(dateStr),
      events: calendarEvents.filter((e) => e.date === dateStr),
      tasks: tasks.filter((t) => t.date === dateStr),
    });
  }

  // 2. Current month days
  for (let day = 1; day <= daysInMonth; day++) {
    const dateStr = `${activeYear}-${String(activeMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    calendarDays.push({
      dayNumber: day,
      dateStr,
      isCurrentMonth: true,
      isToday: dateStr === todayStr,
      isSelected: dateStr === selectedDateStr,
      holiday: holidaysMap.get(dateStr),
      events: calendarEvents.filter((e) => e.date === dateStr),
      tasks: tasks.filter((t) => t.date === dateStr),
    });
  }

  // 3. Next month leading days to complete the 35 or 42 grid cells
  const remainingCells = (7 - (calendarDays.length % 7)) % 7;
  for (let day = 1; day <= remainingCells; day++) {
    const nextMonthDate = new Date(activeYear, activeMonth + 1, day);
    const dateStr = nextMonthDate.toISOString().split('T')[0];
    calendarDays.push({
      dayNumber: day,
      dateStr,
      isCurrentMonth: false,
      isToday: dateStr === todayStr,
      isSelected: dateStr === selectedDateStr,
      holiday: getHolidayByDate(dateStr),
      events: calendarEvents.filter((e) => e.date === dateStr),
      tasks: tasks.filter((t) => t.date === dateStr),
    });
  }

  return (
    <div className="space-y-6">
      {/* 1. Header with Controls & Real-Time Indicator */}
      <div className={`border rounded-2xl p-5 transition-colors ${
        isDark ? 'bg-[#323232] border-[#4A4A4A] text-white shadow-md' : 'bg-white border-[#F0D5C0] text-[#1B1B1B] shadow-xs'
      }`}>
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl flex items-center justify-center font-bold bg-[#FC6E20] text-white shadow-md">
              <CalendarIcon className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-xl font-bold flex items-center gap-2">
                  <span>Calendário Mensal • Feriados & Compromissos</span>
                </h2>
                <span className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                  Tempo Real
                </span>
              </div>
              <p className={`text-xs mt-0.5 flex items-center gap-1.5 ${isDark ? 'text-[#E0D3C7]' : 'text-[#5A524C]'}`}>
                <Clock className="w-3.5 h-3.5 text-[#FC6E20]" />
                <span>Hoje: {currentRealTime.toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: 'long', year: 'numeric' })} • {currentRealTime.toLocaleTimeString('pt-BR')}</span>
              </p>
            </div>
          </div>

          {/* Month Navigation & Action Controls */}
          <div className="flex items-center gap-2 flex-wrap">
            <div className={`flex items-center rounded-xl border p-1 ${
              isDark ? 'bg-[#1B1B1B] border-[#4A4A4A]' : 'bg-[#FFF8F2] border-[#F0D5C0]'
            }`}>
              <button
                onClick={handlePrevMonth}
                className="p-1.5 rounded-lg hover:text-[#FC6E20] transition-colors cursor-pointer"
                title="Mês anterior"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="px-3 text-xs font-black min-w-[140px] text-center">
                {capitalizedMonthName} {activeYear}
              </span>
              <button
                onClick={handleNextMonth}
                className="p-1.5 rounded-lg hover:text-[#FC6E20] transition-colors cursor-pointer"
                title="Próximo mês"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            <button
              onClick={handleGoToToday}
              className={`px-3 py-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                isDark ? 'bg-[#1B1B1B] hover:bg-[#262626] text-[#FFE7D0] border-[#4A4A4A]' : 'bg-[#FFF8F2] hover:bg-[#FFE7D0] text-[#1B1B1B] border-[#F0D5C0]'
              }`}
            >
              Ir para Hoje
            </button>

            <button
              onClick={handleImportGoogleCalendarMonth}
              disabled={isSyncingGoogleCal}
              className={`px-3 py-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer flex items-center gap-1.5 ${
                isDark ? 'bg-[#1B1B1B] hover:bg-[#262626] text-sky-300 border-sky-500/40' : 'bg-sky-50 hover:bg-sky-100 text-sky-800 border-sky-300'
              } ${isSyncingGoogleCal ? 'opacity-70 pointer-events-none' : ''}`}
              title="Ler eventos deste mês diretamente do seu Google Agenda"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isSyncingGoogleCal ? 'animate-spin' : ''}`} />
              <span>Importar Google Agenda</span>
            </button>

            <button
              onClick={() => setConfirmGoogleCalExport(true)}
              disabled={isSyncingGoogleCal}
              className={`px-3 py-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer flex items-center gap-1.5 ${
                isDark ? 'bg-[#1B1B1B] hover:bg-[#262626] text-emerald-400 border-emerald-500/40' : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border-emerald-300'
              } ${isSyncingGoogleCal ? 'opacity-70 pointer-events-none' : ''}`}
              title="Enviar os compromissos deste mês para o seu Google Agenda"
            >
              <CalendarIcon className="w-3.5 h-3.5" />
              <span>Enviar p/ Google Agenda</span>
            </button>

            <button
              onClick={() => handleOpenAddModal(selectedDateStr)}
              className="px-4 py-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer flex items-center gap-1.5 bg-[#FC6E20] hover:bg-[#E45B10] text-white border-[#FC6E20] shadow-sm"
            >
              <Plus className="w-4 h-4" />
              <span>+ Novo Compromisso</span>
            </button>
          </div>
        </div>

        {confirmGoogleCalExport && (
          <div className="mt-3 p-3.5 rounded-xl border border-emerald-500/40 bg-emerald-500/10 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <span>
              Confirmar o envio dos compromissos de <strong>{capitalizedMonthName}</strong> para o seu <strong>Google Agenda</strong>?
            </span>
            <div className="flex items-center gap-2 shrink-0">
              <button
                onClick={() => setConfirmGoogleCalExport(false)}
                className="px-3 py-1.5 rounded-lg border border-slate-500/40 font-bold cursor-pointer"
              >
                Cancelar
              </button>
              <button
                onClick={handleExportGoogleCalendarMonth}
                className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold cursor-pointer"
              >
                Confirmar Envio
              </button>
            </div>
          </div>
        )}

        {googleCalStatus && (
          <div className={`mt-3 p-3 rounded-xl border text-xs font-semibold flex items-center justify-between gap-3 ${
            googleCalStatus.includes('Aviso') || googleCalStatus.includes('Erro')
              ? 'bg-amber-500/10 border-amber-500/40 text-amber-400'
              : 'bg-emerald-500/10 border-emerald-500/40 text-emerald-400'
          }`}>
            <span>{googleCalStatus}</span>
            <button onClick={() => setGoogleCalStatus(null)} className="underline cursor-pointer shrink-0">Fechar</button>
          </div>
        )}

        {/* Visibility Filter Badges */}
        <div className={`mt-4 pt-3 border-t flex flex-wrap items-center justify-between gap-3 text-xs ${
          isDark ? 'border-[#4A4A4A]' : 'border-[#F0D5C0]'
        }`}>
          <div className="flex items-center gap-2 flex-wrap">
            <span className={`text-[11px] font-bold uppercase ${isDark ? 'text-[#A3968A]' : 'text-[#8E8277]'}`}>
              Filtros de Exibição:
            </span>
            <button
              onClick={() => setShowHolidays(!showHolidays)}
              className={`px-2.5 py-1 rounded-lg font-semibold transition-all cursor-pointer flex items-center gap-1.5 border text-xs ${
                showHolidays
                  ? 'bg-amber-500/20 text-amber-400 border-amber-500/40'
                  : isDark ? 'bg-[#1B1B1B] text-[#A3968A] border-[#4A4A4A]' : 'bg-slate-100 text-slate-500 border-slate-300'
              }`}
            >
              <Flag className="w-3 h-3 text-amber-400" />
              <span>Feriados Nacionais</span>
            </button>

            <button
              onClick={() => setShowCommitments(!showCommitments)}
              className={`px-2.5 py-1 rounded-lg font-semibold transition-all cursor-pointer flex items-center gap-1.5 border text-xs ${
                showCommitments
                  ? 'bg-[#FC6E20]/20 text-[#FC6E20] border-[#FC6E20]/40'
                  : isDark ? 'bg-[#1B1B1B] text-[#A3968A] border-[#4A4A4A]' : 'bg-slate-100 text-slate-500 border-slate-300'
              }`}
            >
              <Clock className="w-3 h-3 text-[#FC6E20]" />
              <span>Compromissos ({calendarEvents.length})</span>
            </button>

            <button
              onClick={() => setShowTasks(!showTasks)}
              className={`px-2.5 py-1 rounded-lg font-semibold transition-all cursor-pointer flex items-center gap-1.5 border text-xs ${
                showTasks
                  ? 'bg-sky-500/20 text-sky-400 border-sky-500/40'
                  : isDark ? 'bg-[#1B1B1B] text-[#A3968A] border-[#4A4A4A]' : 'bg-slate-100 text-slate-500 border-slate-300'
              }`}
            >
              <CheckCircle2 className="w-3 h-3 text-sky-400" />
              <span>Tarefas Agendadas ({tasks.length})</span>
            </button>
          </div>

          <button
            onClick={() => onAskAIWithPrompt(
              `Tanjiro, por favor analise meu calendário mensal de ${capitalizedMonthName} de ${activeYear}: tenho compromissos importantes (como 30 Semanas nas sextas e GDC aos sábados), feriados nacionais e tarefas acadêmicas. Como devo planejar minhas próximas semanas para equilibrar descanso, compromissos da igreja e estudos?`
            )}
            className="flex items-center gap-1.5 text-xs font-bold text-[#FC6E20] hover:underline cursor-pointer"
          >
            <Bot className="w-3.5 h-3.5" />
            <span>Pedir Análise Mensal ao Tanjiro</span>
          </button>
        </div>
      </div>

      {/* 2. Main Layout: Monthly Grid (Left/Top) + Day Details Drawer (Right/Bottom) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Month Grid (2 cols on large screen) */}
        <div className="lg:col-span-2">
          <div className={`border rounded-2xl overflow-hidden shadow-md transition-colors ${
            isDark ? 'bg-[#323232] border-[#4A4A4A]' : 'bg-white border-[#F0D5C0]'
          }`}>
            {/* Weekday Header */}
            <div className={`grid grid-cols-7 border-b text-center font-bold text-xs py-3 ${
              isDark ? 'bg-[#1B1B1B] border-[#4A4A4A] text-[#FFE7D0]' : 'bg-[#FFF8F2] border-[#F0D5C0] text-[#1B1B1B]'
            }`}>
              {WEEKDAYS.map((w) => (
                <div key={w.id} className="py-0.5">
                  <span className="hidden sm:inline">{w.label}</span>
                  <span className="sm:hidden">{w.short}</span>
                </div>
              ))}
            </div>

            {/* Calendar Days Grid */}
            <div className="grid grid-cols-7 auto-rows-fr divide-x divide-y divide-[#4A4A4A]/30">
              {calendarDays.map((cell, idx) => {
                const hasHoliday = showHolidays && cell.holiday;
                const visibleEvents = showCommitments ? cell.events : [];
                const visibleTasks = showTasks ? cell.tasks : [];
                const totalItemsCount = visibleEvents.length + visibleTasks.length + (hasHoliday ? 1 : 0);

                return (
                  <div
                    key={`${cell.dateStr}-${idx}`}
                    onClick={() => setSelectedDateStr(cell.dateStr)}
                    className={`min-h-[92px] sm:min-h-[105px] p-1.5 sm:p-2 flex flex-col justify-between transition-all cursor-pointer relative group ${
                      !cell.isCurrentMonth
                        ? isDark ? 'bg-[#1B1B1B]/40 text-[#A3968A]/40' : 'bg-slate-50 text-slate-400'
                        : isDark ? 'hover:bg-[#1B1B1B]' : 'hover:bg-[#FFF8F2]'
                    } ${
                      cell.isSelected
                        ? isDark
                          ? 'ring-2 ring-[#FC6E20] bg-[#1B1B1B] z-10'
                          : 'ring-2 ring-[#FC6E20] bg-[#FFF8F2] z-10'
                        : ''
                    }`}
                  >
                    {/* Day Number & Status Indicators */}
                    <div className="flex items-center justify-between gap-1">
                      <span
                        className={`text-xs font-black rounded-lg w-6 h-6 flex items-center justify-center font-mono ${
                          cell.isToday
                            ? 'bg-[#FC6E20] text-white shadow-sm'
                            : cell.isSelected
                              ? 'bg-[#FFE7D0] text-[#1B1B1B]'
                              : isDark ? 'text-white' : 'text-[#1B1B1B]'
                        }`}
                      >
                        {cell.dayNumber}
                      </span>

                      {/* Flag indicator if holiday */}
                      {hasHoliday && (
                        <span 
                          className="text-[10px] font-bold px-1.5 py-0.2 rounded bg-amber-500/20 text-amber-400 border border-amber-500/30 shrink-0" 
                          title={`Feriado: ${cell.holiday?.name}`}
                        >
                          🇧🇷
                        </span>
                      )}
                    </div>

                    {/* Chips for Day items */}
                    <div className="space-y-1 my-1 overflow-hidden">
                      {/* Holiday Chip */}
                      {hasHoliday && (
                        <div 
                          className="text-[10px] font-bold truncate px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-500/30 leading-tight"
                          title={cell.holiday?.name}
                        >
                          🎉 {cell.holiday?.name}
                        </div>
                      )}

                      {/* First 2 Events */}
                      {visibleEvents.slice(0, hasHoliday ? 1 : 2).map((evt) => (
                        <div
                          key={evt.id}
                          className="text-[10px] font-semibold truncate px-1.5 py-0.5 rounded bg-[#FC6E20]/20 text-[#FC6E20] border border-[#FC6E20]/30 leading-tight"
                          title={`${evt.startTime ? evt.startTime + ' - ' : ''}${evt.title}`}
                        >
                          {evt.startTime && <span className="font-mono font-bold mr-1">{evt.startTime}</span>}
                          <span>{evt.title}</span>
                        </div>
                      ))}

                      {/* First Task if space permits */}
                      {!hasHoliday && visibleEvents.length === 0 && visibleTasks.slice(0, 1).map((tsk) => (
                        <div
                          key={tsk.id}
                          className={`text-[10px] truncate px-1.5 py-0.5 rounded border leading-tight ${
                            tsk.completed
                              ? 'line-through opacity-60 bg-slate-500/10 text-slate-400 border-slate-500/20'
                              : 'bg-sky-500/15 text-sky-400 border-sky-500/30 font-medium'
                          }`}
                          title={tsk.title}
                        >
                          ✓ {tsk.title}
                        </div>
                      ))}

                      {/* More items indicator */}
                      {totalItemsCount > 2 && (
                        <span className={`text-[9px] font-bold block ${isDark ? 'text-[#A3968A]' : 'text-[#8E8277]'}`}>
                          +{totalItemsCount - 2} mais
                        </span>
                      )}
                    </div>

                    {/* Quick Add Button on Hover */}
                    <div className="opacity-0 group-hover:opacity-100 transition-opacity flex justify-end">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleOpenAddModal(cell.dateStr);
                        }}
                        className="p-0.5 rounded text-[#FC6E20] hover:bg-[#FC6E20] hover:text-white"
                        title="Adicionar compromisso neste dia"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* 3. Detailed Selected Day Agenda Drawer (1 col) */}
        <div className="space-y-4">
          <div className={`border rounded-2xl p-5 transition-colors ${
            isDark ? 'bg-[#323232] border-[#4A4A4A] text-white shadow-md' : 'bg-white border-[#F0D5C0] text-[#1B1B1B] shadow-xs'
          }`}>
            <div className="flex items-center justify-between pb-3 border-b border-[#4A4A4A]">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#FC6E20] block">
                  Agenda do Dia Selecionado
                </span>
                <h3 className="text-base font-bold capitalize mt-0.5">
                  {formattedSelectedDate}
                </h3>
              </div>

              <button
                onClick={() => handleOpenAddModal(selectedDateStr)}
                className="p-2 rounded-xl bg-[#FC6E20] hover:bg-[#E45B10] text-white shadow-sm cursor-pointer"
                title="Adicionar compromisso nesta data"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>

            {/* Holiday Notice if today is Holiday */}
            {selectedHoliday && (
              <div className="mt-4 p-3 rounded-xl bg-amber-500/15 border border-amber-500/30 text-xs">
                <div className="flex items-center gap-2">
                  <span className="text-base">🇧🇷</span>
                  <div>
                    <span className="font-bold text-amber-300 block">
                      {selectedHoliday.name}
                    </span>
                    <span className="text-[11px] text-amber-400 font-semibold uppercase">
                      {selectedHoliday.type === 'nacional' ? 'Feriado Nacional Oficial' : 'Ponto Facultativo'}
                    </span>
                  </div>
                </div>
                {selectedHoliday.description && (
                  <p className="mt-1 text-[11px] opacity-80">
                    {selectedHoliday.description}
                  </p>
                )}
              </div>
            )}

            {/* Section 1: Compromissos do Dia */}
            <div className="mt-4 space-y-2">
              <div className="flex items-center justify-between">
                <span className={`text-xs font-bold uppercase flex items-center gap-1.5 text-[#FC6E20]`}>
                  <Clock className="w-3.5 h-3.5" />
                  <span>Compromissos ({selectedEvents.length})</span>
                </span>
                <button
                  onClick={() => handleOpenAddModal(selectedDateStr)}
                  className="text-[11px] font-bold text-[#FC6E20] hover:underline cursor-pointer"
                >
                  + Adicionar
                </button>
              </div>

              {selectedEvents.length === 0 ? (
                <div className={`p-3 rounded-xl border border-dashed text-center text-xs ${
                  isDark ? 'border-[#4A4A4A] text-[#A3968A]' : 'border-[#F0D5C0] text-[#8E8277]'
                }`}>
                  Nenhum compromisso específico cadastrado para esta data.
                </div>
              ) : (
                selectedEvents.map((evt) => (
                  <div
                    key={evt.id}
                    className={`p-3 rounded-xl border text-xs flex flex-col justify-between gap-2 group ${
                      isDark ? 'bg-[#1B1B1B] border-[#4A4A4A]' : 'bg-[#FFF8F2] border-[#F0D5C0]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="font-bold text-white dark:text-white">
                            {evt.title}
                          </span>
                          <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-[#FC6E20]/20 text-[#FC6E20]">
                            {evt.category}
                          </span>
                          {evt.priority === 'alta' && (
                            <span className="text-[10px] font-bold px-1 rounded bg-rose-500/20 text-rose-400">
                              Urgente
                            </span>
                          )}
                        </div>

                        {evt.startTime && (
                          <div className="flex items-center gap-2 text-[11px] text-[#A3968A] mt-1 font-mono">
                            <Clock className="w-3 h-3 text-[#FC6E20]" />
                            <span>
                              {evt.startTime} {evt.endTime ? `- ${evt.endTime}` : ''}
                            </span>
                            {evt.location && (
                              <>
                                <span>•</span>
                                <span className="flex items-center gap-1">
                                  <MapPin className="w-3 h-3" />
                                  {evt.location}
                                </span>
                              </>
                            )}
                          </div>
                        )}

                        {evt.notes && (
                          <p className={`text-[11px] mt-1.5 ${isDark ? 'text-[#E0D3C7]' : 'text-[#5A524C]'}`}>
                            {evt.notes}
                          </p>
                        )}
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          onClick={() => handleOpenEditModal(evt)}
                          className="p-1 rounded text-[#A3968A] hover:text-[#FC6E20]"
                          title="Editar compromisso"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleDeleteWithConfirm(evt.id, evt.title)}
                          className="p-1 rounded text-[#A3968A] hover:text-rose-400"
                          title="Excluir compromisso"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Section 2: Tarefas do Dia */}
            <div className="mt-5 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase flex items-center gap-1.5 text-sky-400">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Tarefas do Dia ({selectedTasks.length})</span>
                </span>
              </div>

              {selectedTasks.length === 0 ? (
                <p className={`text-xs ${isDark ? 'text-[#A3968A]' : 'text-[#8E8277]'}`}>
                  Nenhuma tarefa da rotina cadastrada para esta data.
                </p>
              ) : (
                <div className="space-y-1.5 max-h-48 overflow-y-auto">
                  {selectedTasks.map((task) => (
                    <div
                      key={task.id}
                      className={`p-2 rounded-lg border text-xs flex items-center justify-between gap-2 ${
                        task.completed
                          ? isDark ? 'bg-[#1B1B1B]/40 opacity-70 border-[#4A4A4A]' : 'bg-slate-50 opacity-70 border-slate-200'
                          : isDark ? 'bg-[#1B1B1B] border-[#4A4A4A]' : 'bg-white border-[#F0D5C0]'
                      }`}
                    >
                      <div 
                        onClick={() => onToggleTask?.(task.id)}
                        className="flex items-center gap-2 cursor-pointer flex-1 min-w-0"
                      >
                        <div className={`w-3.5 h-3.5 rounded shrink-0 flex items-center justify-center border ${
                          task.completed ? 'bg-[#FC6E20] text-white border-[#FC6E20]' : 'border-[#4A4A4A]'
                        }`}>
                          {task.completed && <Check className="w-2.5 h-2.5" />}
                        </div>
                        <span className={`truncate ${task.completed ? 'line-through text-slate-400' : ''}`}>
                          {task.title}
                        </span>
                      </div>
                      {task.time && (
                        <span className="text-[10px] font-mono opacity-70">{task.time}</span>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Section 3: Grade Recorrente Fixa (Aulas, Estágio, Academia daquele dia da semana) */}
            <div className="mt-5 pt-4 border-t border-[#4A4A4A]/50">
              <span className={`text-[10px] font-bold uppercase tracking-wider block mb-2 ${
                isDark ? 'text-[#A3968A]' : 'text-[#8E8277]'
              }`}>
                Grade Fixa da Semana ({selectedRecurringCommitments.length}):
              </span>
              <div className="flex flex-wrap gap-1.5">
                {selectedRecurringCommitments.map((rc) => (
                  <span
                    key={rc.id}
                    className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] border font-semibold ${
                      isDark ? 'bg-[#1B1B1B] border-[#4A4A4A] text-[#FFE7D0]' : 'bg-[#FFF8F2] border-[#F0D5C0] text-[#1B1B1B]'
                    }`}
                  >
                    {rc.category === 'estagio' && <Briefcase className="w-2.5 h-2.5 text-[#FC6E20]" />}
                    {rc.category === 'faculdade' && <GraduationCap className="w-2.5 h-2.5 text-sky-400" />}
                    {rc.category === 'academia' && <Dumbbell className="w-2.5 h-2.5 text-amber-400" />}
                    {rc.category === 'transporte' && <Bus className="w-2.5 h-2.5 text-orange-400" />}
                    <span>{rc.title}</span>
                    <span className="font-mono text-[10px] opacity-75">({rc.startTime})</span>
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 4. Modal: Add or Edit Calendar Event */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs animate-in fade-in duration-150">
          <div className={`w-full max-w-md rounded-2xl border p-6 shadow-2xl ${
            isDark ? 'bg-[#323232] border-[#4A4A4A] text-white' : 'bg-white border-[#F0D5C0] text-[#1B1B1B]'
          }`}>
            <div className="flex items-center justify-between mb-4 border-b pb-3 border-[#4A4A4A]">
              <h3 className="text-base font-bold flex items-center gap-2">
                <CalendarIcon className="w-5 h-5 text-[#FC6E20]" />
                <span>{editingEventId ? 'Editar Compromisso' : 'Novo Compromisso no Calendário'}</span>
              </h3>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-1 rounded-lg hover:bg-slate-500/20 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmitModal} className="space-y-4">
              <div>
                <label className={`block text-xs font-bold mb-1 ${isDark ? 'text-[#E0D3C7]' : 'text-[#5A524C]'}`}>
                  Título do Compromisso ou Tarefa Importante *
                </label>
                <input
                  type="text"
                  value={eventTitle}
                  onChange={(e) => setEventTitle(e.target.value)}
                  placeholder="Ex: 30 Semanas, GDC Igreja, Prova de Sistemas Distribuídos..."
                  className={`w-full text-xs font-semibold rounded-xl px-3.5 py-2.5 border focus:outline-none ${
                    isDark ? 'bg-[#1B1B1B] border-[#4A4A4A] text-white focus:border-[#FC6E20]' : 'bg-[#FFF8F2] border-[#F0D5C0] text-[#1B1B1B] focus:border-[#FC6E20]'
                  }`}
                  required
                  autoFocus
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className={`block text-xs font-bold mb-1 ${isDark ? 'text-[#E0D3C7]' : 'text-[#5A524C]'}`}>
                    Data *
                  </label>
                  <input
                    type="date"
                    value={eventDate}
                    onChange={(e) => setEventDate(e.target.value)}
                    className={`w-full text-xs font-semibold rounded-xl px-3 py-2 border focus:outline-none ${
                      isDark ? 'bg-[#1B1B1B] border-[#4A4A4A] text-white' : 'bg-white border-[#F0D5C0] text-[#1B1B1B]'
                    }`}
                    required
                  />
                </div>

                <div>
                  <label className={`block text-xs font-bold mb-1 ${isDark ? 'text-[#E0D3C7]' : 'text-[#5A524C]'}`}>
                    Categoria
                  </label>
                  <select
                    value={eventCategory}
                    onChange={(e) => setEventCategory(e.target.value as CalendarEventCategory)}
                    className={`w-full text-xs font-semibold rounded-xl px-3 py-2 border focus:outline-none ${
                      isDark ? 'bg-[#1B1B1B] border-[#4A4A4A] text-white' : 'bg-white border-[#F0D5C0] text-[#1B1B1B]'
                    }`}
                  >
                    <option value="compromisso">Compromisso Pessoal</option>
                    <option value="tarefa_importante">Tarefa Importante</option>
                    <option value="prova">Prova / Avaliação</option>
                    <option value="faculdade">Faculdade / Trabalho</option>
                    <option value="igreja">Igreja / GDC / 30 Semanas</option>
                    <option value="pessoal">Pessoal / Saúde</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className={`block text-xs font-bold mb-1 ${isDark ? 'text-[#E0D3C7]' : 'text-[#5A524C]'}`}>
                    Horário Início
                  </label>
                  <input
                    type="text"
                    value={eventStartTime}
                    onChange={(e) => setEventStartTime(e.target.value)}
                    placeholder="Ex: 20:00"
                    className={`w-full text-xs font-semibold rounded-xl px-3 py-2 border font-mono focus:outline-none ${
                      isDark ? 'bg-[#1B1B1B] border-[#4A4A4A] text-white' : 'bg-white border-[#F0D5C0] text-[#1B1B1B]'
                    }`}
                  />
                </div>

                <div>
                  <label className={`block text-xs font-bold mb-1 ${isDark ? 'text-[#E0D3C7]' : 'text-[#5A524C]'}`}>
                    Horário Fim
                  </label>
                  <input
                    type="text"
                    value={eventEndTime}
                    onChange={(e) => setEventEndTime(e.target.value)}
                    placeholder="Ex: 22:00"
                    className={`w-full text-xs font-semibold rounded-xl px-3 py-2 border font-mono focus:outline-none ${
                      isDark ? 'bg-[#1B1B1B] border-[#4A4A4A] text-white' : 'bg-white border-[#F0D5C0] text-[#1B1B1B]'
                    }`}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className={`block text-xs font-bold mb-1 ${isDark ? 'text-[#E0D3C7]' : 'text-[#5A524C]'}`}>
                    Prioridade
                  </label>
                  <select
                    value={eventPriority}
                    onChange={(e) => setEventPriority(e.target.value as PriorityLevel)}
                    className={`w-full text-xs font-semibold rounded-xl px-3 py-2 border focus:outline-none ${
                      isDark ? 'bg-[#1B1B1B] border-[#4A4A4A] text-white' : 'bg-white border-[#F0D5C0] text-[#1B1B1B]'
                    }`}
                  >
                    <option value="alta">Alta (Essencial)</option>
                    <option value="media">Média</option>
                    <option value="baixa">Baixa</option>
                  </select>
                </div>

                <div>
                  <label className={`block text-xs font-bold mb-1 ${isDark ? 'text-[#E0D3C7]' : 'text-[#5A524C]'}`}>
                    Local (Opcional)
                  </label>
                  <input
                    type="text"
                    value={eventLocation}
                    onChange={(e) => setEventLocation(e.target.value)}
                    placeholder="Ex: Igreja, Campus, Online..."
                    className={`w-full text-xs font-semibold rounded-xl px-3 py-2 border focus:outline-none ${
                      isDark ? 'bg-[#1B1B1B] border-[#4A4A4A] text-white' : 'bg-white border-[#F0D5C0] text-[#1B1B1B]'
                    }`}
                  />
                </div>
              </div>

              <div>
                <label className={`block text-xs font-bold mb-1 ${isDark ? 'text-[#E0D3C7]' : 'text-[#5A524C]'}`}>
                  Observações / Detalhes
                </label>
                <textarea
                  rows={2}
                  value={eventNotes}
                  onChange={(e) => setEventNotes(e.target.value)}
                  placeholder="Anotações para lembrar..."
                  className={`w-full text-xs rounded-xl p-3 border focus:outline-none ${
                    isDark ? 'bg-[#1B1B1B] border-[#4A4A4A] text-white' : 'bg-[#FFF8F2] border-[#F0D5C0] text-[#1B1B1B]'
                  }`}
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#4A4A4A]">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className={`px-4 py-2 rounded-xl text-xs font-bold border cursor-pointer ${
                    isDark ? 'bg-[#1B1B1B] border-[#4A4A4A] text-[#E0D3C7]' : 'bg-white border-[#F0D5C0] text-[#5A524C]'
                  }`}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl text-xs font-bold bg-[#FC6E20] hover:bg-[#E45B10] text-white shadow-md cursor-pointer"
                >
                  {editingEventId ? 'Salvar Alterações' : 'Salvar Compromisso'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
