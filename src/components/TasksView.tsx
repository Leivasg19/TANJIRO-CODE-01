import React, { useState } from 'react';
import { 
  Plus, 
  CheckCircle2, 
  Trash2, 
  Clock, 
  Bot, 
  Calendar, 
  Check, 
  X, 
  Sun, 
  Terminal, 
  Languages, 
  BookOpen,
  Bus,
  Sparkles,
  Zap,
  Edit2,
  Save,
  Search,
  RefreshCw
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { Task, TaskCategory, PriorityLevel, AppTheme } from '../types';
import { VoiceMicButton } from './VoiceMicButton';
import {
  syncTasksWithGoogle,
  getOrCreateTanjiroTaskList,
  getTasks as fetchGoogleTasks,
} from '../services/tasksService.js';
import { ensureGoogleAccessToken } from '../services/authService.js';

interface TasksViewProps {
  tasks: Task[];
  onToggleTask: (taskId: string) => void;
  onAddTask: (task: Omit<Task, 'id'>) => void;
  onUpdateTask: (task: Task) => void;
  onDeleteTask: (taskId: string) => void;
  onAskAIWithPrompt: (prompt: string) => void;
  theme?: AppTheme;
}

export const TasksView: React.FC<TasksViewProps> = ({
  tasks,
  onToggleTask,
  onAddTask,
  onUpdateTask,
  onDeleteTask,
  onAskAIWithPrompt,
  theme = 'light',
}) => {
  const isDark = theme === 'dark' || theme === 'yellow' || theme === 'astral';
  const todayStr = new Date().toISOString().split('T')[0];

  const [filterDate, setFilterDate] = useState<'hoje' | 'todas' | 'pendentes' | 'concluidas'>('hoje');
  const [filterCategory, setFilterCategory] = useState<string>('todas');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Modal State (Used for both Create and Edit)
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);

  // Form state
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<TaskCategory>('rotina');
  const [priority, setPriority] = useState<PriorityLevel>('media');
  const [date, setDate] = useState(todayStr);
  const [time, setTime] = useState('');
  const [estimatedMinutes, setEstimatedMinutes] = useState<number>(30);
  const [notes, setNotes] = useState('');
  const [commuteType, setCommuteType] = useState<'ida_faculdade' | 'volta_faculdade' | 'transporte_geral' | undefined>(undefined);

  // Quick inline task creation state
  const [quickTitle, setQuickTitle] = useState('');
  const [quickCategory, setQuickCategory] = useState<TaskCategory>('rotina');
  const [quickMinutes, setQuickMinutes] = useState<number>(30);

  // Inline editing task state
  const [inlineEditingId, setInlineEditingId] = useState<string | null>(null);
  const [inlineTitle, setInlineTitle] = useState('');
  const [inlineTime, setInlineTime] = useState('');
  const [inlineMinutes, setInlineMinutes] = useState<number>(30);

  // Google Tasks sync state
  const [isSyncingTasks, setIsSyncingTasks] = useState(false);
  const [syncStatus, setSyncStatus] = useState<string | null>(null);
  const [confirmTasksPush, setConfirmTasksPush] = useState(false);

  const handleImportGoogleTasks = async () => {
    try {
      setIsSyncingTasks(true);
      setSyncStatus(null);

      await ensureGoogleAccessToken();
      const tanjiroList = await getOrCreateTanjiroTaskList();
      const remoteTasks = await fetchGoogleTasks(tanjiroList.id, { showCompleted: true });

      const existingTitles = new Set(tasks.map((t) => t.title.trim().toLowerCase()));
      let importedCount = 0;

      for (const rt of remoteTasks) {
        const cleanTitle = (rt.title || '').trim();
        if (!cleanTitle || existingTitles.has(cleanTitle.toLowerCase())) continue;

        existingTitles.add(cleanTitle.toLowerCase());
        onAddTask({
          title: cleanTitle,
          category: 'rotina',
          priority: 'media',
          completed: rt.status === 'completed',
          date: rt.due ? rt.due.split('T')[0] : todayStr,
          notes: rt.notes || 'Importado do Google Tasks',
        });
        importedCount++;
      }

      setSyncStatus(
        importedCount > 0
          ? `${importedCount} tarefa(s) importada(s) da lista "${tanjiroList.title}" do Google Tasks!`
          : `Lista "${tanjiroList.title}" lida com sucesso (${remoteTasks.length} item(ns), nenhuma tarefa nova).`
      );
      setTimeout(() => setSyncStatus(null), 5000);
    } catch (err: any) {
      console.error('Erro ao importar do Google Tasks:', err);
      setSyncStatus(`Aviso: ${err?.message || 'Falha ao importar do Google Tasks'}`);
      setTimeout(() => setSyncStatus(null), 6000);
    } finally {
      setIsSyncingTasks(false);
    }
  };

  const handleSyncGoogleTasks = async () => {
    try {
      setConfirmTasksPush(false);
      setIsSyncingTasks(true);
      setSyncStatus(null);

      await ensureGoogleAccessToken();

      const tasksToSync = tasks.map((t) => ({
        id: t.id,
        title: t.title,
        category: t.category,
        priority: t.priority,
        completed: t.completed,
        date: t.date,
        notes: t.notes,
      }));

      const res = await syncTasksWithGoogle(tasksToSync);
      if (res.synced.length === 0 && res.errors.length > 0) {
        setSyncStatus(`Aviso: ${res.errors[0].error}`);
      } else {
        setSyncStatus(`Sincronizado! ${res.synced.length} tarefas enviadas ao Google Tasks.`);
      }
      setTimeout(() => setSyncStatus(null), 5000);
    } catch (err: any) {
      console.error('Erro ao sincronizar com Google Tasks:', err);
      setSyncStatus(`Aviso: ${err?.message || 'Falha ao sincronizar'}`);
      setTimeout(() => setSyncStatus(null), 6000);
    } finally {
      setIsSyncingTasks(false);
    }
  };

  const handleToggle = (taskId: string, isCurrentlyCompleted: boolean) => {
    if (!isCurrentlyCompleted) {
      confetti({
        particleCount: 35,
        spread: 45,
        origin: { y: 0.65 },
      });
    }
    onToggleTask(taskId);
  };

  const handleOpenCreateModal = () => {
    setEditingTaskId(null);
    setTitle('');
    setCategory('rotina');
    setPriority('media');
    setDate(todayStr);
    setTime('');
    setEstimatedMinutes(30);
    setNotes('');
    setCommuteType(undefined);
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (task: Task) => {
    setEditingTaskId(task.id);
    setTitle(task.title);
    setCategory(task.category);
    setPriority(task.priority);
    setDate(task.date || todayStr);
    setTime(task.time || '');
    setEstimatedMinutes(task.estimatedMinutes || 30);
    setNotes(task.notes || '');
    setCommuteType(task.commuteType);
    setIsModalOpen(true);
  };

  const handleSubmitModal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    if (editingTaskId) {
      const existing = tasks.find((t) => t.id === editingTaskId);
      if (existing) {
        onUpdateTask({
          ...existing,
          title: title.trim(),
          category,
          priority,
          date: date || todayStr,
          time: time || undefined,
          estimatedMinutes: Number(estimatedMinutes) || undefined,
          notes: notes.trim() || undefined,
          commuteType,
        });
      }
    } else {
      onAddTask({
        title: title.trim(),
        category,
        priority,
        completed: false,
        date: date || todayStr,
        time: time || undefined,
        estimatedMinutes: Number(estimatedMinutes) || undefined,
        notes: notes.trim() || undefined,
        commuteType,
      });
    }

    setIsModalOpen(false);
    setEditingTaskId(null);
  };

  const handleQuickAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickTitle.trim()) return;

    onAddTask({
      title: quickTitle.trim(),
      category: quickCategory,
      priority: 'media',
      completed: false,
      date: todayStr,
      estimatedMinutes: Number(quickMinutes) || 30,
    });

    setQuickTitle('');
  };

  const startInlineEdit = (task: Task) => {
    setInlineEditingId(task.id);
    setInlineTitle(task.title);
    setInlineTime(task.time || '');
    setInlineMinutes(task.estimatedMinutes || 30);
  };

  const saveInlineEdit = (task: Task) => {
    if (!inlineTitle.trim()) {
      setInlineEditingId(null);
      return;
    }
    onUpdateTask({
      ...task,
      title: inlineTitle.trim(),
      time: inlineTime || undefined,
      estimatedMinutes: Number(inlineMinutes) || undefined,
    });
    setInlineEditingId(null);
  };

  const handleDeleteWithConfirm = (taskId: string, taskTitle: string) => {
    if (window.confirm(`Tem certeza que deseja apagar a tarefa "${taskTitle}"?`)) {
      onDeleteTask(taskId);
    }
  };

  const filteredTasks = tasks.filter((task) => {
    if (filterDate === 'hoje' && task.date !== todayStr) return false;
    if (filterDate === 'pendentes' && task.completed) return false;
    if (filterDate === 'concluidas' && !task.completed) return false;
    if (filterCategory !== 'todas' && task.category !== filterCategory) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchTitle = task.title.toLowerCase().includes(q);
      const matchNotes = task.notes?.toLowerCase().includes(q);
      if (!matchTitle && !matchNotes) return false;
    }
    return true;
  });

  const todayTasks = tasks.filter((t) => t.date === todayStr);
  const completedToday = todayTasks.filter((t) => t.completed).length;

  // Specific routine tasks helpers
  const devocionalTask = tasks.find((t) => t.date === todayStr && t.title.toLowerCase().includes('devocional'));
  const commuteIdaTask = tasks.find((t) => t.date === todayStr && (t.commuteType === 'ida_faculdade' || t.title.toLowerCase().includes('ida')));
  const commuteVoltaTask = tasks.find((t) => t.date === todayStr && (t.commuteType === 'volta_faculdade' || t.title.toLowerCase().includes('volta')));

  return (
    <div className="space-y-6">
      {/* 1. Header with Stats & Actions */}
      <div className={`flex flex-col sm:flex-row sm:items-center justify-between gap-4 border rounded-2xl p-5 transition-colors ${
        isDark ? 'bg-[#323232] border-[#4A4A4A] text-white shadow-md' : 'bg-white border-[#F0D5C0] text-[#1B1B1B] shadow-xs'
      }`}>
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-xl font-bold flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 text-[#FC6E20]" />
              <span>Rotina Diária & Tarefas (100% Editáveis)</span>
            </h2>
            <span className={`text-xs font-semibold px-2.5 py-0.5 rounded-full border ${
              isDark ? 'bg-[#1B1B1B] text-[#FC6E20] border-[#4A4A4A]' : 'bg-[#FFE7D0] text-[#FC6E20] border-[#F0D5C0]'
            }`}>
              {completedToday}/{todayTasks.length} concluídas hoje
            </span>
          </div>
          <p className={`text-xs mt-1 ${isDark ? 'text-[#E0D3C7]' : 'text-[#5A524C]'}`}>
            Crie, edite e organize qualquer tarefa da sua rotina, devocional ou deslocamento em tempo real.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={handleImportGoogleTasks}
            disabled={isSyncingTasks}
            className={`px-3 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer flex items-center gap-1.5 ${
              isDark
                ? 'bg-[#1B1B1B] hover:bg-[#262626] text-sky-300 border-sky-500/40 shadow-xs'
                : 'bg-sky-50 hover:bg-sky-100 text-sky-800 border-sky-300 shadow-xs'
            } ${isSyncingTasks ? 'opacity-70 pointer-events-none' : ''}`}
            title="Buscar tarefas da sua lista Tanjiro no Google Tasks oficial"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isSyncingTasks ? 'animate-spin' : ''}`} />
            <span>Importar Google Tasks</span>
          </button>

          <button
            onClick={() => setConfirmTasksPush(true)}
            disabled={isSyncingTasks}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer flex items-center gap-1.5 ${
              isDark 
                ? 'bg-[#1B1B1B] hover:bg-[#262626] text-emerald-400 border-emerald-500/40 shadow-xs' 
                : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border-emerald-300 shadow-xs'
            } ${isSyncingTasks ? 'opacity-70 pointer-events-none' : ''}`}
            title="Enviar tarefas locais para a lista Tanjiro no Google Tasks oficial"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isSyncingTasks ? 'animate-spin' : ''}`} />
            <span>{isSyncingTasks ? 'Sincronizando...' : 'Enviar para Google Tasks'}</span>
          </button>

          <button
            onClick={handleOpenCreateModal}
            className="px-4 py-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer flex items-center gap-1.5 bg-[#FC6E20] hover:bg-[#E45B10] text-white border-[#FC6E20] shadow-sm"
          >
            <Plus className="w-4 h-4" />
            <span>+ Nova Tarefa</span>
          </button>

          <button
            onClick={() => onAskAIWithPrompt(
              `Tanjiro, analise as minhas tarefas de hoje: concluí ${completedToday} de ${todayTasks.length}. Qual o ajuste ideal para as próximas horas sem me cansar?`
            )}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer flex items-center gap-1.5 ${
              isDark ? 'bg-[#1B1B1B] hover:bg-[#262626] text-white border-[#4A4A4A]' : 'bg-[#FFF8F2] hover:bg-[#FFE7D0] text-[#1B1B1B] border-[#F0D5C0]'
            }`}
          >
            <Bot className="w-3.5 h-3.5 text-[#FC6E20]" />
            <span>Consultar Tanjiro</span>
          </button>
        </div>
      </div>

      {confirmTasksPush && (
        <div className="p-3.5 rounded-xl border border-emerald-500/40 bg-emerald-500/10 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <span>
            Confirmar o envio de <strong>{tasks.length} tarefa(s)</strong> para a lista <strong>Tanjiro - Rotina & Estudos</strong> no seu Google Tasks?
          </span>
          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={() => setConfirmTasksPush(false)}
              className="px-3 py-1.5 rounded-lg border border-slate-500/40 font-bold cursor-pointer"
            >
              Cancelar
            </button>
            <button
              onClick={handleSyncGoogleTasks}
              className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold cursor-pointer"
            >
              Confirmar Envio
            </button>
          </div>
        </div>
      )}

      {syncStatus && (
        <div className={`p-3 rounded-xl border text-xs font-semibold flex items-center justify-between gap-3 ${
          syncStatus.includes('Erro') || syncStatus.includes('Aviso')
            ? 'bg-amber-500/10 border-amber-500/40 text-amber-500'
            : 'bg-emerald-500/10 border-emerald-500/40 text-emerald-500'
        }`}>
          <span>{syncStatus}</span>
          <button onClick={() => setSyncStatus(null)} className="cursor-pointer text-xs underline shrink-0">Fechar</button>
        </div>
      )}

      {/* 2. Dedicated Section: Estudos em Deslocamento & Hábitos Chave (Now Fully Clickable & Editable) */}
      <div className={`p-5 rounded-2xl border transition-colors ${
        isDark ? 'bg-[#323232] border-[#4A4A4A] text-white' : 'bg-white border-[#F0D5C0] text-[#1B1B1B] shadow-xs'
      }`}>
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <Bus className="w-4 h-4 text-[#FC6E20]" />
            <h3 className="text-sm font-bold">Hábitos de Deslocamento & Rotina Diária</h3>
          </div>
          <span className={`text-[10px] uppercase font-bold px-2 py-0.5 rounded-md ${
            isDark ? 'bg-[#1B1B1B] text-[#FC6E20]' : 'bg-[#FFE7D0] text-[#FC6E20]'
          }`}>
            Clique para concluir ou lápis para editar
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {/* Hábito 1: Devocional */}
          <div className={`p-3.5 rounded-xl border transition-all ${
            devocionalTask?.completed
              ? isDark ? 'bg-[#1B1B1B]/40 border-emerald-500/40 opacity-80' : 'bg-emerald-50/50 border-emerald-300'
              : isDark ? 'bg-[#1B1B1B] border-[#4A4A4A]' : 'bg-[#FFF8F2] border-[#F0D5C0]'
          }`}>
            <div className="flex items-center justify-between mb-1.5">
              <div 
                onClick={() => {
                  if (devocionalTask) handleToggle(devocionalTask.id, devocionalTask.completed);
                  else {
                    onAddTask({
                      title: '40 minutos de devocional e oração',
                      category: 'rotina',
                      priority: 'alta',
                      completed: false,
                      date: todayStr,
                      time: '06:20',
                      estimatedMinutes: 40,
                      notes: 'Oração sincera, leitura bíblica e gratidão para começar o dia blindado e sereno.',
                    });
                  }
                }}
                className="flex items-center gap-1.5 cursor-pointer flex-1"
              >
                <Sun className={`w-3.5 h-3.5 ${devocionalTask?.completed ? 'text-emerald-400' : 'text-[#FC6E20]'}`} />
                <span className={`text-xs font-bold ${devocionalTask?.completed ? 'line-through text-slate-400' : ''}`}>
                  {devocionalTask?.title || '40 min Devocional e Oração'}
                </span>
              </div>
              <div className="flex items-center gap-1">
                {devocionalTask && (
                  <button
                    onClick={() => handleOpenEditModal(devocionalTask)}
                    className="p-1 rounded text-[#E0D3C7] hover:text-[#FC6E20]"
                    title="Editar devocional"
                  >
                    <Edit2 className="w-3 h-3" />
                  </button>
                )}
                <button
                  onClick={() => {
                    if (devocionalTask) handleToggle(devocionalTask.id, devocionalTask.completed);
                    else {
                      onAddTask({
                        title: '40 minutos de devocional e oração',
                        category: 'rotina',
                        priority: 'alta',
                        completed: true,
                        date: todayStr,
                        time: '06:20',
                        estimatedMinutes: 40,
                      });
                    }
                  }}
                  className={`w-5 h-5 rounded flex items-center justify-center cursor-pointer border ${
                    devocionalTask?.completed
                      ? 'bg-emerald-500 text-white border-emerald-500'
                      : isDark ? 'border-[#4A4A4A] text-transparent' : 'border-slate-300 text-transparent'
                  }`}
                >
                  <Check className="w-3 h-3" />
                </button>
              </div>
            </div>
            <p className={`text-[11px] ${isDark ? 'text-[#E0D3C7]' : 'text-[#5A524C]'}`}>
              {devocionalTask?.notes || 'Oração sincera, leitura bíblica e gratidão para blindagem espiritual.'}
            </p>
          </div>

          {/* Hábito 2: Deslocamento Ida */}
          <div className={`p-3.5 rounded-xl border transition-all ${
            commuteIdaTask?.completed
              ? isDark ? 'bg-[#1B1B1B]/40 border-emerald-500/40 opacity-80' : 'bg-emerald-50/50 border-emerald-300'
              : isDark ? 'bg-[#1B1B1B] border-[#4A4A4A]' : 'bg-[#FFF8F2] border-[#F0D5C0]'
          }`}>
            <div className="flex items-center justify-between mb-1.5">
              <div 
                onClick={() => {
                  if (commuteIdaTask) handleToggle(commuteIdaTask.id, commuteIdaTask.completed);
                  else {
                    onAddTask({
                      title: 'Ida à Faculdade: Leitura de Livro',
                      category: 'estudos',
                      priority: 'media',
                      completed: false,
                      date: todayStr,
                      time: '18:15',
                      estimatedMinutes: 30,
                      commuteType: 'ida_faculdade',
                      notes: 'Aproveitar o trajeto do ônibus para leitura de desenvolvimento ou técnico.',
                    });
                  }
                }}
                className="flex items-center gap-1.5 cursor-pointer flex-1"
              >
                <BookOpen className={`w-3.5 h-3.5 ${commuteIdaTask?.completed ? 'text-emerald-400' : 'text-[#FC6E20]'}`} />
                <span className={`text-xs font-bold ${commuteIdaTask?.completed ? 'line-through text-slate-400' : ''}`}>
                  {commuteIdaTask?.title || 'Ida: Leitura no Ônibus'}
                </span>
              </div>
              <div className="flex items-center gap-1">
                {commuteIdaTask && (
                  <button
                    onClick={() => handleOpenEditModal(commuteIdaTask)}
                    className="p-1 rounded text-[#E0D3C7] hover:text-[#FC6E20]"
                    title="Editar leitura da ida"
                  >
                    <Edit2 className="w-3 h-3" />
                  </button>
                )}
                <button
                  onClick={() => {
                    if (commuteIdaTask) handleToggle(commuteIdaTask.id, commuteIdaTask.completed);
                    else {
                      onAddTask({
                        title: 'Ida à Faculdade: Leitura de Livro',
                        category: 'estudos',
                        priority: 'media',
                        completed: true,
                        date: todayStr,
                        time: '18:15',
                        estimatedMinutes: 30,
                        commuteType: 'ida_faculdade',
                      });
                    }
                  }}
                  className={`w-5 h-5 rounded flex items-center justify-center cursor-pointer border ${
                    commuteIdaTask?.completed
                      ? 'bg-emerald-500 text-white border-emerald-500'
                      : isDark ? 'border-[#4A4A4A] text-transparent' : 'border-slate-300 text-transparent'
                  }`}
                >
                  <Check className="w-3 h-3" />
                </button>
              </div>
            </div>
            <p className={`text-[11px] ${isDark ? 'text-[#E0D3C7]' : 'text-[#5A524C]'}`}>
              {commuteIdaTask?.notes || 'Transforme 30 min de condução em avanço consistente sem cansaço.'}
            </p>
          </div>

          {/* Hábito 3: Deslocamento Volta */}
          <div className={`p-3.5 rounded-xl border transition-all ${
            commuteVoltaTask?.completed
              ? isDark ? 'bg-[#1B1B1B]/40 border-emerald-500/40 opacity-80' : 'bg-emerald-50/50 border-emerald-300'
              : isDark ? 'bg-[#1B1B1B] border-[#4A4A4A]' : 'bg-[#FFF8F2] border-[#F0D5C0]'
          }`}>
            <div className="flex items-center justify-between mb-1.5">
              <div 
                onClick={() => {
                  if (commuteVoltaTask) handleToggle(commuteVoltaTask.id, commuteVoltaTask.completed);
                  else {
                    onAddTask({
                      title: 'Volta da Faculdade: Inglês & Repertório',
                      category: 'estudos',
                      priority: 'media',
                      completed: false,
                      date: todayStr,
                      time: '21:30',
                      estimatedMinutes: 30,
                      commuteType: 'volta_faculdade',
                      notes: 'Podcast em inglês (Data/IA/Tech), vocabulary flashcards ou audiolivro.',
                    });
                  }
                }}
                className="flex items-center gap-1.5 cursor-pointer flex-1"
              >
                <Languages className={`w-3.5 h-3.5 ${commuteVoltaTask?.completed ? 'text-emerald-400' : 'text-[#FC6E20]'}`} />
                <span className={`text-xs font-bold ${commuteVoltaTask?.completed ? 'line-through text-slate-400' : ''}`}>
                  {commuteVoltaTask?.title || 'Volta: Inglês & Podcasts'}
                </span>
              </div>
              <div className="flex items-center gap-1">
                {commuteVoltaTask && (
                  <button
                    onClick={() => handleOpenEditModal(commuteVoltaTask)}
                    className="p-1 rounded text-[#E0D3C7] hover:text-[#FC6E20]"
                    title="Editar estudo da volta"
                  >
                    <Edit2 className="w-3 h-3" />
                  </button>
                )}
                <button
                  onClick={() => {
                    if (commuteVoltaTask) handleToggle(commuteVoltaTask.id, commuteVoltaTask.completed);
                    else {
                      onAddTask({
                        title: 'Volta da Faculdade: Inglês & Repertório',
                        category: 'estudos',
                        priority: 'media',
                        completed: true,
                        date: todayStr,
                        time: '21:30',
                        estimatedMinutes: 30,
                        commuteType: 'volta_faculdade',
                      });
                    }
                  }}
                  className={`w-5 h-5 rounded flex items-center justify-center cursor-pointer border ${
                    commuteVoltaTask?.completed
                      ? 'bg-emerald-500 text-white border-emerald-500'
                      : isDark ? 'border-[#4A4A4A] text-transparent' : 'border-slate-300 text-transparent'
                  }`}
                >
                  <Check className="w-3 h-3" />
                </button>
              </div>
            </div>
            <p className={`text-[11px] ${isDark ? 'text-[#E0D3C7]' : 'text-[#5A524C]'}`}>
              {commuteVoltaTask?.notes || 'Aprimoramento passivo com podcasts ou flashcards no retorno para casa.'}
            </p>
          </div>
        </div>
      </div>

      {/* 3. Inline Quick-Add Bar */}
      <form 
        onSubmit={handleQuickAdd}
        className={`p-3 rounded-2xl border flex flex-col sm:flex-row items-center gap-2 ${
          isDark ? 'bg-[#323232] border-[#4A4A4A]' : 'bg-white border-[#F0D5C0]'
        }`}
      >
        <div className="flex items-center gap-2 w-full sm:flex-1">
          <Plus className="w-4 h-4 text-[#FC6E20] shrink-0" />
          <input
            type="text"
            value={quickTitle}
            onChange={(e) => setQuickTitle(e.target.value)}
            placeholder="+ Adicionar tarefa rápida para hoje (ex: Revisar Sistemas Distribuídos 30min)..."
            className={`w-full text-xs font-semibold px-3 py-2 rounded-xl border focus:outline-none ${
              isDark ? 'bg-[#1B1B1B] border-[#4A4A4A] text-white focus:border-[#FC6E20]' : 'bg-[#FFF8F2] border-[#F0D5C0] text-[#1B1B1B] focus:border-[#FC6E20]'
            }`}
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <select
            value={quickCategory}
            onChange={(e) => setQuickCategory(e.target.value as TaskCategory)}
            className={`text-xs px-2.5 py-2 rounded-xl border focus:outline-none ${
              isDark ? 'bg-[#1B1B1B] border-[#4A4A4A] text-white' : 'bg-[#FFF8F2] border-[#F0D5C0] text-[#1B1B1B]'
            }`}
          >
            <option value="rotina">Rotina</option>
            <option value="estudos">Estudos</option>
            <option value="financas">Finanças</option>
            <option value="trabalho">Trabalho</option>
          </select>

          <input
            type="number"
            value={quickMinutes}
            onChange={(e) => setQuickMinutes(Number(e.target.value))}
            className={`w-16 text-xs px-2 py-2 rounded-xl border font-mono text-center focus:outline-none ${
              isDark ? 'bg-[#1B1B1B] border-[#4A4A4A] text-white' : 'bg-[#FFF8F2] border-[#F0D5C0] text-[#1B1B1B]'
            }`}
            title="Minutos estimados"
          />
          <span className="text-[11px] font-mono opacity-70">min</span>

          <button
            type="submit"
            disabled={!quickTitle.trim()}
            className="px-4 py-2 rounded-xl text-xs font-bold bg-[#FC6E20] hover:bg-[#E45B10] disabled:opacity-40 text-white cursor-pointer shrink-0"
          >
            Adicionar
          </button>
        </div>
      </form>

      {/* 4. Filters & Search Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
          <button
            onClick={() => setFilterDate('hoje')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
              filterDate === 'hoje'
                ? 'bg-[#FC6E20] text-white shadow-sm'
                : isDark ? 'bg-[#323232] text-[#E0D3C7] border border-[#4A4A4A]' : 'bg-white text-[#5A524C] border border-[#F0D5C0]'
            }`}
          >
            Hoje ({todayTasks.length})
          </button>
          <button
            onClick={() => setFilterDate('pendentes')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
              filterDate === 'pendentes'
                ? 'bg-[#FC6E20] text-white shadow-sm'
                : isDark ? 'bg-[#323232] text-[#E0D3C7] border border-[#4A4A4A]' : 'bg-white text-[#5A524C] border border-[#F0D5C0]'
            }`}
          >
            Pendentes
          </button>
          <button
            onClick={() => setFilterDate('concluidas')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
              filterDate === 'concluidas'
                ? 'bg-[#FC6E20] text-white shadow-sm'
                : isDark ? 'bg-[#323232] text-[#E0D3C7] border border-[#4A4A4A]' : 'bg-white text-[#5A524C] border border-[#F0D5C0]'
            }`}
          >
            Concluídas
          </button>
          <button
            onClick={() => setFilterDate('todas')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
              filterDate === 'todas'
                ? 'bg-[#FC6E20] text-white shadow-sm'
                : isDark ? 'bg-[#323232] text-[#E0D3C7] border border-[#4A4A4A]' : 'bg-white text-[#5A524C] border border-[#F0D5C0]'
            }`}
          >
            Todas ({tasks.length})
          </button>
        </div>

        <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap">
          <div className="relative flex-1 sm:w-48">
            <Search className="w-3.5 h-3.5 absolute left-2.5 top-2.5 text-[#A3968A]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar tarefas..."
              className={`w-full pl-8 pr-3 py-1.5 rounded-xl text-xs border focus:outline-none ${
                isDark ? 'bg-[#323232] border-[#4A4A4A] text-white' : 'bg-white border-[#F0D5C0] text-[#1B1B1B]'
              }`}
            />
          </div>

          <select
            value={filterCategory}
            onChange={(e) => setFilterCategory(e.target.value)}
            className={`px-2.5 py-1.5 rounded-xl text-xs font-semibold border focus:outline-none ${
              isDark ? 'bg-[#323232] border-[#4A4A4A] text-white' : 'bg-white border-[#F0D5C0] text-[#1B1B1B]'
            }`}
          >
            <option value="todas">Todas Categorias</option>
            <option value="rotina">Rotina & Hábitos</option>
            <option value="estudos">Estudos</option>
            <option value="financas">Finanças</option>
            <option value="trabalho">Trabalho / Estágio</option>
          </select>
        </div>
      </div>

      {/* 5. Tasks List (100% Editable & Responsive) */}
      <div className="space-y-2.5">
        {filteredTasks.length === 0 ? (
          <div className={`p-8 text-center rounded-2xl border border-dashed ${
            isDark ? 'border-[#4A4A4A] text-[#A3968A]' : 'border-[#F0D5C0] text-[#8E8277]'
          }`}>
            <CheckCircle2 className="w-10 h-10 mx-auto mb-2 opacity-40 text-[#FC6E20]" />
            <p className="font-bold">Nenhuma tarefa encontrada neste filtro.</p>
            <p className="text-xs mt-1">Clique em "+ Nova Tarefa" ou use o campo rápido acima para adicionar.</p>
          </div>
        ) : (
          filteredTasks.map((task) => {
            const isInlineEditing = inlineEditingId === task.id;

            return (
              <div
                key={task.id}
                className={`p-3.5 rounded-2xl border transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                  task.completed
                    ? isDark 
                      ? 'bg-[#1B1B1B]/40 border-[#4A4A4A]/40 opacity-70' 
                      : 'bg-slate-50 border-[#F0D5C0]/40 opacity-75'
                    : isDark
                      ? 'bg-[#323232] border-[#4A4A4A] hover:border-[#FC6E20]/60 text-white'
                      : 'bg-white border-[#F0D5C0] hover:border-[#FC6E20]/60 text-[#1B1B1B] shadow-xs'
                }`}
              >
                {/* Left: Checkbox & Info */}
                <div className="flex items-start sm:items-center gap-3 flex-1 min-w-0">
                  <button
                    onClick={() => handleToggle(task.id, task.completed)}
                    className={`w-6 h-6 rounded-lg mt-0.5 sm:mt-0 flex items-center justify-center transition-colors cursor-pointer border shrink-0 ${
                      task.completed
                        ? 'bg-[#FC6E20] text-white border-[#FC6E20]'
                        : isDark
                          ? 'border-[#4A4A4A] hover:border-[#FC6E20] text-transparent'
                          : 'border-slate-300 hover:border-[#FC6E20] text-transparent'
                    }`}
                    title={task.completed ? 'Marcar como não concluída' : 'Marcar como concluída'}
                  >
                    <Check className="w-3.5 h-3.5" />
                  </button>

                  <div className="flex-1 min-w-0">
                    {isInlineEditing ? (
                      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                        <input
                          type="text"
                          value={inlineTitle}
                          onChange={(e) => setInlineTitle(e.target.value)}
                          className={`px-2 py-1 text-xs font-bold rounded-lg border flex-1 ${
                            isDark ? 'bg-[#1B1B1B] border-[#4A4A4A] text-white' : 'bg-white border-slate-300'
                          }`}
                          autoFocus
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') saveInlineEdit(task);
                            if (e.key === 'Escape') setInlineEditingId(null);
                          }}
                        />
                        <div className="flex items-center gap-1.5">
                          <input
                            type="text"
                            value={inlineTime}
                            onChange={(e) => setInlineTime(e.target.value)}
                            placeholder="08:00"
                            className={`w-16 px-1.5 py-1 text-xs font-mono rounded-lg border text-center ${
                              isDark ? 'bg-[#1B1B1B] border-[#4A4A4A] text-white' : 'bg-white border-slate-300'
                            }`}
                          />
                          <input
                            type="number"
                            value={inlineMinutes}
                            onChange={(e) => setInlineMinutes(Number(e.target.value))}
                            className={`w-14 px-1.5 py-1 text-xs font-mono rounded-lg border text-center ${
                              isDark ? 'bg-[#1B1B1B] border-[#4A4A4A] text-white' : 'bg-white border-slate-300'
                            }`}
                          />
                          <button
                            onClick={() => saveInlineEdit(task)}
                            className="p-1 rounded bg-[#FC6E20] text-white text-xs font-bold"
                            title="Salvar alteração rápida"
                          >
                            <Check className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => setInlineEditingId(null)}
                            className="p-1 rounded text-[#A3968A] hover:text-white"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ) : (
                      <>
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className={`text-sm font-bold ${task.completed ? 'line-through text-slate-400' : ''}`}>
                            {task.title}
                          </span>

                          <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-md ${
                            task.category === 'estudos'
                              ? 'bg-sky-500/15 text-sky-400'
                              : task.category === 'rotina'
                                ? 'bg-emerald-500/15 text-emerald-400'
                                : task.category === 'financas'
                                  ? 'bg-[#FC6E20]/20 text-[#FC6E20]'
                                  : 'bg-purple-500/15 text-purple-400'
                          }`}>
                            {task.category}
                          </span>

                          {task.priority === 'alta' && (
                            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-rose-500/20 text-rose-400">
                              Alta
                            </span>
                          )}

                          {task.commuteType && (
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-[#FC6E20]/15 text-[#FC6E20] flex items-center gap-1">
                              <Bus className="w-2.5 h-2.5" />
                              <span>Deslocamento</span>
                            </span>
                          )}
                        </div>

                        {task.notes && (
                          <p className={`text-xs mt-1 ${isDark ? 'text-[#E0D3C7]' : 'text-[#5A524C]'}`}>
                            {task.notes}
                          </p>
                        )}
                      </>
                    )}
                  </div>
                </div>

                {/* Right: Time, Minutes, Edit & Delete Buttons */}
                {!isInlineEditing && (
                  <div className="flex items-center justify-between sm:justify-end gap-2 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-[#4A4A4A]/40">
                    <div className="flex items-center gap-2">
                      {task.time && (
                        <span className={`text-xs font-mono font-semibold ${
                          isDark ? 'text-[#E0D3C7]' : 'text-[#5A524C]'
                        }`}>
                          <Clock className="w-3 h-3 inline mr-1 text-[#FC6E20]" />
                          {task.time}
                        </span>
                      )}
                      {task.estimatedMinutes && (
                        <span className={`text-[11px] font-mono px-2 py-0.5 rounded-md border ${
                          isDark ? 'bg-[#1B1B1B] border-[#4A4A4A] text-[#FFE7D0]' : 'bg-[#FFF8F2] border-[#F0D5C0] text-[#1B1B1B]'
                        }`}>
                          {task.estimatedMinutes}m
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-1">
                      {/* Inline Quick Edit Toggle */}
                      <button
                        onClick={() => startInlineEdit(task)}
                        className={`p-1.5 rounded-lg border transition-colors cursor-pointer text-xs flex items-center gap-1 ${
                          isDark ? 'bg-[#1B1B1B] border-[#4A4A4A] text-[#E0D3C7] hover:text-[#FC6E20]' : 'bg-white border-[#F0D5C0] text-[#5A524C] hover:text-[#FC6E20]'
                        }`}
                        title="Editar rapidamente"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                        <span className="text-[11px] font-semibold hidden md:inline">Editar</span>
                      </button>

                      {/* Full Edit Modal */}
                      <button
                        onClick={() => handleOpenEditModal(task)}
                        className={`p-1.5 rounded-lg border transition-colors cursor-pointer text-xs ${
                          isDark ? 'bg-[#1B1B1B] border-[#4A4A4A] text-[#FC6E20] hover:bg-[#262626]' : 'bg-[#FFF8F2] border-[#F0D5C0] text-[#FC6E20] hover:bg-[#FFE7D0]'
                        }`}
                        title="Edição completa"
                      >
                        ✏️
                      </button>

                      {/* Delete Task */}
                      <button
                        onClick={() => handleDeleteWithConfirm(task.id, task.title)}
                        className="p-1.5 rounded-lg text-rose-400 hover:text-rose-500 hover:bg-rose-500/10 transition-colors cursor-pointer"
                        title="Excluir tarefa"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* 6. Modal: Create OR Edit Task */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs animate-in fade-in duration-150">
          <div className={`w-full max-w-lg rounded-2xl border p-6 shadow-2xl ${
            isDark ? 'bg-[#323232] border-[#4A4A4A] text-white' : 'bg-white border-[#F0D5C0] text-[#1B1B1B]'
          }`}>
            <div className="flex items-center justify-between mb-4 border-b pb-3 border-[#4A4A4A]">
              <h3 className="text-base font-bold flex items-center gap-2">
                {editingTaskId ? (
                  <>
                    <Edit2 className="w-5 h-5 text-[#FC6E20]" />
                    <span>Editar Tarefa da Rotina</span>
                  </>
                ) : (
                  <>
                    <Plus className="w-5 h-5 text-[#FC6E20]" />
                    <span>Nova Atividade da Rotina</span>
                  </>
                )}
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
                  Título da Tarefa *
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Ex: 40 min de Devocional, Exercício de Python, etc..."
                    className={`flex-1 text-sm font-semibold rounded-xl px-3.5 py-2.5 border focus:outline-none ${
                      isDark ? 'bg-[#1B1B1B] border-[#4A4A4A] text-white focus:border-[#FC6E20]' : 'bg-[#FFF8F2] border-[#F0D5C0] text-[#1B1B1B] focus:border-[#FC6E20]'
                    }`}
                    required
                    autoFocus
                  />
                  <VoiceMicButton
                    theme={theme}
                    tooltip="Falar o título da tarefa (pt-BR)"
                    onTranscriptChange={(text) => {
                      setTitle(text);
                    }}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className={`block text-xs font-bold mb-1 ${isDark ? 'text-[#E0D3C7]' : 'text-[#5A524C]'}`}>
                    Categoria
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as TaskCategory)}
                    className={`w-full text-xs font-semibold rounded-xl px-3 py-2 border focus:outline-none ${
                      isDark ? 'bg-[#1B1B1B] border-[#4A4A4A] text-white' : 'bg-white border-[#F0D5C0] text-[#1B1B1B]'
                    }`}
                  >
                    <option value="rotina">Rotina & Hábitos</option>
                    <option value="estudos">Estudos (Facul & Especialização)</option>
                    <option value="financas">Finanças & Renda Extra</option>
                    <option value="trabalho">Trabalho / Estágio</option>
                  </select>
                </div>

                <div>
                  <label className={`block text-xs font-bold mb-1 ${isDark ? 'text-[#E0D3C7]' : 'text-[#5A524C]'}`}>
                    Prioridade
                  </label>
                  <select
                    value={priority}
                    onChange={(e) => setPriority(e.target.value as PriorityLevel)}
                    className={`w-full text-xs font-semibold rounded-xl px-3 py-2 border focus:outline-none ${
                      isDark ? 'bg-[#1B1B1B] border-[#4A4A4A] text-white' : 'bg-white border-[#F0D5C0] text-[#1B1B1B]'
                    }`}
                  >
                    <option value="alta">Alta (Essencial)</option>
                    <option value="media">Média</option>
                    <option value="baixa">Baixa</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className={`block text-xs font-bold mb-1 ${isDark ? 'text-[#E0D3C7]' : 'text-[#5A524C]'}`}>
                    Data
                  </label>
                  <input
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className={`w-full text-xs font-semibold rounded-xl px-3 py-2 border focus:outline-none ${
                      isDark ? 'bg-[#1B1B1B] border-[#4A4A4A] text-white' : 'bg-white border-[#F0D5C0] text-[#1B1B1B]'
                    }`}
                  />
                </div>

                <div>
                  <label className={`block text-xs font-bold mb-1 ${isDark ? 'text-[#E0D3C7]' : 'text-[#5A524C]'}`}>
                    Horário (Opcional)
                  </label>
                  <input
                    type="text"
                    value={time}
                    onChange={(e) => setTime(e.target.value)}
                    placeholder="Ex: 06:20 ou 18:15"
                    className={`w-full text-xs font-semibold rounded-xl px-3 py-2 border focus:outline-none ${
                      isDark ? 'bg-[#1B1B1B] border-[#4A4A4A] text-white' : 'bg-white border-[#F0D5C0] text-[#1B1B1B]'
                    }`}
                  />
                </div>

                <div>
                  <label className={`block text-xs font-bold mb-1 ${isDark ? 'text-[#E0D3C7]' : 'text-[#5A524C]'}`}>
                    Duração Estimada
                  </label>
                  <input
                    type="number"
                    value={estimatedMinutes}
                    onChange={(e) => setEstimatedMinutes(Number(e.target.value))}
                    min={5}
                    step={5}
                    className={`w-full text-xs font-semibold rounded-xl px-3 py-2 border font-mono focus:outline-none ${
                      isDark ? 'bg-[#1B1B1B] border-[#4A4A4A] text-white' : 'bg-white border-[#F0D5C0] text-[#1B1B1B]'
                    }`}
                  />
                </div>
              </div>

              <div>
                <label className={`block text-xs font-bold mb-1 ${isDark ? 'text-[#E0D3C7]' : 'text-[#5A524C]'}`}>
                  Vínculo de Deslocamento
                </label>
                <select
                  value={commuteType || ''}
                  onChange={(e) => setCommuteType(e.target.value ? (e.target.value as any) : undefined)}
                  className={`w-full text-xs font-semibold rounded-xl px-3 py-2 border focus:outline-none ${
                    isDark ? 'bg-[#1B1B1B] border-[#4A4A4A] text-white' : 'bg-white border-[#F0D5C0] text-[#1B1B1B]'
                  }`}
                >
                  <option value="">Nenhum (Tarefa regular em casa/faculdade/estágio)</option>
                  <option value="ida_faculdade">Ida à Faculdade (Ônibus 18h15)</option>
                  <option value="volta_faculdade">Volta da Faculdade (Ônibus 21h30)</option>
                  <option value="transporte_geral">Outro Deslocamento</option>
                </select>
              </div>

              <div>
                <label className={`block text-xs font-bold mb-1 ${isDark ? 'text-[#E0D3C7]' : 'text-[#5A524C]'}`}>
                  Observações / Dicas de Execução
                </label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Ex: Não mexer em redes sociais durante o bloco; focar apenas em 1 script..."
                  className={`w-full text-xs rounded-xl p-3 border focus:outline-none ${
                    isDark ? 'bg-[#1B1B1B] border-[#4A4A4A] text-white' : 'bg-[#FFF8F2] border-[#F0D5C0] text-[#1B1B1B]'
                  }`}
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#4A4A4A]">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className={`px-4 py-2.5 rounded-xl text-xs font-bold border cursor-pointer ${
                    isDark ? 'bg-[#1B1B1B] border-[#4A4A4A] text-[#E0D3C7]' : 'bg-white border-[#F0D5C0] text-[#5A524C]'
                  }`}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl text-xs font-bold bg-[#FC6E20] hover:bg-[#E45B10] text-white shadow-md cursor-pointer flex items-center gap-1.5"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>{editingTaskId ? 'Salvar Alterações' : 'Criar Tarefa'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
