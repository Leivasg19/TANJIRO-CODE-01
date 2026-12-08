import React, { useState } from 'react';
import { 
  CheckCircle2, 
  ArrowRight, 
  Calendar,
  Briefcase,
  GraduationCap,
  Dumbbell,
  Terminal,
  Languages,
  DollarSign,
  ShoppingCart,
  FileText,
  Bus,
  Sun,
  Edit2,
  Check,
  X,
  Plus,
  Trash2,
  Clock,
  Sparkles
} from 'lucide-react';
import { Task, Subject, FinanceGoal, IncomeIdea, RecurringCommitment, MonthlyExpense, DailyNote, WishlistItem, AppTheme } from '../types';
import { PomodoroTimer } from './PomodoroTimer';
import { TanjiroBadge } from './TanjiroBadge';

interface DashboardViewProps {
  tasks: Task[];
  subjects: Subject[];
  financeGoals: FinanceGoal[];
  incomeIdeas: IncomeIdea[];
  commitments?: RecurringCommitment[];
  monthlyIncome?: number;
  monthlyExpenses?: MonthlyExpense[];
  availableBalanceToday?: number;
  onUpdateAvailableBalanceToday?: (newBalance: number) => void;
  dailyNotes?: DailyNote[];
  wishlistItems?: WishlistItem[];
  onOpenDailyNotepad?: (date?: string) => void;
  onOpenDevicesModal?: () => void;
  onToggleTask: (taskId: string) => void;
  onAddTask?: (task: Omit<Task, 'id'>) => void;
  onUpdateTask?: (task: Task) => void;
  onDeleteTask?: (taskId: string) => void;
  onUpdateSubject?: (subject: Subject) => void;
  onOpenNewTaskModal: () => void;
  onNavigateToTab: (tab: 'dashboard' | 'schedule' | 'tasks' | 'studies' | 'finances' | 'ai') => void;
  onAskAIWithPrompt: (prompt: string) => void;
  onLogStudyTime: (subjectId: string, minutes: number) => void;
  theme?: AppTheme;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  tasks,
  subjects,
  financeGoals,
  incomeIdeas,
  commitments = [],
  monthlyIncome = 1600,
  monthlyExpenses = [],
  availableBalanceToday = 1270,
  onUpdateAvailableBalanceToday,
  dailyNotes = [],
  wishlistItems = [],
  onOpenDailyNotepad,
  onOpenDevicesModal,
  onToggleTask,
  onAddTask,
  onUpdateTask,
  onDeleteTask,
  onUpdateSubject,
  onOpenNewTaskModal,
  onNavigateToTab,
  onAskAIWithPrompt,
  onLogStudyTime,
  theme = 'light',
}) => {
  const isDark = theme === 'dark' || theme === 'yellow' || theme === 'astral';
  const todayStr = new Date().toISOString().split('T')[0];
  const todayTasks = tasks.filter((t) => t.date === todayStr);
  const completedTasks = todayTasks.filter((t) => t.completed);

  const currentDayOfWeek = new Date().getDay(); // 0 = Dom, 1 = Seg, ..., 6 = Sáb
  const todayCommitments = commitments
    .filter((c) => c.daysOfWeek.includes(currentDayOfWeek))
    .sort((a, b) => a.startTime.localeCompare(b.startTime));

  // Quick edit for available balance today
  const [isEditingBalance, setIsEditingBalance] = useState(false);
  const [tempBalanceInput, setTempBalanceInput] = useState(availableBalanceToday.toString());

  // Inline Quick Add Task in Dashboard
  const [dashboardTaskInput, setDashboardTaskInput] = useState('');

  // Inline Quick Edit Task in Dashboard
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);
  const [editingTaskTitle, setEditingTaskTitle] = useState('');

  // Editing subject modal/popup in Dashboard
  const [editingSubject, setEditingSubject] = useState<Subject | null>(null);
  const [editSubjectName, setEditSubjectName] = useState('');
  const [editSubjectMethod, setEditSubjectMethod] = useState('');

  const handleSaveBalance = () => {
    const val = parseFloat(tempBalanceInput);
    if (!isNaN(val) && onUpdateAvailableBalanceToday) {
      onUpdateAvailableBalanceToday(val);
    }
    setIsEditingBalance(false);
  };

  const handleAdjustBalanceDelta = (delta: number) => {
    if (onUpdateAvailableBalanceToday) {
      const next = Math.max(0, availableBalanceToday + delta);
      onUpdateAvailableBalanceToday(Number(next.toFixed(2)));
    }
  };

  const handleQuickAddDashboardTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!dashboardTaskInput.trim() || !onAddTask) return;

    onAddTask({
      title: dashboardTaskInput.trim(),
      category: 'rotina',
      priority: 'media',
      completed: false,
      date: todayStr,
      estimatedMinutes: 30,
    });
    setDashboardTaskInput('');
  };

  const handleStartEditTask = (task: Task) => {
    setEditingTaskId(task.id);
    setEditingTaskTitle(task.title);
  };

  const handleSaveEditTask = (task: Task) => {
    if (!editingTaskTitle.trim() || !onUpdateTask) {
      setEditingTaskId(null);
      return;
    }
    onUpdateTask({
      ...task,
      title: editingTaskTitle.trim(),
    });
    setEditingTaskId(null);
  };

  const handleStartEditSubject = (subj: Subject) => {
    setEditingSubject(subj);
    setEditSubjectName(subj.name);
    setEditSubjectMethod(subj.studyMethod || '');
  };

  const handleSaveEditSubject = () => {
    if (!editingSubject || !onUpdateSubject || !editSubjectName.trim()) {
      setEditingSubject(null);
      return;
    }
    onUpdateSubject({
      ...editingSubject,
      name: editSubjectName.trim(),
      studyMethod: editSubjectMethod.trim() || undefined,
    });
    setEditingSubject(null);
  };

  // Financial calculations
  const totalExpenses = monthlyExpenses.reduce((acc, e) => acc + e.amount, 0);
  const pendingWishlistCount = wishlistItems.filter((w) => !w.isPurchased).length;
  const todayNote = dailyNotes.find((n) => n.date === todayStr);

  // Filtered specialization subjects for Pillar 2
  const especializacaoSubjects = subjects.filter((s) => s.track === 'especializacao');

  return (
    <div className="space-y-6">
      {/* 1. Top Header with Tanjiro Badge & Today's Schedule Overview */}
      <div className={`border rounded-2xl p-5 transition-colors ${
        isDark ? 'bg-[#323232] border-[#4A4A4A] text-white shadow-md' : 'bg-white border-[#F0D5C0] text-[#1B1B1B] shadow-xs'
      }`}>
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <TanjiroBadge size="lg" showSubtitle={false} theme={theme} />
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs font-bold uppercase tracking-wider text-[#FC6E20]">
                  Painel de Controle • Leivas
                </span>
                {onOpenDevicesModal ? (
                  <button
                    type="button"
                    onClick={onOpenDevicesModal}
                    className={`text-[10px] px-2 py-0.5 rounded-md font-semibold flex items-center gap-1.5 cursor-pointer hover:opacity-90 transition-opacity border ${
                      isDark 
                        ? 'bg-[#1B1B1B] text-[#FFE7D0] border-[#4A4A4A]' 
                        : 'bg-[#FFE7D0] text-[#1B1B1B] border-[#F0D5C0]'
                    }`}
                    title="Consultar aparelhos conectados (Notebook, Celular) e status em tempo real"
                  >
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                    <span>Tempo Real • Ver Dispositivos</span>
                  </button>
                ) : (
                  <span className={`text-[10px] px-2 py-0.5 rounded-md font-semibold ${
                    isDark ? 'bg-[#1B1B1B] text-[#FFE7D0]' : 'bg-[#FFE7D0] text-[#1B1B1B]'
                  }`}>
                    Tempo Real & 100% Editável
                  </span>
                )}
              </div>
              <h2 className="text-lg sm:text-xl font-black mt-0.5">
                Rotina, Especialização & Finanças
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => onNavigateToTab('schedule')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-colors cursor-pointer flex items-center gap-1.5 ${
                isDark 
                  ? 'bg-[#1B1B1B] hover:bg-[#262626] text-[#FFE7D0] border-[#4A4A4A]' 
                  : 'bg-[#FFF8F2] hover:bg-[#FFE7D0] text-[#1B1B1B] border-[#F0D5C0]'
              }`}
            >
              <Calendar className="w-3.5 h-3.5 text-[#FC6E20]" />
              <span>Grade & Calendário</span>
            </button>

            <button
              onClick={() => onAskAIWithPrompt(
                'Tanjiro, por favor analise minha rotina de hoje e me dê uma orientação direta em 3 tópicos sobre o que priorizar nas próximas horas para equilibrar estudos, estágio e descanso.'
              )}
              className="px-3 py-1.5 rounded-xl text-xs font-bold border transition-colors cursor-pointer flex items-center gap-1.5 bg-[#FC6E20] hover:bg-[#E45B10] text-white border-[#FC6E20] shadow-sm"
            >
              <div className="w-2 h-2 rounded-full bg-white animate-pulse" />
              <span>Orientação Tanjiro</span>
            </button>
          </div>
        </div>

        {/* Today's Commitments Bar */}
        <div className={`mt-4 pt-3 border-t flex items-center gap-2 flex-wrap ${
          isDark ? 'border-[#4A4A4A]' : 'border-[#F0D5C0]'
        }`}>
          <span className={`text-xs font-bold ${isDark ? 'text-[#E0D3C7]' : 'text-[#5A524C]'}`}>
            Compromissos de Hoje:
          </span>
          {todayCommitments.length > 0 ? (
            todayCommitments.map((comm) => (
              <span
                key={comm.id}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold border ${
                  comm.title.includes('Livre')
                    ? isDark 
                      ? 'bg-[#1B1B1B] border-[#FC6E20]/40 text-[#FFE7D0]' 
                      : 'bg-[#FFE7D0] border-[#FC6E20]/30 text-[#1B1B1B]'
                    : isDark 
                      ? 'bg-[#1B1B1B] border-[#4A4A4A] text-white' 
                      : 'bg-[#FFF8F2] border-[#F0D5C0] text-[#1B1B1B]'
                }`}
              >
                {comm.category === 'estagio' && <Briefcase className="w-3 h-3 text-[#FC6E20]" />}
                {comm.category === 'faculdade' && <GraduationCap className="w-3 h-3 text-sky-400" />}
                {comm.category === 'academia' && <Dumbbell className="w-3 h-3 text-amber-400" />}
                {comm.category === 'transporte' && <Bus className="w-3 h-3 text-orange-400" />}
                <span>{comm.title}</span>
                <span className="font-mono text-[11px] opacity-80">
                  ({comm.startTime}-{comm.endTime})
                </span>
              </span>
            ))
          ) : (
            <span className={`text-xs ${isDark ? 'text-[#A3968A]' : 'text-[#8E8277]'}`}>
              Nenhum compromisso fixo cadastrado para hoje. Dia livre!
            </span>
          )}
        </div>
      </div>

      {/* 2. 3 Clean Pillars Grid (100% Real-time & Editable) */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {/* Pillar 1: Rotina & Tarefas de Hoje (Totalmente Interativo: Check, Edit, Delete, Add) */}
        <div className={`p-5 rounded-2xl border transition-colors flex flex-col justify-between ${
          isDark ? 'bg-[#323232] border-[#4A4A4A] text-white' : 'bg-white border-[#F0D5C0] text-[#1B1B1B] shadow-xs'
        }`}>
          <div>
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-bold uppercase flex items-center gap-1.5 text-[#FC6E20]">
                <Sun className="w-4 h-4" />
                <span>Tarefas de Hoje</span>
              </span>
              <span className={`text-xs font-mono font-bold px-2 py-0.5 rounded-md ${
                isDark ? 'bg-[#1B1B1B] text-[#FFE7D0]' : 'bg-[#FFE7D0] text-[#1B1B1B]'
              }`}>
                {completedTasks.length}/{todayTasks.length} concluídas
              </span>
            </div>

            {/* Today Tasks Live List with Direct Check & Edit */}
            <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
              {todayTasks.length === 0 ? (
                <div className={`p-3 rounded-xl border border-dashed text-center text-xs ${
                  isDark ? 'border-[#4A4A4A] text-[#A3968A]' : 'border-[#F0D5C0] text-[#8E8277]'
                }`}>
                  <p>Nenhuma tarefa agendada para hoje.</p>
                  {onAddTask && (
                    <button
                      onClick={() => {
                        onAddTask({
                          title: '40 minutos de devocional e oração',
                          category: 'rotina',
                          priority: 'alta',
                          completed: false,
                          date: todayStr,
                          estimatedMinutes: 40,
                        });
                      }}
                      className="mt-2 text-[11px] font-bold text-[#FC6E20] hover:underline"
                    >
                      + Adicionar Devocional Matinal
                    </button>
                  )}
                </div>
              ) : (
                todayTasks.map((task) => {
                  const isEditingThisTask = editingTaskId === task.id;

                  return (
                    <div
                      key={task.id}
                      className={`p-2.5 rounded-xl border text-xs flex items-center justify-between gap-2 transition-all group ${
                        task.completed
                          ? isDark ? 'bg-[#1B1B1B]/40 border-[#4A4A4A]/50 opacity-70' : 'bg-slate-50 border-slate-200 opacity-70'
                          : isDark ? 'bg-[#1B1B1B] border-[#4A4A4A]' : 'bg-[#FFF8F2] border-[#F0D5C0]'
                      }`}
                    >
                      {isEditingThisTask ? (
                        <div className="flex items-center gap-1 w-full">
                          <input
                            type="text"
                            value={editingTaskTitle}
                            onChange={(e) => setEditingTaskTitle(e.target.value)}
                            className={`flex-1 px-2 py-0.5 text-xs rounded border ${
                              isDark ? 'bg-[#323232] border-[#4A4A4A] text-white' : 'bg-white border-slate-300'
                            }`}
                            autoFocus
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') handleSaveEditTask(task);
                              if (e.key === 'Escape') setEditingTaskId(null);
                            }}
                          />
                          <button
                            onClick={() => handleSaveEditTask(task)}
                            className="p-1 rounded bg-[#FC6E20] text-white"
                          >
                            <Check className="w-3 h-3" />
                          </button>
                          <button
                            onClick={() => setEditingTaskId(null)}
                            className="p-1 rounded text-[#A3968A]"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </div>
                      ) : (
                        <>
                          <div 
                            onClick={() => onToggleTask(task.id)}
                            className="flex items-center gap-2 cursor-pointer flex-1 min-w-0"
                          >
                            <div className={`w-4 h-4 rounded shrink-0 flex items-center justify-center border transition-colors ${
                              task.completed 
                                ? 'bg-[#FC6E20] text-white border-[#FC6E20]' 
                                : isDark ? 'border-[#4A4A4A]' : 'border-slate-300'
                            }`}>
                              {task.completed && <Check className="w-3 h-3" />}
                            </div>
                            <span className={`font-semibold truncate ${task.completed ? 'line-through text-slate-400' : ''}`}>
                              {task.title}
                            </span>
                          </div>

                          <div className="flex items-center gap-1 shrink-0">
                            {task.estimatedMinutes && (
                              <span className="text-[10px] opacity-75 font-mono">
                                {task.estimatedMinutes}m
                              </span>
                            )}
                            <button
                              onClick={() => handleStartEditTask(task)}
                              className="p-1 text-[#A3968A] hover:text-[#FC6E20] opacity-0 group-hover:opacity-100 transition-opacity"
                              title="Editar tarefa"
                            >
                              <Edit2 className="w-3 h-3" />
                            </button>
                            {onDeleteTask && (
                              <button
                                onClick={() => onDeleteTask(task.id)}
                                className="p-1 text-[#A3968A] hover:text-rose-400 opacity-0 group-hover:opacity-100 transition-opacity"
                                title="Apagar tarefa"
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            )}
                          </div>
                        </>
                      )}
                    </div>
                  );
                })
              )}
            </div>

            {/* Inline Add Task Form right in Dashboard */}
            {onAddTask && (
              <form onSubmit={handleQuickAddDashboardTask} className="mt-2.5 flex items-center gap-1.5">
                <input
                  type="text"
                  value={dashboardTaskInput}
                  onChange={(e) => setDashboardTaskInput(e.target.value)}
                  placeholder="+ Nova tarefa rápida de hoje..."
                  className={`flex-1 text-xs px-2.5 py-1.5 rounded-lg border focus:outline-none ${
                    isDark ? 'bg-[#1B1B1B] border-[#4A4A4A] text-white focus:border-[#FC6E20]' : 'bg-[#FFF8F2] border-[#F0D5C0] text-[#1B1B1B] focus:border-[#FC6E20]'
                  }`}
                />
                <button
                  type="submit"
                  disabled={!dashboardTaskInput.trim()}
                  className="px-2.5 py-1.5 rounded-lg text-xs font-bold bg-[#FC6E20] hover:bg-[#E45B10] disabled:opacity-40 text-white cursor-pointer shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </form>
            )}
          </div>

          <button
            onClick={() => onNavigateToTab('tasks')}
            className={`mt-4 w-full py-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer flex items-center justify-center gap-1.5 ${
              isDark 
                ? 'bg-[#1B1B1B] hover:bg-[#262626] text-[#FC6E20] border-[#4A4A4A]' 
                : 'bg-[#FFF8F2] hover:bg-[#FFE7D0] text-[#FC6E20] border-[#F0D5C0]'
            }`}
          >
            <span>Gerenciar Todas as Tarefas</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Pillar 2: 5 Pilares de Especialização (Totalmente Interativo & Conectado aos Dados) */}
        <div className={`p-5 rounded-2xl border transition-colors flex flex-col justify-between ${
          isDark ? 'bg-[#323232] border-[#4A4A4A] text-white' : 'bg-white border-[#F0D5C0] text-[#1B1B1B] shadow-xs'
        }`}>
          <div>
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-bold uppercase flex items-center gap-1.5 text-[#FC6E20]">
                <Terminal className="w-4 h-4" />
                <span>5 Especializações (Data)</span>
              </span>
              <span className="text-xs font-bold text-[#FC6E20]">
                {especializacaoSubjects.length} Pilares
              </span>
            </div>

            {/* Dynamic Subjects List with Edit & Progress */}
            <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
              {especializacaoSubjects.map((subj) => (
                <div 
                  key={subj.id}
                  className={`p-2.5 rounded-xl border text-xs group transition-all ${
                    isDark ? 'bg-[#1B1B1B] border-[#4A4A4A]' : 'bg-[#FFF8F2] border-[#F0D5C0]'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <div className="flex items-center gap-1.5 flex-1 min-w-0">
                      <Terminal className="w-3 h-3 text-[#FC6E20] shrink-0" />
                      <span className="font-semibold truncate">{subj.name}</span>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <span className="font-mono text-[10px] text-[#FC6E20] font-bold">
                        {subj.progress}%
                      </span>
                      <button
                        onClick={() => handleStartEditSubject(subj)}
                        className="p-0.5 text-[#A3968A] hover:text-[#FC6E20] opacity-0 group-hover:opacity-100 transition-opacity"
                        title="Editar matéria/método"
                      >
                        <Edit2 className="w-2.5 h-2.5" />
                      </button>
                    </div>
                  </div>

                  {/* Progress Line */}
                  <div className={`h-1 w-full rounded-full overflow-hidden ${isDark ? 'bg-[#323232]' : 'bg-[#FFE7D0]'}`}>
                    <div 
                      className="h-full bg-[#FC6E20] transition-all duration-300" 
                      style={{ width: `${subj.progress}%` }} 
                    />
                  </div>

                  {subj.studyMethod && (
                    <p className={`text-[10px] mt-1.5 truncate ${isDark ? 'text-[#E0D3C7]' : 'text-[#5A524C]'}`}>
                      💡 {subj.studyMethod}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>

          <button
            onClick={() => onNavigateToTab('studies')}
            className={`mt-4 w-full py-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer flex items-center justify-center gap-1.5 ${
              isDark 
                ? 'bg-[#1B1B1B] hover:bg-[#262626] text-[#FC6E20] border-[#4A4A4A]' 
                : 'bg-[#FFF8F2] hover:bg-[#FFE7D0] text-[#FC6E20] border-[#F0D5C0]'
            }`}
          >
            <span>Abrir Trilhas & Métodos</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Pillar 3: Finanças & Saldo Disponível Hoje (Editável em tempo real com botões de ajuste) */}
        <div className={`p-5 rounded-2xl border transition-colors flex flex-col justify-between ${
          isDark ? 'bg-[#323232] border-[#4A4A4A] text-white' : 'bg-white border-[#F0D5C0] text-[#1B1B1B] shadow-xs'
        }`}>
          <div>
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-bold uppercase flex items-center gap-1.5 text-[#FC6E20]">
                <DollarSign className="w-4 h-4" />
                <span>Finanças de Hoje</span>
              </span>
              <span className={`text-xs font-mono font-bold px-2 py-0.5 rounded-md ${
                isDark ? 'bg-[#1B1B1B] text-[#FFE7D0]' : 'bg-[#FFE7D0] text-[#1B1B1B]'
              }`}>
                Fixo: R$ {monthlyIncome.toFixed(2)}
              </span>
            </div>

            <div className="space-y-2">
              {/* Editable Available Balance Today */}
              <div className={`p-3 rounded-xl border text-xs ${
                isDark ? 'bg-[#1B1B1B] border-[#4A4A4A]' : 'bg-[#FFF8F2] border-[#F0D5C0]'
              }`}>
                <div className="flex items-center justify-between mb-1">
                  <span className={`text-[10px] block font-bold ${isDark ? 'text-[#E0D3C7]' : 'text-[#5A524C]'}`}>
                    Saldo Disponível Hoje (Editável)
                  </span>
                  <button 
                    onClick={() => {
                      setTempBalanceInput(availableBalanceToday.toString());
                      setIsEditingBalance(true);
                    }}
                    className="p-1 rounded text-[#FC6E20] hover:opacity-80 flex items-center gap-1 text-[10px]"
                    title="Editar saldo de hoje"
                  >
                    <Edit2 className="w-2.5 h-2.5" />
                    <span>Editar</span>
                  </button>
                </div>

                {isEditingBalance ? (
                  <div className="flex items-center gap-1 my-1">
                    <span className="font-mono text-xs">R$</span>
                    <input
                      type="number"
                      value={tempBalanceInput}
                      onChange={(e) => setTempBalanceInput(e.target.value)}
                      className={`w-24 px-2 py-1 text-xs font-mono rounded border ${
                        isDark ? 'bg-[#323232] border-[#4A4A4A] text-white' : 'bg-white border-slate-300'
                      }`}
                      autoFocus
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') handleSaveBalance();
                        if (e.key === 'Escape') setIsEditingBalance(false);
                      }}
                    />
                    <button 
                      onClick={handleSaveBalance}
                      className="p-1.5 bg-[#FC6E20] text-white rounded text-[10px] font-bold"
                    >
                      <Check className="w-3.5 h-3.5" />
                    </button>
                    <button 
                      onClick={() => setIsEditingBalance(false)}
                      className="p-1.5 text-slate-400 rounded text-[10px]"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ) : (
                  <div 
                    onClick={() => {
                      setTempBalanceInput(availableBalanceToday.toString());
                      setIsEditingBalance(true);
                    }}
                    className="cursor-pointer group flex items-center gap-1.5 my-1"
                  >
                    <span className="text-lg font-black font-mono text-[#FC6E20]">
                      R$ {availableBalanceToday.toFixed(2)}
                    </span>
                    <span className="text-[10px] opacity-0 group-hover:opacity-100 text-[#FC6E20]">
                      ✏️
                    </span>
                  </div>
                )}

                {/* Quick Delta Buttons for Real-time adjustments */}
                <div className="flex items-center gap-1 mt-2 pt-2 border-t border-[#4A4A4A]/30 flex-wrap">
                  <span className={`text-[9px] mr-1 ${isDark ? 'text-[#A3968A]' : 'text-[#8E8277]'}`}>
                    Ajustar:
                  </span>
                  <button
                    onClick={() => handleAdjustBalanceDelta(-10)}
                    className="px-1.5 py-0.5 rounded text-[10px] font-mono font-bold bg-rose-500/15 text-rose-400 hover:bg-rose-500/25"
                  >
                    -10
                  </button>
                  <button
                    onClick={() => handleAdjustBalanceDelta(-20)}
                    className="px-1.5 py-0.5 rounded text-[10px] font-mono font-bold bg-rose-500/15 text-rose-400 hover:bg-rose-500/25"
                  >
                    -20
                  </button>
                  <button
                    onClick={() => handleAdjustBalanceDelta(-50)}
                    className="px-1.5 py-0.5 rounded text-[10px] font-mono font-bold bg-rose-500/15 text-rose-400 hover:bg-rose-500/25"
                  >
                    -50
                  </button>
                  <button
                    onClick={() => handleAdjustBalanceDelta(+50)}
                    className="px-1.5 py-0.5 rounded text-[10px] font-mono font-bold bg-emerald-500/15 text-emerald-400 hover:bg-emerald-500/25"
                  >
                    +50
                  </button>
                  <button
                    onClick={() => handleAdjustBalanceDelta(+100)}
                    className="px-1.5 py-0.5 rounded text-[10px] font-mono font-bold bg-emerald-500/15 text-emerald-400 hover:bg-emerald-500/25"
                  >
                    +100
                  </button>
                </div>
              </div>

              {/* Wishlist quick stat */}
              <div 
                onClick={() => onNavigateToTab('finances')}
                className={`p-2.5 rounded-xl border text-xs flex items-center justify-between cursor-pointer hover:border-[#FC6E20]/60 transition-all group ${
                  isDark ? 'bg-[#1B1B1B] border-[#4A4A4A]' : 'bg-[#FFF8F2] border-[#F0D5C0]'
                }`}
              >
                <div className="flex items-center gap-2">
                  <ShoppingCart className="w-3.5 h-3.5 text-[#FC6E20]" />
                  <span>Carrinho de Compras:</span>
                </div>
                <div className="flex items-center gap-1 font-bold text-[#FC6E20]">
                  <span>{pendingWishlistCount} {pendingWishlistCount === 1 ? 'item' : 'itens'}</span>
                  <ArrowRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
                </div>
              </div>
            </div>
          </div>

          <button
            onClick={() => onNavigateToTab('finances')}
            className={`mt-4 w-full py-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer flex items-center justify-center gap-1.5 ${
              isDark 
                ? 'bg-[#1B1B1B] hover:bg-[#262626] text-[#FC6E20] border-[#4A4A4A]' 
                : 'bg-[#FFF8F2] hover:bg-[#FFE7D0] text-[#FC6E20] border-[#F0D5C0]'
            }`}
          >
            <span>Ver Finanças & Renda Extra</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* 3. Secondary Section: Bloco de Notas Diário & Pomodoro Station */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left (2 cols): Bloco de Notas Diário do Leivas */}
        <div className="lg:col-span-2">
          <div className={`border rounded-2xl p-5 transition-colors ${
            isDark ? 'bg-[#323232] border-[#4A4A4A] text-white shadow-md' : 'bg-white border-[#F0D5C0] text-[#1B1B1B] shadow-xs'
          }`}>
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-[#FC6E20]/20 text-[#FC6E20]">
                  <FileText className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold">Bloco de Notas • Considerações do Dia</h3>
                  <p className={`text-xs ${isDark ? 'text-[#E0D3C7]' : 'text-[#5A524C]'}`}>
                    Suas anotações diárias são analisadas pelo Tanjiro para orientações personalizadas.
                  </p>
                </div>
              </div>

              <button
                onClick={() => onOpenDailyNotepad?.(todayStr)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-colors cursor-pointer flex items-center gap-1.5 ${
                  isDark 
                    ? 'bg-[#1B1B1B] hover:bg-[#262626] text-[#FC6E20] border-[#4A4A4A]' 
                    : 'bg-[#FFF8F2] hover:bg-[#FFE7D0] text-[#FC6E20] border-[#F0D5C0]'
                }`}
              >
                <FileText className="w-3.5 h-3.5 text-[#FC6E20]" />
                <span>{todayNote ? 'Editar Considerações' : '+ Registrar Hoje'}</span>
              </button>
            </div>

            {todayNote ? (
              <div className={`p-3.5 rounded-xl border text-xs space-y-2 ${
                isDark ? 'bg-[#1B1B1B] border-[#4A4A4A]' : 'bg-[#FFF8F2] border-[#F0D5C0]'
              }`}>
                {todayNote.content && (
                  <p>
                    <strong className="block mb-0.5 text-[#FC6E20]">Reflexão do Dia:</strong>
                    {todayNote.content}
                  </p>
                )}
                {todayNote.devotionalNotes && (
                  <p className="font-medium text-[#FFE7D0] dark:text-[#FFE7D0]">
                    🙏 <strong>Devocional (40 min):</strong> {todayNote.devotionalNotes}
                  </p>
                )}
              </div>
            ) : (
              <div 
                onClick={() => onOpenDailyNotepad?.(todayStr)}
                className={`p-4 rounded-xl border border-dashed text-xs text-center cursor-pointer transition-colors ${
                  isDark ? 'border-[#4A4A4A] text-[#A3968A] hover:border-[#FC6E20]' : 'border-[#F0D5C0] text-[#8E8277] hover:border-[#FC6E20]'
                }`}
              >
                📝 Clique para registrar como foi seu dia, o que funcionou e notas do devocional de 40 min.
              </div>
            )}
          </div>
        </div>

        {/* Right (1 col): Pomodoro Station */}
        <div>
          <PomodoroTimer
            subjects={subjects}
            onLogStudyTime={onLogStudyTime}
            theme={theme}
          />
        </div>
      </div>

      {/* Edit Subject Modal for Dashboard */}
      {editingSubject && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs animate-in fade-in duration-150">
          <div className={`w-full max-w-md rounded-2xl border p-5 shadow-2xl ${
            isDark ? 'bg-[#323232] border-[#4A4A4A] text-white' : 'bg-white border-[#F0D5C0] text-[#1B1B1B]'
          }`}>
            <div className="flex items-center justify-between mb-3 border-b pb-2 border-[#4A4A4A]">
              <h4 className="text-sm font-bold flex items-center gap-1.5">
                <Edit2 className="w-4 h-4 text-[#FC6E20]" />
                <span>Editar Matéria / Pilar</span>
              </h4>
              <button onClick={() => setEditingSubject(null)} className="p-1 text-[#A3968A]">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-bold mb-1">Nome</label>
                <input
                  type="text"
                  value={editSubjectName}
                  onChange={(e) => setEditSubjectName(e.target.value)}
                  className={`w-full px-3 py-2 text-xs rounded-xl border ${
                    isDark ? 'bg-[#1B1B1B] border-[#4A4A4A] text-white' : 'bg-[#FFF8F2] border-[#F0D5C0] text-[#1B1B1B]'
                  }`}
                />
              </div>

              <div>
                <label className="block text-xs font-bold mb-1">Método de Estudo Sugerido</label>
                <textarea
                  rows={2}
                  value={editSubjectMethod}
                  onChange={(e) => setEditSubjectMethod(e.target.value)}
                  className={`w-full px-3 py-2 text-xs rounded-xl border ${
                    isDark ? 'bg-[#1B1B1B] border-[#4A4A4A] text-white' : 'bg-[#FFF8F2] border-[#F0D5C0] text-[#1B1B1B]'
                  }`}
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  onClick={() => setEditingSubject(null)}
                  className="px-3 py-1.5 rounded-lg text-xs font-bold border"
                >
                  Cancelar
                </button>
                <button
                  onClick={handleSaveEditSubject}
                  className="px-4 py-1.5 rounded-lg text-xs font-bold bg-[#FC6E20] text-white"
                >
                  Salvar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
