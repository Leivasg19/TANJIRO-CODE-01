import React from 'react';
import { 
  CheckCircle2, 
  BookOpen, 
  TrendingUp, 
  Sparkles, 
  Calendar as CalendarIcon,
  Layers,
  ListTodo,
  Bot,
  Smartphone,
  SlidersHorizontal
} from 'lucide-react';
import { Task, Subject, FinanceGoal, RecurringCommitment, AppTheme } from '../types';
import { TanjiroBadge } from './TanjiroBadge';
import { PWAInstallButton } from './PWAInstallButton';
import { GoogleAccountButton } from './GoogleAccountButton';

interface HeaderProps {
  activeTab: 'dashboard' | 'schedule' | 'tasks' | 'studies' | 'finances' | 'ai';
  setActiveTab: (tab: 'dashboard' | 'schedule' | 'tasks' | 'studies' | 'finances' | 'ai') => void;
  tasks: Task[];
  subjects: Subject[];
  financeGoals: FinanceGoal[];
  commitments: RecurringCommitment[];
  onOpenQuickAI: () => void;
  onOpenDailyNotepad?: () => void;
  onOpenDevicesModal?: () => void;
  isSheetsConnected?: boolean;
  hasPendingSheetChanges?: boolean;
  theme: AppTheme;
  onToggleTheme: () => void;
  onSelectTheme?: (theme: AppTheme) => void;
  onOpenAppearance?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  setActiveTab,
  tasks,
  subjects,
  onOpenQuickAI,
  onOpenDailyNotepad,
  onOpenDevicesModal,
  isSheetsConnected = false,
  hasPendingSheetChanges = false,
  theme,
  onToggleTheme,
  onOpenAppearance,
}) => {
  const isAstral = theme === 'astral';
  const isDark = theme === 'dark' || theme === 'yellow' || isAstral;
  const todayStr = new Date().toISOString().split('T')[0];
  const todayTasks = tasks.filter((t) => t.date === todayStr);
  const completedToday = todayTasks.filter((t) => t.completed).length;
  const taskProgress = todayTasks.length > 0 ? Math.round((completedToday / todayTasks.length) * 100) : 0;

  return (
    <header
      className={`sticky top-0 z-30 transition-colors backdrop-blur-md border-b ${
        isAstral
          ? 'bg-[#0A122A]/90 border-[#A8A9AD]/18 text-[#E6E8E6]'
          : isDark
          ? 'bg-[#1B1B1B]/95 border-[#4A4A4A] text-white shadow-md'
          : 'bg-[#FFFFFF]/95 border-[#F0D5C0] text-[#1B1B1B] shadow-xs'
      }`}
    >
      {/* Top Bar with Tanjiro Badge & Actions */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <div className="flex items-center gap-3">
          <TanjiroBadge size="lg" showSubtitle={true} theme={theme} />
        </div>

        {/* Quick KPIs & Action Controls */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 md:pb-0">
          {isAstral ? (
            <div className="hidden xl:flex items-center gap-2.5 px-3 py-1.5 text-xs text-[#A8A9AD] border-r border-[#A8A9AD]/15 mr-1 whitespace-nowrap shrink-0">
              <span>Treino 7h10</span>
              <span aria-hidden="true">·</span>
              <span>Estágio 11h–17h</span>
              <span aria-hidden="true">·</span>
              <span className="text-[#E6E8E6] font-medium">Faculdade 19h</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums text-[#E6E8E6] font-medium">
                {completedToday}/{todayTasks.length} tarefas ({taskProgress}%)
              </span>
            </div>
          ) : (
            <>
              <div
                className={`flex items-center gap-2 border rounded-xl px-3 py-1.5 text-xs whitespace-nowrap shrink-0 ${
                  isDark
                    ? 'bg-[#323232] border-[#4A4A4A] text-[#FFE7D0]'
                    : 'bg-[#FFF8F2] border-[#F0D5C0] text-[#5A524C]'
                }`}
              >
                <CalendarIcon className="w-4 h-4 text-[#FC6E20]" />
                <span>Treino 7:10-8:10</span>
                <span className="opacity-40">•</span>
                <span>Estágio 11h-17h</span>
                <span className="opacity-40">•</span>
                <span className="font-semibold text-[#FC6E20]">Faculdade 19h</span>
              </div>

              <div
                className={`flex items-center gap-2 border rounded-xl px-3 py-1.5 text-xs whitespace-nowrap shrink-0 ${
                  isDark
                    ? 'bg-[#323232] border-[#4A4A4A] text-[#FFE7D0]'
                    : 'bg-[#FFF8F2] border-[#F0D5C0] text-[#5A524C]'
                }`}
              >
                <CheckCircle2 className="w-4 h-4 text-[#FC6E20]" />
                <span>Tarefas:</span>
                <span className="font-semibold tabular-nums text-white dark:text-white">
                  {completedToday}/{todayTasks.length} ({taskProgress}%)
                </span>
              </div>
            </>
          )}

          {/* PWA Install App Button */}
          <PWAInstallButton theme={theme} />

          {/* Bloco de Notas Button */}
          {onOpenDailyNotepad && (
            <button
              onClick={onOpenDailyNotepad}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                isAstral
                  ? 'bg-[#1B1B1B] hover:bg-[#232732] text-[#E6E8E6] border-[#A8A9AD]/20'
                  : isDark
                  ? 'bg-[#323232] hover:bg-[#3D3D3D] text-[#FFE7D0] border-[#4A4A4A] shadow-xs'
                  : 'bg-[#FFF8F2] hover:bg-[#FFE7D0] text-[#1B1B1B] border-[#F0D5C0] shadow-xs'
              }`}
              title="Abrir Bloco de Notas Diário (Considerações do Dia)"
            >
              <BookOpen className={`w-3.5 h-3.5 ${isAstral ? 'text-[#A8A9AD]' : 'text-[#FC6E20]'}`} />
              <span>Notas</span>
            </button>
          )}

          {/* Connected Devices & Google Sheets Sync button */}
          {onOpenDevicesModal && (
            <button
              onClick={onOpenDevicesModal}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                isAstral
                  ? 'bg-[#1B1B1B] hover:bg-[#232732] text-[#E6E8E6] border-[#A8A9AD]/20'
                  : isDark
                  ? 'bg-[#323232] hover:bg-[#3D3D3D] text-[#FFE7D0] border-[#4A4A4A] shadow-xs'
                  : 'bg-[#FFF8F2] hover:bg-[#FFE7D0] text-[#1B1B1B] border-[#F0D5C0] shadow-xs'
              }`}
              title="Gerenciar dispositivos cadastrados e sincronização compartilhada no Google Sheets"
            >
              <Smartphone className={`w-3.5 h-3.5 ${isAstral ? 'text-[#A8A9AD]' : 'text-[#FC6E20]'}`} />
              <span className="inline">Dispositivos</span>
              {isSheetsConnected && hasPendingSheetChanges && (
                <span
                  className={`px-1.5 py-0.5 rounded-md text-[10px] font-bold ${
                    isAstral ? 'bg-[#24476C] text-[#E6E8E6]' : 'bg-amber-500 text-slate-950'
                  }`}
                >
                  Salvar
                </span>
              )}
            </button>
          )}

          {/* Appearance Customizer Button */}
          <button
            type="button"
            onClick={() => (onOpenAppearance ? onOpenAppearance() : onToggleTheme())}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all cursor-pointer whitespace-nowrap shrink-0 ${
              isAstral
                ? 'bg-[#1B1B1B] hover:bg-[#232732] text-[#E6E8E6] border-[#A8A9AD]/20'
                : theme === 'yellow'
                ? 'bg-[#2c2f38] hover:bg-[#353b47] text-[#ffcd00] border-[#3d474e]'
                : isDark
                ? 'bg-[#323232] hover:bg-[#3D3D3D] text-[#FFE7D0] border-[#4A4A4A]'
                : 'bg-[#FFF8F2] hover:bg-[#FFE7D0] text-[#1B1B1B] border-[#F0D5C0]'
            }`}
            title="Personalizar degradê, fontes, tema e animações"
          >
            <SlidersHorizontal className={`w-3.5 h-3.5 ${isAstral ? 'text-[#A8A9AD]' : 'text-[#FC6E20]'}`} />
            <span className="hidden sm:inline">Aparência</span>
          </button>

          {/* Google Account Sign-In / Sync Status Button */}
          <GoogleAccountButton theme={theme} />

          <button
            onClick={onOpenQuickAI}
            className={`flex items-center gap-1.5 font-semibold px-3.5 py-1.5 rounded-xl text-xs transition-all cursor-pointer whitespace-nowrap shrink-0 border ${
              isAstral
                ? 'bg-[#24476C] hover:bg-[#2E5885] text-[#E6E8E6] border-[#3A6898]'
                : 'bg-[#FC6E20] hover:bg-[#E45B10] text-white border-[#FC6E20] shadow-md hover:scale-102'
            }`}
          >
            <Bot className="w-4 h-4" />
            <span>Falar com Tanjiro</span>
          </button>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <nav
          className={`flex space-x-1 border-t overflow-x-auto py-1.5 ${
            isAstral
              ? 'border-[#A8A9AD]/15'
              : isDark
              ? 'border-[#4A4A4A]'
              : 'border-[#F0D5C0]'
          }`}
        >
          <button
            onClick={() => setActiveTab('dashboard')}
            className={`flex items-center gap-2 px-3.5 py-2 text-xs sm:text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'dashboard'
                ? isAstral
                  ? 'bg-[#24476C] text-[#E6E8E6]'
                  : isDark
                  ? 'bg-[#323232] text-[#FC6E20] border-b-2 border-[#FC6E20]'
                  : 'bg-[#FFE7D0] text-[#FC6E20] border-b-2 border-[#FC6E20]'
                : isAstral
                ? 'text-[#A8A9AD] hover:text-[#E6E8E6] hover:bg-[#1B1B1B]'
                : isDark
                ? 'text-[#E0D3C7] hover:text-white hover:bg-[#323232]/50'
                : 'text-[#5A524C] hover:text-[#1B1B1B] hover:bg-[#FFF8F2]'
            }`}
          >
            <Layers className="w-4 h-4" />
            <span>Visão Geral</span>
          </button>

          <button
            onClick={() => setActiveTab('schedule')}
            className={`flex items-center gap-2 px-3.5 py-2 text-xs sm:text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'schedule'
                ? isAstral
                  ? 'bg-[#24476C] text-[#E6E8E6]'
                  : isDark
                  ? 'bg-[#323232] text-[#FC6E20] border-b-2 border-[#FC6E20]'
                  : 'bg-[#FFE7D0] text-[#FC6E20] border-b-2 border-[#FC6E20]'
                : isAstral
                ? 'text-[#A8A9AD] hover:text-[#E6E8E6] hover:bg-[#1B1B1B]'
                : isDark
                ? 'text-[#E0D3C7] hover:text-white hover:bg-[#323232]/50'
                : 'text-[#5A524C] hover:text-[#1B1B1B] hover:bg-[#FFF8F2]'
            }`}
          >
            <CalendarIcon className={`w-4 h-4 ${isAstral ? '' : 'text-[#FC6E20]'}`} />
            <span>Grade & Calendário</span>
            {!isAstral && (
              <span
                className={`ml-1 px-1.5 py-0.5 rounded-full text-[10px] font-semibold ${
                  isDark ? 'bg-[#FC6E20]/20 text-[#FC6E20]' : 'bg-[#FC6E20]/15 text-[#FC6E20]'
                }`}
              >
                Mensal & Semanal
              </span>
            )}
          </button>

          <button
            onClick={() => setActiveTab('tasks')}
            className={`flex items-center gap-2 px-3.5 py-2 text-xs sm:text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'tasks'
                ? isAstral
                  ? 'bg-[#24476C] text-[#E6E8E6]'
                  : isDark
                  ? 'bg-[#323232] text-[#FC6E20] border-b-2 border-[#FC6E20]'
                  : 'bg-[#FFE7D0] text-[#FC6E20] border-b-2 border-[#FC6E20]'
                : isAstral
                ? 'text-[#A8A9AD] hover:text-[#E6E8E6] hover:bg-[#1B1B1B]'
                : isDark
                ? 'text-[#E0D3C7] hover:text-white hover:bg-[#323232]/50'
                : 'text-[#5A524C] hover:text-[#1B1B1B] hover:bg-[#FFF8F2]'
            }`}
          >
            <ListTodo className="w-4 h-4" />
            <span>Tarefas do Dia</span>
            <span
              className={`ml-0.5 text-[11px] tabular-nums ${
                isAstral
                  ? 'opacity-80'
                  : isDark
                  ? 'px-1.5 py-0.5 rounded-full text-[10px] bg-[#1B1B1B] text-[#FFE7D0]'
                  : 'px-1.5 py-0.5 rounded-full text-[10px] bg-[#FFF8F2] text-[#1B1B1B]'
              }`}
            >
              {isAstral
                ? `· ${todayTasks.filter((t) => !t.completed).length}`
                : todayTasks.filter((t) => !t.completed).length}
            </span>
          </button>

          <button
            onClick={() => setActiveTab('studies')}
            className={`flex items-center gap-2 px-3.5 py-2 text-xs sm:text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'studies'
                ? isAstral
                  ? 'bg-[#24476C] text-[#E6E8E6]'
                  : isDark
                  ? 'bg-[#323232] text-[#FC6E20] border-b-2 border-[#FC6E20]'
                  : 'bg-[#FFE7D0] text-[#FC6E20] border-b-2 border-[#FC6E20]'
                : isAstral
                ? 'text-[#A8A9AD] hover:text-[#E6E8E6] hover:bg-[#1B1B1B]'
                : isDark
                ? 'text-[#E0D3C7] hover:text-white hover:bg-[#323232]/50'
                : 'text-[#5A524C] hover:text-[#1B1B1B] hover:bg-[#FFF8F2]'
            }`}
          >
            <BookOpen className="w-4 h-4" />
            <span>Estudos</span>
            <span
              className={`ml-0.5 text-[11px] tabular-nums ${
                isAstral
                  ? 'opacity-80'
                  : isDark
                  ? 'px-1.5 py-0.5 rounded-full text-[10px] bg-[#1B1B1B] text-[#FFE7D0]'
                  : 'px-1.5 py-0.5 rounded-full text-[10px] bg-[#FFF8F2] text-[#1B1B1B]'
              }`}
            >
              {isAstral ? `· ${subjects.length}` : subjects.length}
            </span>
          </button>

          <button
            onClick={() => setActiveTab('finances')}
            className={`flex items-center gap-2 px-3.5 py-2 text-xs sm:text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'finances'
                ? isAstral
                  ? 'bg-[#24476C] text-[#E6E8E6]'
                  : isDark
                  ? 'bg-[#323232] text-[#FC6E20] border-b-2 border-[#FC6E20]'
                  : 'bg-[#FFE7D0] text-[#FC6E20] border-b-2 border-[#FC6E20]'
                : isAstral
                ? 'text-[#A8A9AD] hover:text-[#E6E8E6] hover:bg-[#1B1B1B]'
                : isDark
                ? 'text-[#E0D3C7] hover:text-white hover:bg-[#323232]/50'
                : 'text-[#5A524C] hover:text-[#1B1B1B] hover:bg-[#FFF8F2]'
            }`}
          >
            <TrendingUp className="w-4 h-4" />
            <span>Finanças</span>
            {!isAstral && (
              <span
                className={`ml-1 px-1.5 py-0.5 rounded-full text-[10px] font-semibold ${
                  isDark ? 'bg-[#FC6E20]/20 text-[#FC6E20]' : 'bg-[#FC6E20]/15 text-[#FC6E20]'
                }`}
              >
                +R$ 250-500
              </span>
            )}
          </button>

          <button
            onClick={() => setActiveTab('ai')}
            className={`flex items-center gap-2 px-3.5 py-2 text-xs sm:text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'ai'
                ? isAstral
                  ? 'bg-[#24476C] text-[#E6E8E6]'
                  : isDark
                  ? 'bg-[#323232] text-[#FC6E20] border-b-2 border-[#FC6E20]'
                  : 'bg-[#FFE7D0] text-[#FC6E20] border-b-2 border-[#FC6E20]'
                : isAstral
                ? 'text-[#A8A9AD] hover:text-[#E6E8E6] hover:bg-[#1B1B1B]'
                : isDark
                ? 'text-[#E0D3C7] hover:text-[#FC6E20] hover:bg-[#323232]/50'
                : 'text-[#5A524C] hover:text-[#FC6E20] hover:bg-[#FFF8F2]'
            }`}
          >
            <Sparkles className={`w-4 h-4 ${isAstral ? '' : 'text-[#FC6E20]'}`} />
            <span>Tanjiro IA</span>
          </button>
        </nav>
      </div>
    </header>
  );
};
