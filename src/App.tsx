import React, { useState, useEffect } from 'react';
import { 
  Header 
} from './components/Header';
import { 
  DashboardView 
} from './components/DashboardView';
import { 
  WeeklyScheduleCalendar 
} from './components/WeeklyScheduleCalendar';
import { 
  TasksView 
} from './components/TasksView';
import { 
  StudiesView 
} from './components/StudiesView';
import { 
  FinancesView 
} from './components/FinancesView';
import { 
  AIChatView 
} from './components/AIChatView';
import { 
  QuickAIAssistantDrawer 
} from './components/QuickAIAssistantDrawer';
import { 
  DailyNotepadModal 
} from './components/DailyNotepadModal';
import { 
  MonthlyCalendarView 
} from './components/MonthlyCalendarView';
import {
  ConnectedDevicesModal
} from './components/ConnectedDevicesModal';
import {
  LiveVoiceModal
} from './components/LiveVoiceModal';
import {
  SheetsSyncConfirmModal
} from './components/SheetsSyncConfirmModal';
import {
  AppearanceStudioDrawer,
  DEFAULT_APPEARANCE_SETTINGS,
  FONT_OPTIONS,
} from './components/AppearanceStudioDrawer';
import {
  getDeviceId,
  getDeviceInfo,
  resolveDeviceModelInfo,
  formatDeviceSerialId,
  mergeRecordsByUpdatedAt,
  pickNewerSection,
  pullFromGoogleSheets,
  pushToGoogleSheets,
  removeDeviceFromGoogleSheets,
  renameDeviceInGoogleSheets,
  type ConnectedDevice,
} from './services/sheetsSyncService.js';
import {
  subscribeAuthState,
  googleSignIn,
} from './services/authService.js';
import { 
  Task, 
  Subject, 
  FinanceGoal, 
  IncomeIdea, 
  ChatMessage, 
  SuggestedAction,
  RecurringCommitment,
  ChatSession,
  MonthlyExpense,
  DailyNote,
  WishlistItem,
  CalendarEvent,
  AppTheme,
  AppearanceSettings
} from './types';
import { 
  INITIAL_TASKS, 
  INITIAL_SUBJECTS, 
  INITIAL_FINANCE_GOALS, 
  INITIAL_INCOME_IDEAS, 
  INITIAL_CHAT_MESSAGES,
  INITIAL_COMMITMENTS,
  INITIAL_EXPENSES,
  INITIAL_DAILY_NOTES,
  INITIAL_WISHLIST_ITEMS,
  INITIAL_CALENDAR_EVENTS,
  DEFAULT_MONTHLY_INCOME
} from './mockData';
import { Bot, CheckCircle, RefreshCw, AlertTriangle } from 'lucide-react';
import { createGoogleTask, getAccessToken } from './services/index.js';
import { useAppAutoUpdate } from './hooks/useAppAutoUpdate';

export default function App() {
  const { isUpdating: isAutoUpdating } = useAppAutoUpdate();

  // Theme state: 'astral' (Nova Paleta Minimalista), 'yellow', 'dark', 'light'
  const [theme, setTheme] = useState<AppTheme>(() => {
    try {
      const previewSeen = localStorage.getItem('applet_palette_preview_v2');
      if (!previewSeen) {
        localStorage.setItem('applet_palette_preview_v2', 'shown');
        localStorage.setItem('applet_theme_mode', 'astral');
        return 'astral';
      }
      const saved = localStorage.getItem('applet_theme_mode');
      if (saved === 'astral' || saved === 'dark' || saved === 'light' || saved === 'yellow') {
        return saved as AppTheme;
      }
      return 'astral';
    } catch {
      return 'astral';
    }
  });

  const [isAppearanceOpen, setIsAppearanceOpen] = useState<boolean>(false);
  const [appearance, setAppearance] = useState<AppearanceSettings>(() => {
    try {
      const saved = localStorage.getItem('applet_appearance_v1');
      if (saved) {
        return { ...DEFAULT_APPEARANCE_SETTINGS, ...JSON.parse(saved) };
      }
    } catch {
      // ignore
    }
    return DEFAULT_APPEARANCE_SETTINGS;
  });

  // Navigation State divided clearly into topics
  const [activeTab, setActiveTab] = useState<'dashboard' | 'schedule' | 'tasks' | 'studies' | 'finances' | 'ai'>('dashboard');
  const [isQuickAIOpen, setIsQuickAIOpen] = useState<boolean>(false);
  const [isLiveVoiceOpen, setIsLiveVoiceOpen] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Real Google Sheets Sync & Local Device Identity ('leivas_device_id')
  const [isDevicesModalOpen, setIsDevicesModalOpen] = useState<boolean>(false);
  const [googleToken, setGoogleToken] = useState<string | null>(null);
  const [registeredDevices, setRegisteredDevices] = useState<ConnectedDevice[]>([]);
  const [isCloudSyncing, setIsCloudSyncing] = useState<boolean>(false);
  const [lastSyncTime, setLastSyncTime] = useState<Date | null>(null);
  const [spreadsheetUrl, setSpreadsheetUrl] = useState<string | null>(null);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [hasPendingSheetChanges, setHasPendingSheetChanges] = useState<boolean>(() => {
    try {
      return localStorage.getItem('leivas_pending_sheet_sync') === 'true';
    } catch {
      return false;
    }
  });
  const [isSheetConfirmOpen, setIsSheetConfirmOpen] = useState<boolean>(false);
  const [isPushingToSheet, setIsPushingToSheet] = useState<boolean>(false);
  const [sectionUpdatedAt, setSectionUpdatedAt] = useState<Record<string, string>>(() => {
    try {
      const saved = localStorage.getItem('leivas_section_updated_at_v1');
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });
  const [deletedRecords, setDeletedRecords] = useState<{
    tasks: Record<string, string>;
    expenses: Record<string, string>;
    wishlist: Record<string, string>;
    goals: Record<string, string>;
    incomeIdeas: Record<string, string>;
    notes: Record<string, string>;
  }>(() => {
    try {
      const saved = localStorage.getItem('leivas_deleted_records_v1');
      if (saved) return JSON.parse(saved);
    } catch {
      // ignore
    }
    return {
      tasks: {},
      expenses: {},
      wishlist: {},
      goals: {},
      incomeIdeas: {},
      notes: {},
    };
  });

  // Persistence in LocalStorage (v6 with isolated per-day commitments)
  const [commitments, setCommitments] = useState<RecurringCommitment[]>(() => {
    try {
      const saved = localStorage.getItem('applet_commitments_v6');
      return saved ? JSON.parse(saved) : INITIAL_COMMITMENTS;
    } catch {
      return INITIAL_COMMITMENTS;
    }
  });

  // Calendário Mensal e Compromissos específicos com feriados nacionais
  const [calendarEvents, setCalendarEvents] = useState<CalendarEvent[]>(() => {
    try {
      const saved = localStorage.getItem('applet_calendar_events_v2');
      return saved ? JSON.parse(saved) : INITIAL_CALENDAR_EVENTS;
    } catch {
      return INITIAL_CALENDAR_EVENTS;
    }
  });

  const [scheduleViewMode, setScheduleViewMode] = useState<'mensal' | 'semanal'>('mensal');

  // Saldo Disponível de Hoje (Editável em tempo real pelo usuário)
  const [availableBalanceToday, setAvailableBalanceToday] = useState<number>(() => {
    try {
      const saved = localStorage.getItem('applet_available_balance_today_v1');
      if (saved) return Number(saved);
      const paid = INITIAL_EXPENSES.filter((e) => e.isPaid).reduce((acc, e) => acc + e.amount, 0);
      return Math.max(0, DEFAULT_MONTHLY_INCOME - paid);
    } catch {
      return 1270;
    }
  });

  const [tasks, setTasks] = useState<Task[]>(() => {
    try {
      const saved = localStorage.getItem('applet_tasks_v3');
      if (saved) return JSON.parse(saved);
      return INITIAL_TASKS;
    } catch {
      return INITIAL_TASKS;
    }
  });

  const [subjects, setSubjects] = useState<Subject[]>(() => {
    try {
      const saved = localStorage.getItem('applet_subjects_v4');
      return saved ? JSON.parse(saved) : INITIAL_SUBJECTS;
    } catch {
      return INITIAL_SUBJECTS;
    }
  });

  const [monthlyIncome, setMonthlyIncome] = useState<number>(() => {
    try {
      const saved = localStorage.getItem('applet_monthly_income_v2');
      return saved ? Number(saved) : DEFAULT_MONTHLY_INCOME;
    } catch {
      return DEFAULT_MONTHLY_INCOME;
    }
  });

  const [monthlyExpenses, setMonthlyExpenses] = useState<MonthlyExpense[]>(() => {
    try {
      const saved = localStorage.getItem('applet_monthly_expenses');
      return saved ? JSON.parse(saved) : INITIAL_EXPENSES;
    } catch {
      return INITIAL_EXPENSES;
    }
  });

  const [wishlistItems, setWishlistItems] = useState<WishlistItem[]>(() => {
    try {
      const saved = localStorage.getItem('applet_wishlist_items_v1');
      return saved ? JSON.parse(saved) : INITIAL_WISHLIST_ITEMS;
    } catch {
      return INITIAL_WISHLIST_ITEMS;
    }
  });

  const [financeGoals, setFinanceGoals] = useState<FinanceGoal[]>(() => {
    try {
      const saved = localStorage.getItem('applet_finance_goals');
      return saved ? JSON.parse(saved) : INITIAL_FINANCE_GOALS;
    } catch {
      return INITIAL_FINANCE_GOALS;
    }
  });

  const [incomeIdeas, setIncomeIdeas] = useState<IncomeIdea[]>(() => {
    try {
      const saved = localStorage.getItem('applet_income_ideas_v2');
      return saved ? JSON.parse(saved) : INITIAL_INCOME_IDEAS;
    } catch {
      return INITIAL_INCOME_IDEAS;
    }
  });

  // Multi-session chat history with automatic localStorage persistence
  const [chatSessions, setChatSessions] = useState<ChatSession[]>(() => {
    try {
      const saved = localStorage.getItem('applet_chat_sessions_v1');
      if (saved) return JSON.parse(saved);

      return [
        {
          id: 'session-main',
          title: 'Rotina, Estudos & Treinos',
          createdAt: 'Hoje',
          updatedAt: new Date().toISOString(),
          messages: INITIAL_CHAT_MESSAGES,
        },
      ];
    } catch {
      return [
        {
          id: 'session-main',
          title: 'Rotina, Estudos & Treinos',
          createdAt: 'Hoje',
          updatedAt: new Date().toISOString(),
          messages: INITIAL_CHAT_MESSAGES,
        },
      ];
    }
  });

  // Daily Notes / Considerações do Dia (Integrado ao Tanjiro)
  const [dailyNotes, setDailyNotes] = useState<DailyNote[]>(() => {
    try {
      const saved = localStorage.getItem('applet_daily_notes_v1');
      return saved ? JSON.parse(saved) : INITIAL_DAILY_NOTES;
    } catch {
      return INITIAL_DAILY_NOTES;
    }
  });

  const [isDailyNotepadOpen, setIsDailyNotepadOpen] = useState<boolean>(false);
  const [notepadSelectedDate, setNotepadSelectedDate] = useState<string>(
    new Date().toISOString().split('T')[0]
  );

  const [activeSessionId, setActiveSessionId] = useState<string>(() => {
    try {
      const saved = localStorage.getItem('applet_active_session_id');
      return saved || 'session-main';
    } catch {
      return 'session-main';
    }
  });

  const [isAILoading, setIsAILoading] = useState<boolean>(false);

  // Sync to LocalStorage
  useEffect(() => {
    localStorage.setItem('applet_daily_notes_v1', JSON.stringify(dailyNotes));
  }, [dailyNotes]);

  // Sync theme to LocalStorage, <html> class (so portals inherit theme CSS) and <meta name="theme-color">
  useEffect(() => {
    localStorage.setItem('applet_theme_mode', theme);
    if (typeof document !== 'undefined') {
      const root = document.documentElement;
      root.classList.remove('theme-astral', 'theme-yellow', 'theme-dark', 'theme-light');
      root.classList.add(`theme-${theme}`);
      const metaThemeColor = document.querySelector('meta[name="theme-color"]');
      if (metaThemeColor) {
        metaThemeColor.setAttribute(
          'content',
          theme === 'astral'
            ? '#0A122A'
            : theme === 'yellow'
            ? '#192230'
            : theme === 'dark'
            ? '#1B1B1B'
            : '#FFF8F2'
        );
      }
    }
  }, [theme]);

  // Sync custom fonts, scale, blue gradient and motion classes to <html>
  useEffect(() => {
    localStorage.setItem('applet_appearance_v1', JSON.stringify(appearance));
    if (typeof document !== 'undefined') {
      const root = document.documentElement;
      const fontMeta = FONT_OPTIONS.find((f) => f.id === appearance.fontFamily) || FONT_OPTIONS[0];
      const rootSize =
        appearance.fontScale === 'compact'
          ? '15px'
          : appearance.fontScale === 'comfortable'
          ? '17px'
          : '16px';

      root.style.setProperty('--app-font-sans', fontMeta.cssFamily);
      root.style.setProperty('--app-root-size', rootSize);
      root.style.setProperty('--astral-grad-start', appearance.gradientStart);
      root.style.setProperty('--astral-grad-end', appearance.gradientEnd);
      root.style.setProperty('--astral-grad-angle', `${appearance.gradientAngle}deg`);
      root.style.setProperty(
        '--astral-gradient',
        `linear-gradient(${appearance.gradientAngle}deg, ${appearance.gradientStart} 0%, ${appearance.gradientEnd} 100%)`
      );

      root.classList.remove('motion-none', 'motion-subtle', 'motion-fluid');
      root.classList.add(`motion-${appearance.motionLevel}`);
    }
  }, [appearance]);

  useEffect(() => {
    localStorage.setItem('applet_monthly_income_v2', monthlyIncome.toString());
  }, [monthlyIncome]);

  useEffect(() => {
    localStorage.setItem('applet_monthly_expenses', JSON.stringify(monthlyExpenses));
  }, [monthlyExpenses]);

  useEffect(() => {
    localStorage.setItem('applet_wishlist_items_v1', JSON.stringify(wishlistItems));
  }, [wishlistItems]);

  useEffect(() => {
    localStorage.setItem('applet_available_balance_today_v1', availableBalanceToday.toString());
  }, [availableBalanceToday]);

  useEffect(() => {
    localStorage.setItem('applet_commitments_v6', JSON.stringify(commitments));
  }, [commitments]);

  useEffect(() => {
    localStorage.setItem('applet_calendar_events_v2', JSON.stringify(calendarEvents));
  }, [calendarEvents]);

  useEffect(() => {
    localStorage.setItem('applet_tasks_v3', JSON.stringify(tasks));
  }, [tasks]);

  useEffect(() => {
    localStorage.setItem('applet_subjects_v4', JSON.stringify(subjects));
  }, [subjects]);

  useEffect(() => {
    localStorage.setItem('applet_finance_goals', JSON.stringify(financeGoals));
  }, [financeGoals]);

  useEffect(() => {
    localStorage.setItem('applet_income_ideas_v2', JSON.stringify(incomeIdeas));
  }, [incomeIdeas]);

  useEffect(() => {
    localStorage.setItem('applet_chat_sessions_v1', JSON.stringify(chatSessions));
  }, [chatSessions]);

  useEffect(() => {
    localStorage.setItem('applet_active_session_id', activeSessionId);
  }, [activeSessionId]);

  useEffect(() => {
    localStorage.setItem('leivas_section_updated_at_v1', JSON.stringify(sectionUpdatedAt));
  }, [sectionUpdatedAt]);

  useEffect(() => {
    localStorage.setItem('leivas_deleted_records_v1', JSON.stringify(deletedRecords));
  }, [deletedRecords]);

  useEffect(() => {
    localStorage.setItem('leivas_pending_sheet_sync', hasPendingSheetChanges ? 'true' : 'false');
  }, [hasPendingSheetChanges]);

  // ============================================================================
  // IDENTIDADE LOCAL REAL (leivas_device_id) & SINCRONIZAÇÃO GOOGLE SHEETS
  // ============================================================================

  // Garante a criação imediata de 'leivas_device_id' (UUID), 'leivas_device_type' e detecção de modelo na inicialização
  useEffect(() => {
    getDeviceId();
    getDeviceInfo();
    void resolveDeviceModelInfo();
  }, []);

  // Ouve o Access Token em memória do Google Workspace OAuth
  useEffect(() => {
    const unsubscribe = subscribeAuthState((_user, token) => {
      setGoogleToken(token);
      if (!token) {
        setRegisteredDevices([]);
      }
    });
    return unsubscribe;
  }, []);

  const markSectionUpdated = (sectionKey: string) => {
    const nowIso = new Date().toISOString();
    setSectionUpdatedAt((prev) => ({ ...prev, [sectionKey]: nowIso }));
    setHasPendingSheetChanges(true);
  };

  const pullSheetsUpdates = async (explicitToken?: string) => {
    const token = explicitToken || googleToken;
    if (!token) return;

    try {
      setIsCloudSyncing(true);
      setSyncError(null);
      const snapshot = await pullFromGoogleSheets(token);
      const localDeviceId = getDeviceId();

      setRegisteredDevices(snapshot.devices);
      setSpreadsheetUrl(snapshot.spreadsheetUrl);
      setLastSyncTime(new Date());

      // Mescla cada coleção determinísticamente comparando o timestamp ISO (updatedAt)
      setTasks((prev) =>
        mergeRecordsByUpdatedAt(prev, snapshot.tasks, snapshot.deletedTasks, deletedRecords.tasks)
      );
      setMonthlyExpenses((prev) =>
        mergeRecordsByUpdatedAt(
          prev,
          snapshot.monthlyExpenses,
          snapshot.deletedExpenses,
          deletedRecords.expenses
        )
      );
      setWishlistItems((prev) =>
        mergeRecordsByUpdatedAt(
          prev,
          snapshot.wishlistItems,
          snapshot.deletedWishlist,
          deletedRecords.wishlist
        )
      );
      setFinanceGoals((prev) =>
        mergeRecordsByUpdatedAt(
          prev,
          snapshot.financeGoals,
          snapshot.deletedGoals,
          deletedRecords.goals
        )
      );
      setIncomeIdeas((prev) =>
        mergeRecordsByUpdatedAt(
          prev,
          snapshot.incomeIdeas,
          snapshot.deletedIncomeIdeas,
          deletedRecords.incomeIdeas
        )
      );
      setDailyNotes((prev) =>
        mergeRecordsByUpdatedAt(prev, snapshot.dailyNotes, snapshot.deletedNotes, deletedRecords.notes)
      );

      if (snapshot.monthlyIncome) {
        const res = pickNewerSection(
          monthlyIncome,
          sectionUpdatedAt.monthlyIncome,
          snapshot.monthlyIncome.value,
          snapshot.monthlyIncome.updatedAt
        );
        if (res.fromRemote) {
          setMonthlyIncome(res.value);
          setSectionUpdatedAt((prev) => ({ ...prev, monthlyIncome: res.updatedAt }));
        }
      }

      if (snapshot.availableBalanceToday) {
        const res = pickNewerSection(
          availableBalanceToday,
          sectionUpdatedAt.availableBalanceToday,
          snapshot.availableBalanceToday.value,
          snapshot.availableBalanceToday.updatedAt
        );
        if (res.fromRemote) {
          setAvailableBalanceToday(res.value);
          setSectionUpdatedAt((prev) => ({ ...prev, availableBalanceToday: res.updatedAt }));
        }
      }

      if (snapshot.commitments) {
        const res = pickNewerSection(
          commitments,
          sectionUpdatedAt.commitments,
          snapshot.commitments.value,
          snapshot.commitments.updatedAt
        );
        if (res.fromRemote) {
          setCommitments(res.value);
          setSectionUpdatedAt((prev) => ({ ...prev, commitments: res.updatedAt }));
        }
      }

      if (snapshot.calendarEvents) {
        const res = pickNewerSection(
          calendarEvents,
          sectionUpdatedAt.calendarEvents,
          snapshot.calendarEvents.value,
          snapshot.calendarEvents.updatedAt
        );
        if (res.fromRemote) {
          setCalendarEvents(res.value);
          setSectionUpdatedAt((prev) => ({ ...prev, calendarEvents: res.updatedAt }));
        }
      }

      if (snapshot.subjects) {
        const res = pickNewerSection(
          subjects,
          sectionUpdatedAt.subjects,
          snapshot.subjects.value,
          snapshot.subjects.updatedAt
        );
        if (res.fromRemote) {
          setSubjects(res.value);
          setSectionUpdatedAt((prev) => ({ ...prev, subjects: res.updatedAt }));
        }
      }

      // Se este aparelho ainda não foi salvo na aba Dispositivos, sinaliza pendência
      const thisDeviceInSheet = snapshot.devices.some((d) => d.id === localDeviceId);
      if (!thisDeviceInSheet) {
        setHasPendingSheetChanges(true);
      }
    } catch (e: any) {
      console.warn('[SheetsSync] Erro ao ler planilha Google Sheets:', e);
      setSyncError(e?.message || 'Erro ao ler dados do Google Sheets.');
    } finally {
      setIsCloudSyncing(false);
    }
  };

  // Leitura automática compartilhada quando autenticado (ao conectar, focar janela e polling)
  useEffect(() => {
    if (!googleToken) return;

    pullSheetsUpdates(googleToken);

    const interval = setInterval(() => {
      pullSheetsUpdates(googleToken);
    }, 20000);

    const onFocusOrVisible = () => {
      if (document.visibilityState === 'visible') {
        pullSheetsUpdates(googleToken);
      }
    };
    window.addEventListener('focus', onFocusOrVisible);
    document.addEventListener('visibilitychange', onFocusOrVisible);

    return () => {
      clearInterval(interval);
      window.removeEventListener('focus', onFocusOrVisible);
      document.removeEventListener('visibilitychange', onFocusOrVisible);
    };
  }, [googleToken]);

  const handleConfirmPushToSheets = async () => {
    if (!googleToken) return;
    setIsPushingToSheet(true);
    setSyncError(null);
    try {
      const result = await pushToGoogleSheets(googleToken, {
        tasks,
        commitments,
        calendarEvents,
        subjects,
        monthlyExpenses,
        wishlistItems,
        financeGoals,
        incomeIdeas,
        dailyNotes,
        monthlyIncome,
        availableBalanceToday,
        sectionUpdatedAt,
        deletedRecords,
      });

      setRegisteredDevices(result.devices);
      setSpreadsheetUrl(result.spreadsheetUrl);
      setLastSyncTime(new Date(result.syncedAt));
      setHasPendingSheetChanges(false);
      setIsSheetConfirmOpen(false);
      showToast('Dados e dispositivo salvos no Google Sheets!');
    } catch (e: any) {
      console.error('[SheetsSync] Erro ao gravar no Google Sheets:', e);
      setSyncError(e?.message || 'Não foi possível salvar no Google Sheets.');
    } finally {
      setIsPushingToSheet(false);
    }
  };

  const handleRemoveRegisteredDevice = async (device: ConnectedDevice) => {
    if (!googleToken) return;
    const updated = await removeDeviceFromGoogleSheets(googleToken, device.id);
    setRegisteredDevices(updated);
    showToast(`Aparelho "${device.name}" removido da planilha.`);
  };

  const handleRenameRegisteredDevice = async (device: ConnectedDevice, newName: string) => {
    if (!googleToken) return;
    try {
      setSyncError(null);
      const updated = await renameDeviceInGoogleSheets(googleToken, device.id, newName);
      setRegisteredDevices(updated);
      setLastSyncTime(new Date());
      showToast(`Aparelho atualizado para "${newName.trim()}" no Google Sheets!`);
    } catch (e: any) {
      console.error('[SheetsSync] Erro ao renomear dispositivo:', e);
      setSyncError(e?.message || 'Não foi possível renomear o dispositivo no Google Sheets.');
      throw e;
    }
  };

  const handleGoogleSignInFromModal = async () => {
    try {
      setSyncError(null);
      const res = await googleSignIn();
      if (res?.accessToken) {
        await pullSheetsUpdates(res.accessToken);
      }
    } catch (e: any) {
      console.error('[GoogleAuth] Erro ao conectar pelo modal:', e);
      setSyncError(e?.message || 'Não foi possível conectar sua Conta Google.');
    }
  };

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const handleToggleTheme = () => {
    setTheme((prev) => {
      if (prev === 'astral') return 'yellow';
      if (prev === 'yellow') return 'dark';
      if (prev === 'dark') return 'light';
      return 'astral';
    });
  };

  const handleSelectTheme = (newTheme: AppTheme) => {
    setTheme(newTheme);
  };

  // Active chat session and its messages
  const activeSession = chatSessions.find((s) => s.id === activeSessionId) || chatSessions[0];
  const currentChatMessages = activeSession ? activeSession.messages : INITIAL_CHAT_MESSAGES;

  // Chat Session Management Handlers
  const handleSelectSession = (sessionId: string) => {
    setActiveSessionId(sessionId);
  };

  const handleCreateNewSession = () => {
    const newId = `session-${Date.now()}`;
    const newSession: ChatSession = {
      id: newId,
      title: 'Nova Conversa',
      createdAt: new Date().toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }),
      updatedAt: new Date().toISOString(),
      messages: INITIAL_CHAT_MESSAGES,
    };
    setChatSessions((prev) => [newSession, ...prev]);
    setActiveSessionId(newId);
    showToast('Nova conversa criada e salva no histórico!');
  };

  const handleDeleteSession = (sessionId: string) => {
    setChatSessions((prev) => {
      const filtered = prev.filter((s) => s.id !== sessionId);
      if (filtered.length === 0) {
        return [
          {
            id: `session-${Date.now()}`,
            title: 'Nova Conversa',
            createdAt: 'Hoje',
            updatedAt: new Date().toISOString(),
            messages: INITIAL_CHAT_MESSAGES,
          },
        ];
      }
      return filtered;
    });

    if (activeSessionId === sessionId) {
      const remaining = chatSessions.filter((s) => s.id !== sessionId);
      if (remaining.length > 0) {
        setActiveSessionId(remaining[0].id);
      }
    }
    showToast('Conversa removida do histórico.');
  };

  // Daily Notepad Handlers
  const handleSaveDailyNote = (note: DailyNote) => {
    const stamped: DailyNote = { ...note, updatedAt: new Date().toISOString() };
    setDailyNotes((prev) => {
      const existingIndex = prev.findIndex((n) => n.id === stamped.id || n.date === stamped.date);
      if (existingIndex >= 0) {
        const updated = [...prev];
        updated[existingIndex] = stamped;
        return updated;
      }
      return [stamped, ...prev];
    });
    setHasPendingSheetChanges(true);
  };

  const handleDeleteDailyNote = (noteId: string) => {
    const nowIso = new Date().toISOString();
    setDailyNotes((prev) => prev.filter((n) => n.id !== noteId));
    setDeletedRecords((prev) => ({ ...prev, notes: { ...prev.notes, [noteId]: nowIso } }));
    setHasPendingSheetChanges(true);
    showToast('Nota removida do Bloco de Notas.');
  };

  const handleOpenDailyNotepad = (date?: string) => {
    if (date) setNotepadSelectedDate(date);
    setIsDailyNotepadOpen(true);
  };

  const handleAskTanjiroFeedback = (noteDate: string, noteContent: string) => {
    setActiveTab('ai');
    handleSendMessage(
      `Tanjiro, por favor analise as considerações que registrei no meu Bloco de Notas Diário para o dia ${noteDate}:\n\n${noteContent}\n\nMe dê sua avaliação estruturada em tópicos: o que funcionou bem, pontos de atenção para amanhã e qual o próximo passo ideal.`
    );
  };

  // Commitment Handlers (Grade Semanal)
  const handleAddCommitment = (newComm: Omit<RecurringCommitment, 'id'>) => {
    const nowIso = new Date().toISOString();
    const comm: RecurringCommitment = {
      ...newComm,
      id: `comm-${Date.now()}`,
      updatedAt: nowIso,
    };
    setCommitments((prev) => [...prev, comm]);
    markSectionUpdated('commitments');
    showToast('Horário adicionado à grade!');
  };

  const handleUpdateCommitment = (updatedComm: RecurringCommitment) => {
    const stamped = { ...updatedComm, updatedAt: new Date().toISOString() };
    setCommitments((prev) =>
      prev.map((c) => (c.id === stamped.id ? stamped : c))
    );
    markSectionUpdated('commitments');
    showToast('Horário atualizado com sucesso!');
  };

  const handleDeleteCommitment = (id: string) => {
    setCommitments((prev) => prev.filter((c) => c.id !== id));
    markSectionUpdated('commitments');
    showToast('Horário removido da grade.');
  };

  // Calendar Event Handlers (Compromissos & Tarefas Importantes Mensais)
  const handleAddCalendarEvent = (newEvent: Omit<CalendarEvent, 'id'>) => {
    const nowIso = new Date().toISOString();
    const event: CalendarEvent = {
      ...newEvent,
      id: `evt-${Date.now()}`,
      updatedAt: nowIso,
    };
    setCalendarEvents((prev) => [...prev, event]);
    markSectionUpdated('calendarEvents');
    showToast(`Compromisso "${event.title}" salvo no calendário!`);
  };

  const handleUpdateCalendarEvent = (updatedEvent: CalendarEvent) => {
    const stamped = { ...updatedEvent, updatedAt: new Date().toISOString() };
    setCalendarEvents((prev) =>
      prev.map((e) => (e.id === stamped.id ? stamped : e))
    );
    markSectionUpdated('calendarEvents');
    showToast(`Compromisso "${stamped.title}" atualizado!`);
  };

  const handleDeleteCalendarEvent = (id: string) => {
    setCalendarEvents((prev) => prev.filter((e) => e.id !== id));
    markSectionUpdated('calendarEvents');
    showToast('Compromisso removido do calendário.');
  };

  // Task Handlers
  const handleAddTask = (newTask: Omit<Task, 'id'>) => {
    const nowIso = new Date().toISOString();
    const task: Task = {
      ...newTask,
      id: `task-${Date.now()}`,
      updatedAt: nowIso,
    };
    setTasks((prev) => [task, ...prev]);
    setHasPendingSheetChanges(true);
    showToast('Tarefa adicionada à rotina!');
  };

  const handleUpdateTask = (updatedTask: Task) => {
    const stamped: Task = { ...updatedTask, updatedAt: new Date().toISOString() };
    setTasks((prev) =>
      prev.map((t) => (t.id === stamped.id ? stamped : t))
    );
    setHasPendingSheetChanges(true);
    showToast(`Tarefa "${stamped.title}" atualizada com sucesso!`);
  };

  const handleToggleTask = (taskId: string) => {
    const nowIso = new Date().toISOString();
    setTasks((prev) =>
      prev.map((t) => {
        if (t.id === taskId) {
          const completed = !t.completed;
          return {
            ...t,
            completed,
            completedAt: completed ? nowIso : undefined,
            updatedAt: nowIso,
          };
        }
        return t;
      })
    );
    setHasPendingSheetChanges(true);
  };

  const handleDeleteTask = (taskId: string) => {
    const nowIso = new Date().toISOString();
    setTasks((prev) => prev.filter((t) => t.id !== taskId));
    setDeletedRecords((prev) => ({ ...prev, tasks: { ...prev.tasks, [taskId]: nowIso } }));
    setHasPendingSheetChanges(true);
    showToast('Tarefa removida.');
  };

  // Study Handlers
  const handleAddSubject = (newSubject: Omit<Subject, 'id'>) => {
    const subject: Subject = {
      ...newSubject,
      id: `subj-${Date.now()}`,
      updatedAt: new Date().toISOString(),
    };
    setSubjects((prev) => [...prev, subject]);
    markSectionUpdated('subjects');
    showToast('Matéria/estudo adicionado com sucesso!');
  };

  const handleUpdateSubject = (updatedSubject: Subject) => {
    const stamped = { ...updatedSubject, updatedAt: new Date().toISOString() };
    setSubjects((prev) =>
      prev.map((s) => (s.id === stamped.id ? stamped : s))
    );
    markSectionUpdated('subjects');
  };

  const handleDeleteSubject = (subjectId: string) => {
    setSubjects((prev) => prev.filter((s) => s.id !== subjectId));
    markSectionUpdated('subjects');
    showToast('Matéria removida.');
  };

  const handleLogStudyTime = (subjectId: string, minutes: number) => {
    const hoursToAdd = Number((minutes / 60).toFixed(2));
    const nowIso = new Date().toISOString();
    setSubjects((prev) =>
      prev.map((s) => {
        if (s.id === subjectId) {
          return {
            ...s,
            hoursLogged: Number((s.hoursLogged + hoursToAdd).toFixed(1)),
            updatedAt: nowIso,
          };
        }
        return s;
      })
    );
    markSectionUpdated('subjects');
    showToast(`+${minutes} minutos de estudo computados!`);
  };

  // Finance Scalars Handlers
  const handleUpdateAvailableBalanceToday = (val: number) => {
    setAvailableBalanceToday(val);
    markSectionUpdated('availableBalanceToday');
  };

  const handleUpdateMonthlyIncome = (val: number) => {
    setMonthlyIncome(val);
    markSectionUpdated('monthlyIncome');
  };

  // Monthly Expense Handlers
  const handleAddExpense = (newExp: Omit<MonthlyExpense, 'id'>) => {
    const exp: MonthlyExpense = {
      ...newExp,
      id: `exp-${Date.now()}`,
      updatedAt: new Date().toISOString(),
    };
    setMonthlyExpenses((prev) => [...prev, exp]);
    setHasPendingSheetChanges(true);
    showToast('Despesa fixa cadastrada!');
  };

  const handleUpdateExpense = (updatedExp: MonthlyExpense) => {
    const stamped = { ...updatedExp, updatedAt: new Date().toISOString() };
    setMonthlyExpenses((prev) =>
      prev.map((e) => (e.id === stamped.id ? stamped : e))
    );
    setHasPendingSheetChanges(true);
    showToast('Despesa atualizada!');
  };

  const handleDeleteExpense = (expenseId: string) => {
    const nowIso = new Date().toISOString();
    setMonthlyExpenses((prev) => prev.filter((e) => e.id !== expenseId));
    setDeletedRecords((prev) => ({ ...prev, expenses: { ...prev.expenses, [expenseId]: nowIso } }));
    setHasPendingSheetChanges(true);
    showToast('Despesa removida.');
  };

  // Wishlist (Carrinho de Compras) Handlers
  const handleAddWishlistItem = (newItem: Omit<WishlistItem, 'id' | 'createdAt'>) => {
    const nowIso = new Date().toISOString();
    const item: WishlistItem = {
      ...newItem,
      id: `wish-${Date.now()}`,
      createdAt: nowIso.split('T')[0],
      updatedAt: nowIso,
    };
    setWishlistItems((prev) => [item, ...prev]);
    setHasPendingSheetChanges(true);
    showToast('Item guardado no carrinho de compras!');
  };

  const handleToggleWishlistItemPurchased = (itemId: string) => {
    const nowIso = new Date().toISOString();
    setWishlistItems((prev) =>
      prev.map((w) => {
        if (w.id === itemId) {
          const isPurchased = !w.isPurchased;
          return {
            ...w,
            isPurchased,
            purchasedAt: isPurchased ? nowIso : undefined,
            updatedAt: nowIso,
          };
        }
        return w;
      })
    );
    setHasPendingSheetChanges(true);
    showToast('Status do item atualizado no carrinho!');
  };

  const handleDeleteWishlistItem = (itemId: string) => {
    const nowIso = new Date().toISOString();
    setWishlistItems((prev) => prev.filter((w) => w.id !== itemId));
    setDeletedRecords((prev) => ({ ...prev, wishlist: { ...prev.wishlist, [itemId]: nowIso } }));
    setHasPendingSheetChanges(true);
    showToast('Item removido do carrinho de compras.');
  };

  const handleUpdateWishlistItem = (updatedItem: WishlistItem) => {
    const stamped = { ...updatedItem, updatedAt: new Date().toISOString() };
    setWishlistItems((prev) =>
      prev.map((w) => (w.id === stamped.id ? stamped : w))
    );
    setHasPendingSheetChanges(true);
    showToast(`Item "${stamped.title}" atualizado no carrinho!`);
  };

  // Finance Handlers
  const handleAddGoal = (newGoal: Omit<FinanceGoal, 'id'>) => {
    const goal: FinanceGoal = {
      ...newGoal,
      id: `goal-${Date.now()}`,
      updatedAt: new Date().toISOString(),
    };
    setFinanceGoals((prev) => [...prev, goal]);
    setHasPendingSheetChanges(true);
    showToast('Meta financeira cadastrada!');
  };

  const handleUpdateGoal = (updatedGoal: FinanceGoal) => {
    const stamped = { ...updatedGoal, updatedAt: new Date().toISOString() };
    setFinanceGoals((prev) =>
      prev.map((g) => (g.id === stamped.id ? stamped : g))
    );
    setHasPendingSheetChanges(true);
  };

  const handleDeleteGoal = (goalId: string) => {
    const nowIso = new Date().toISOString();
    setFinanceGoals((prev) => prev.filter((g) => g.id !== goalId));
    setDeletedRecords((prev) => ({ ...prev, goals: { ...prev.goals, [goalId]: nowIso } }));
    setHasPendingSheetChanges(true);
    showToast('Meta excluída.');
  };

  const handleAddIncomeIdea = (newIdea: Omit<IncomeIdea, 'id'>) => {
    const idea: IncomeIdea = {
      ...newIdea,
      id: `inc-${Date.now()}`,
      updatedAt: new Date().toISOString(),
    };
    setIncomeIdeas((prev) => [...prev, idea]);
    setHasPendingSheetChanges(true);
    showToast('Ideia de renda extra adicionada!');
  };

  const handleUpdateIncomeIdea = (updatedIdea: IncomeIdea) => {
    const stamped = { ...updatedIdea, updatedAt: new Date().toISOString() };
    setIncomeIdeas((prev) =>
      prev.map((i) => (i.id === stamped.id ? stamped : i))
    );
    setHasPendingSheetChanges(true);
  };

  const handleDeleteIncomeIdea = (ideaId: string) => {
    const nowIso = new Date().toISOString();
    setIncomeIdeas((prev) => prev.filter((i) => i.id !== ideaId));
    setDeletedRecords((prev) => ({ ...prev, incomeIdeas: { ...prev.incomeIdeas, [ideaId]: nowIso } }));
    setHasPendingSheetChanges(true);
    showToast('Ideia removida.');
  };

  // AI Chat Handlers
  const handleSendMessage = async (text: string, includeContext = true) => {
    if (!text.trim()) return;

    const userMessage: ChatMessage = {
      id: `msg-${Date.now()}`,
      role: 'user',
      content: text,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    // Update active session with user message
    setChatSessions((prev) =>
      prev.map((sess) => {
        if (sess.id === activeSessionId) {
          const nextTitle =
            sess.title === 'Nova Conversa' && text.length > 0
              ? text.slice(0, 32) + (text.length > 32 ? '...' : '')
              : sess.title;

          return {
            ...sess,
            title: nextTitle,
            updatedAt: new Date().toISOString(),
            messages: [...sess.messages, userMessage],
          };
        }
        return sess;
      })
    );

    setIsAILoading(true);

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          messages: [...currentChatMessages, userMessage].map((m) => ({
            role: m.role,
            content: m.content,
          })),
          context: includeContext
            ? {
                commitments: commitments.map((c) => ({
                  title: c.title,
                  category: c.category,
                  daysOfWeek: c.daysOfWeek,
                  startTime: c.startTime,
                  endTime: c.endTime,
                  subjectName: c.subjectName,
                })),
                monthlyIncome,
                availableBalanceToday,
                monthlyExpenses: monthlyExpenses.map((e) => ({
                  title: e.title,
                  amount: e.amount,
                  category: e.category,
                  isPaid: e.isPaid,
                })),
                tasks: tasks.map((t) => ({
                  title: t.title,
                  category: t.category,
                  priority: t.priority,
                  completed: t.completed,
                  date: t.date,
                })),
                subjects: subjects.map((s) => ({
                  name: s.name,
                  track: s.track,
                  specializationArea: s.specializationArea,
                  status: s.status,
                  progress: s.progress,
                  pendingTopics: s.pendingTopics.filter((tp) => !tp.done).map((tp) => tp.text),
                })),
                financeGoals: financeGoals.map((g) => ({
                  title: g.title,
                  current: g.currentAmount,
                  target: g.targetAmount,
                  type: g.type,
                })),
                extraIncomes: incomeIdeas.map((i) => ({
                  title: i.title,
                  potentialMonthly: i.potentialMonthlyGain,
                  currentMonthly: i.currentMonthlyGain,
                  status: i.status,
                })),
                dailyNotes: dailyNotes.map((n) => ({
                  date: n.date,
                  title: n.title,
                  content: n.content,
                  devotionalNotes: n.devotionalNotes,
                  whatWorked: n.whatWorked,
                  whatToImprove: n.whatToImprove,
                  dayRating: n.dayRating,
                })),
                wishlistItems: wishlistItems.map((w) => ({
                  title: w.title,
                  estimatedPrice: w.estimatedPrice,
                  priority: w.priority,
                  isPurchased: w.isPurchased,
                  linkOrReason: w.linkOrReason,
                })),
                calendarEvents: calendarEvents.map((e) => ({
                  title: e.title,
                  date: e.date,
                  startTime: e.startTime,
                  endTime: e.endTime,
                  category: e.category,
                  priority: e.priority,
                  location: e.location,
                  notes: e.notes,
                })),
              }
            : undefined,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Falha ao comunicar com o assistente.');
      }

      const data = await response.json();

      const assistantMessage: ChatMessage = {
        id: `msg-${Date.now() + 1}`,
        role: 'assistant',
        content: data.reply,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        suggestedActions: data.suggestedActions || [],
      };

      // Append assistant message to active session
      setChatSessions((prev) =>
        prev.map((sess) => {
          if (sess.id === activeSessionId) {
            return {
              ...sess,
              updatedAt: new Date().toISOString(),
              messages: [...sess.messages, assistantMessage],
            };
          }
          return sess;
        })
      );
    } catch (err: any) {
      console.error('Chat error:', err);
      const errorMessage: ChatMessage = {
        id: `msg-${Date.now() + 1}`,
        role: 'assistant',
        content: `Desculpe, ocorreu uma instabilidade ao processar sua resposta. Detalhes: ${err.message}`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };

      setChatSessions((prev) =>
        prev.map((sess) => {
          if (sess.id === activeSessionId) {
            return {
              ...sess,
              updatedAt: new Date().toISOString(),
              messages: [...sess.messages, errorMessage],
            };
          }
          return sess;
        })
      );
    } finally {
      setIsAILoading(false);
    }
  };

  const handleAddSuggestedAction = async (action: SuggestedAction) => {
    handleAddTask({
      title: action.title,
      category: action.category,
      priority: action.priority,
      completed: false,
      date: new Date().toISOString().split('T')[0],
      estimatedMinutes: action.estimatedMinutes,
    });

    try {
      const token = googleToken || (await getAccessToken());
      if (token) {
        await createGoogleTask({
          title: action.title,
          notes: `Prioridade: ${action.priority} | Categoria: ${action.category}\nAdicionado pelo Tanjiro`,
          due: new Date().toISOString().split('T')[0],
        });
        showToast(`Tarefa "${action.title}" adicionada e sincronizada com o Google Tasks!`);
        return;
      }
    } catch (e) {
      console.warn('Sync com Google Tasks pendente:', e);
    }

    showToast(`Tarefa "${action.title}" adicionada às suas tarefas do dia!`);
  };

  const handleClearHistory = () => {
    setChatSessions((prev) =>
      prev.map((sess) => {
        if (sess.id === activeSessionId) {
          return {
            ...sess,
            messages: INITIAL_CHAT_MESSAGES,
          };
        }
        return sess;
      })
    );
    showToast('Conversa redefinida para a saudação inicial.');
  };

  const handleAskAIWithPrompt = (prompt: string) => {
    setActiveTab('ai');
    handleSendMessage(prompt);
  };

  const isAstral = theme === 'astral';
  const isDark = theme === 'dark' || theme === 'yellow' || isAstral;

  return (
    <div className={`relative min-h-screen flex flex-col font-sans transition-colors duration-200 ${
      isAstral
        ? 'theme-astral bg-[#0A122A] text-[#E6E8E6]'
        : theme === 'yellow'
        ? 'theme-yellow bg-[#192230] text-white'
        : theme === 'dark'
        ? 'theme-dark bg-[#1B1B1B] text-white'
        : 'theme-light bg-[#FFF8F2] text-[#1B1B1B]'
    }`}>
      {/* Ambient Astral Gradient Glow */}
      {isAstral && appearance.ambientGlow && (
        <div
          aria-hidden="true"
          className="astral-ambient-layer fixed inset-0 z-0 overflow-hidden"
        />
      )}

      {/* Auto-Update Banner (1s before cache purge & reload) */}
      {isAutoUpdating && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed top-4 left-1/2 -translate-x-1/2 z-[100001] flex items-center gap-2.5 text-xs sm:text-sm font-bold px-4 py-2.5 rounded-2xl shadow-2xl border ${
            isAstral
              ? 'bg-[#24476C] text-[#E6E8E6] border-[#3A6898]'
              : theme === 'yellow'
              ? 'bg-[#ffcd00] text-[#192230] border-[#ffcd00]'
              : 'bg-emerald-600 text-white border-emerald-400'
          }`}
        >
          <RefreshCw className="w-4 h-4 animate-spin shrink-0" />
          <span>Atualizando para a nova versão...</span>
        </div>
      )}

      {/* Toast Notification */}
      {toastMessage && (
        <div className={`fixed top-4 right-4 z-50 flex items-center gap-2 text-xs font-bold px-4 py-2.5 rounded-2xl shadow-xl animate-fade-in border ${
          isAstral
            ? 'bg-[#24476C] text-[#E6E8E6] border-[#3A6898]'
            : theme === 'yellow'
            ? 'bg-[#ffcd00] text-[#192230] border-[#ffcd00]'
            : 'bg-[#FC6E20] text-white border-[#FC6E20]'
        }`}>
          <CheckCircle className="w-4 h-4" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Main App Header with Divided Topics & Theme Switcher */}
      <Header
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        tasks={tasks}
        subjects={subjects}
        financeGoals={financeGoals}
        commitments={commitments}
        onOpenQuickAI={() => setIsQuickAIOpen(true)}
        onOpenDailyNotepad={() => handleOpenDailyNotepad()}
        onOpenDevicesModal={() => setIsDevicesModalOpen(true)}
        isSheetsConnected={Boolean(googleToken)}
        hasPendingSheetChanges={hasPendingSheetChanges}
        theme={theme}
        onToggleTheme={handleToggleTheme}
        onSelectTheme={handleSelectTheme}
        onOpenAppearance={() => setIsAppearanceOpen(true)}
      />

      {/* Main Content Area */}
      <main className="relative z-10 flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {syncError && (
          <div
            role="alert"
            className={`mb-4 px-4 py-3 rounded-2xl border flex flex-wrap items-center justify-between gap-3 text-xs ${
              isDark
                ? 'bg-rose-500/15 border-rose-500/40 text-rose-200'
                : 'bg-rose-50 border-rose-300 text-rose-900'
            }`}
          >
            <div className="flex items-start gap-2 min-w-0 flex-1">
              <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold">Erro na integração Google / Sheets:</p>
                <p className="opacity-90 break-words">{syncError}</p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                onClick={handleGoogleSignInFromModal}
                className="px-3 py-1.5 rounded-xl bg-[#FC6E20] hover:bg-[#E45B10] text-white font-bold cursor-pointer"
              >
                Reconectar Google
              </button>
              <button
                onClick={() => setIsDevicesModalOpen(true)}
                className="px-3 py-1.5 rounded-xl border border-rose-400/50 hover:bg-rose-500/20 font-bold cursor-pointer"
              >
                Ver Dispositivos / Sheets
              </button>
              <button
                onClick={() => setSyncError(null)}
                className="px-2 py-1.5 text-[11px] underline opacity-80 cursor-pointer"
              >
                Fechar
              </button>
            </div>
          </div>
        )}

        {googleToken && hasPendingSheetChanges && (
          <div
            className={`mb-4 px-4 py-2.5 rounded-2xl border flex flex-wrap items-center justify-between gap-2 text-xs ${
              isDark
                ? 'bg-emerald-500/10 border-emerald-500/35 text-emerald-200'
                : 'bg-emerald-50 border-emerald-300 text-emerald-900'
            }`}
          >
            <span>
              Você tem alterações locais (ou este aparelho ainda não foi salvo) prontas para enviar à planilha compartilhada do Google Sheets.
            </span>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setIsSheetConfirmOpen(true)}
                className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold cursor-pointer"
              >
                Salvar no Google Sheets
              </button>
            </div>
          </div>
        )}

        {activeTab === 'dashboard' && (
          <DashboardView
            tasks={tasks}
            subjects={subjects}
            financeGoals={financeGoals}
            incomeIdeas={incomeIdeas}
            commitments={commitments}
            monthlyIncome={monthlyIncome}
            monthlyExpenses={monthlyExpenses}
            availableBalanceToday={availableBalanceToday}
            onUpdateAvailableBalanceToday={handleUpdateAvailableBalanceToday}
            dailyNotes={dailyNotes}
            wishlistItems={wishlistItems}
            onOpenDailyNotepad={handleOpenDailyNotepad}
            onOpenDevicesModal={() => setIsDevicesModalOpen(true)}
            onToggleTask={handleToggleTask}
            onAddTask={handleAddTask}
            onUpdateTask={handleUpdateTask}
            onDeleteTask={handleDeleteTask}
            onUpdateSubject={handleUpdateSubject}
            onOpenNewTaskModal={() => setActiveTab('tasks')}
            onNavigateToTab={setActiveTab}
            onAskAIWithPrompt={handleAskAIWithPrompt}
            onLogStudyTime={handleLogStudyTime}
            theme={theme}
          />
        )}

        {activeTab === 'schedule' && (
          <div className="space-y-6">
            {/* View Mode Switcher: Calendário Mensal vs Grade Semanal */}
            <div className={`p-1.5 rounded-2xl border flex items-center justify-between gap-2 max-w-lg mx-auto ${
              isDark ? 'bg-[#323232] border-[#4A4A4A]' : 'bg-[#FFE7D0]/60 border-[#F0D5C0]'
            }`}>
              <button
                onClick={() => setScheduleViewMode('mensal')}
                className={`flex-1 flex items-center justify-center gap-2 py-2 px-4 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                  scheduleViewMode === 'mensal'
                    ? 'bg-[#FC6E20] text-white shadow-sm'
                    : isDark
                      ? 'text-[#FFE7D0] hover:text-white'
                      : 'text-[#1B1B1B] hover:text-[#FC6E20]'
                }`}
              >
                <span>📅 Calendário Mensal & Feriados</span>
              </button>
              <button
                onClick={() => setScheduleViewMode('semanal')}
                className={`flex-1 flex items-center justify-center gap-2 py-2 px-4 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                  scheduleViewMode === 'semanal'
                    ? 'bg-[#FC6E20] text-white shadow-sm'
                    : isDark
                      ? 'text-[#FFE7D0] hover:text-white'
                      : 'text-[#1B1B1B] hover:text-[#FC6E20]'
                }`}
              >
                <span>⏱️ Grade Semanal Fixa</span>
              </button>
            </div>

            {scheduleViewMode === 'mensal' ? (
              <MonthlyCalendarView
                calendarEvents={calendarEvents}
                onAddCalendarEvent={handleAddCalendarEvent}
                onUpdateCalendarEvent={handleUpdateCalendarEvent}
                onDeleteCalendarEvent={handleDeleteCalendarEvent}
                tasks={tasks}
                onToggleTask={handleToggleTask}
                commitments={commitments}
                onAskAIWithPrompt={handleAskAIWithPrompt}
                theme={theme}
              />
            ) : (
              <WeeklyScheduleCalendar
                commitments={commitments}
                onAddCommitment={handleAddCommitment}
                onUpdateCommitment={handleUpdateCommitment}
                onDeleteCommitment={handleDeleteCommitment}
                subjects={subjects}
                onAskAIWithPrompt={handleAskAIWithPrompt}
                theme={theme}
              />
            )}
          </div>
        )}

        {activeTab === 'tasks' && (
          <TasksView
            tasks={tasks}
            onToggleTask={handleToggleTask}
            onAddTask={handleAddTask}
            onUpdateTask={handleUpdateTask}
            onDeleteTask={handleDeleteTask}
            onAskAIWithPrompt={handleAskAIWithPrompt}
            theme={theme}
          />
        )}

        {activeTab === 'studies' && (
          <StudiesView
            subjects={subjects}
            onAddSubject={handleAddSubject}
            onUpdateSubject={handleUpdateSubject}
            onDeleteSubject={handleDeleteSubject}
            onAskAIWithPrompt={handleAskAIWithPrompt}
            onLogStudyTime={handleLogStudyTime}
            theme={theme}
          />
        )}

        {activeTab === 'finances' && (
          <FinancesView
            monthlyIncome={monthlyIncome}
            onUpdateMonthlyIncome={handleUpdateMonthlyIncome}
            monthlyExpenses={monthlyExpenses}
            availableBalanceToday={availableBalanceToday}
            onUpdateAvailableBalanceToday={handleUpdateAvailableBalanceToday}
            onAddExpense={handleAddExpense}
            onUpdateExpense={handleUpdateExpense}
            onDeleteExpense={handleDeleteExpense}
            financeGoals={financeGoals}
            incomeIdeas={incomeIdeas}
            onAddGoal={handleAddGoal}
            onUpdateGoal={handleUpdateGoal}
            onDeleteGoal={handleDeleteGoal}
            onAddIncomeIdea={handleAddIncomeIdea}
            onUpdateIncomeIdea={handleUpdateIncomeIdea}
            onDeleteIncomeIdea={handleDeleteIncomeIdea}
            wishlistItems={wishlistItems}
            onAddWishlistItem={handleAddWishlistItem}
            onUpdateWishlistItem={handleUpdateWishlistItem}
            onToggleWishlistItemPurchased={handleToggleWishlistItemPurchased}
            onDeleteWishlistItem={handleDeleteWishlistItem}
            onAskAIWithPrompt={handleAskAIWithPrompt}
            theme={theme}
          />
        )}

        {activeTab === 'ai' && (
          <AIChatView
            sessions={chatSessions}
            activeSessionId={activeSessionId}
            onSelectSession={handleSelectSession}
            onCreateNewSession={handleCreateNewSession}
            onDeleteSession={handleDeleteSession}
            messages={currentChatMessages}
            onSendMessage={handleSendMessage}
            isLoading={isAILoading}
            onAddSuggestedAction={handleAddSuggestedAction}
            onClearHistory={handleClearHistory}
            tasks={tasks}
            subjects={subjects}
            financeGoals={financeGoals}
            incomeIdeas={incomeIdeas}
            dailyNotes={dailyNotes}
            onOpenDailyNotepad={handleOpenDailyNotepad}
            onOpenLiveVoice={() => setIsLiveVoiceOpen(true)}
            theme={theme}
          />
        )}
      </main>

      {/* Floating Quick AI Button */}
      {activeTab !== 'ai' && (
        <button
          onClick={() => setIsQuickAIOpen(true)}
          className={`fixed bottom-6 right-6 z-40 p-3.5 rounded-2xl shadow-xl hover:scale-105 transition-all flex items-center gap-2 font-bold cursor-pointer border ${
            isAstral
              ? 'bg-[#24476C] hover:bg-[#2E5885] text-[#E6E8E6] border-[#3A6898]'
              : isDark 
              ? 'bg-[#27e9b5] hover:bg-[#20cf9f] text-[#051824] border-transparent shadow-[#27e9b5]/25' 
              : 'bg-[#0d9488] hover:bg-[#0f766e] text-white border-transparent shadow-[#0d9488]/25'
          }`}
          title="Falar com Tanjiro (Assistente do Leivas)"
        >
          <Bot className="w-5 h-5" />
          <span className="text-xs font-bold hidden sm:inline">Tanjiro IA</span>
        </button>
      )}

      {/* Quick AI Drawer */}
      <QuickAIAssistantDrawer
        isOpen={isQuickAIOpen}
        onClose={() => setIsQuickAIOpen(false)}
        onNavigateToFullChat={() => setActiveTab('ai')}
        onOpenLiveVoice={() => setIsLiveVoiceOpen(true)}
        messages={currentChatMessages}
        onSendMessage={handleSendMessage}
        isLoading={isAILoading}
        onAddSuggestedAction={handleAddSuggestedAction}
        theme={theme}
      />

      {/* Integrated Daily Notepad Modal */}
      <DailyNotepadModal
        isOpen={isDailyNotepadOpen}
        onClose={() => setIsDailyNotepadOpen(false)}
        dailyNotes={dailyNotes}
        onSaveNote={handleSaveDailyNote}
        onDeleteNote={handleDeleteDailyNote}
        onAskTanjiroFeedback={handleAskTanjiroFeedback}
        theme={theme}
        initialDate={notepadSelectedDate}
      />

      {/* Connected Devices & Google Sheets Sync Modal */}
      <ConnectedDevicesModal
        isOpen={isDevicesModalOpen}
        onClose={() => setIsDevicesModalOpen(false)}
        devices={registeredDevices}
        isGoogleConnected={Boolean(googleToken)}
        onGoogleSignIn={handleGoogleSignInFromModal}
        onPullFromSheets={async () => {
          await pullSheetsUpdates();
          showToast('Dados atualizados a partir do Google Sheets!');
        }}
        onRequestPushToSheets={() => setIsSheetConfirmOpen(true)}
        onRemoveDevice={handleRemoveRegisteredDevice}
        onRenameDevice={handleRenameRegisteredDevice}
        isSyncing={isCloudSyncing}
        lastSyncTime={lastSyncTime}
        spreadsheetUrl={spreadsheetUrl}
        hasPendingChanges={hasPendingSheetChanges}
        syncError={syncError}
        theme={theme}
      />

      {/* Confirmação Explícita antes de Gravar no Google Sheets */}
      <SheetsSyncConfirmModal
        isOpen={isSheetConfirmOpen}
        onClose={() => setIsSheetConfirmOpen(false)}
        onConfirm={handleConfirmPushToSheets}
        isSubmitting={isPushingToSheet}
        deviceName={getDeviceInfo().name}
        deviceId={getDeviceId()}
        isNewSpreadsheet={!spreadsheetUrl}
        summaryItems={[
          `Aba Dispositivos: registrar/atualizar "${getDeviceInfo().name}" (ID: ${formatDeviceSerialId(getDeviceId())}) preservando outros aparelhos`,
          `Aba Tarefas: mesclar ${tasks.length} tarefa(s) por updatedAt`,
          `Aba Financas: mesclar ${monthlyExpenses.length} despesa(s), ${financeGoals.length} meta(s), ${incomeIdeas.length} ideia(s) e ${wishlistItems.length} item(ns) do carrinho`,
          `Aba Notas: mesclar ${dailyNotes.length} anotação(ões) diária(s) por updatedAt`,
          `Aba EstadoApp: mesclar ${commitments.length} compromisso(s), ${calendarEvents.length} evento(s) e ${subjects.length} estudo(s)`,
        ]}
        theme={theme}
      />

      {/* Live Voice Conversation Modal (Gemini 3.8 Live API) */}
      <LiveVoiceModal
        isOpen={isLiveVoiceOpen}
        onClose={() => setIsLiveVoiceOpen(false)}
        appContext={{
          tasks: tasks.map((t) => ({
            title: t.title,
            category: t.category,
            priority: t.priority,
            completed: t.completed,
            date: t.date,
          })),
          subjects: subjects.map((s) => ({
            name: s.name,
            track: s.track,
            status: s.status,
            progress: s.progress,
          })),
          commitments: commitments.map((c) => ({
            title: c.title,
            category: c.category,
            daysOfWeek: c.daysOfWeek,
            startTime: c.startTime,
            endTime: c.endTime,
          })),
          monthlyIncome,
          availableBalanceToday,
          financeGoals: financeGoals.map((g) => ({
            title: g.title,
            current: g.currentAmount,
            target: g.targetAmount,
          })),
          dailyNotes: dailyNotes.slice(0, 4).map((n) => ({
            date: n.date,
            title: n.title,
            content: n.content,
            devotionalNotes: n.devotionalNotes,
          })),
        }}
        onAddSuggestedAction={handleAddSuggestedAction}
        theme={theme}
      />

      {/* Live Appearance Customizer Drawer */}
      <AppearanceStudioDrawer
        isOpen={isAppearanceOpen}
        onClose={() => setIsAppearanceOpen(false)}
        theme={theme}
        onSelectTheme={handleSelectTheme}
        appearance={appearance}
        onUpdateAppearance={setAppearance}
        onResetDefaults={() => {
          setTheme('astral');
          setAppearance(DEFAULT_APPEARANCE_SETTINGS);
          showToast('Aparência restaurada para o padrão Astral Minimal.');
        }}
      />
    </div>
  );
}
