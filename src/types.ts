export type TaskCategory = 'rotina' | 'estudos' | 'financas' | 'trabalho' | 'pessoal';
export type PriorityLevel = 'alta' | 'media' | 'baixa';
export type AppTheme = 'light' | 'dark' | 'yellow' | 'astral';
export type AppFontFamily = 'jakarta' | 'outfit' | 'dm-sans' | 'manrope' | 'bricolage';
export type AppFontScale = 'compact' | 'normal' | 'comfortable';
export type AppMotionLevel = 'none' | 'subtle' | 'fluid';
export type BlueGradientPreset = 'astral-deep' | 'midnight-ocean' | 'arctic-aurora' | 'solid-astral' | 'custom';

export interface AppearanceSettings {
  fontFamily: AppFontFamily;
  fontScale: AppFontScale;
  blueGradientPreset: BlueGradientPreset;
  gradientStart: string;
  gradientEnd: string;
  gradientAngle: number;
  motionLevel: AppMotionLevel;
  ambientGlow: boolean;
}

export interface Task {
  id: string;
  title: string;
  category: TaskCategory;
  priority: PriorityLevel;
  completed: boolean;
  date: string; // YYYY-MM-DD
  time?: string;
  estimatedMinutes?: number;
  notes?: string;
  completedAt?: string;
  commuteType?: 'ida_faculdade' | 'volta_faculdade' | 'transporte_geral';
  updatedAt?: string; // ISO 8601
}

export type SubjectTrack = 'faculdade' | 'especializacao';
export type SpecializationArea = 'python' | 'logica_algoritmo' | 'ia' | 'automacoes_prompts' | 'ingles' | 'outro';
export type SubjectStatus = 'atrasada' | 'em_dia' | 'revisao' | 'concluida';

export interface PendingTopic {
  id: string;
  text: string;
  done: boolean;
}

export interface Subject {
  id: string;
  name: string;
  track: SubjectTrack; // 'faculdade' ou 'especializacao'
  specializationArea?: SpecializationArea;
  classDay?: string; // ex: 'Segunda-feira', 'Terça-feira', etc.
  classTime?: string; // ex: '19:00 - 21:30' ou '19:00 - 20:40'
  status: SubjectStatus;
  progress: number; // 0 to 100
  pendingTopics: PendingTopic[];
  examDate?: string;
  hoursLogged: number;
  notes?: string;
  curriculumValue?: string; // Como agrega no currículo profissional/acadêmico
  studyMethod?: string; // Forma recomendada de estudar sem exaustão
  recommendedWeeklyMinutes?: number;
  updatedAt?: string; // ISO 8601
}

export type ExpenseCategory = 'transporte' | 'alimentacao' | 'academia' | 'educacao' | 'moradia' | 'lazer' | 'outros';

export interface MonthlyExpense {
  id: string;
  title: string;
  amount: number;
  category: ExpenseCategory;
  dueDate?: string; // dia do mês ou data
  isPaid: boolean;
  notes?: string;
  updatedAt?: string; // ISO 8601
}

export interface WishlistItem {
  id: string;
  title: string;
  estimatedPrice: number;
  category: 'livro_estudo' | 'tecnologia' | 'produtividade' | 'pessoal' | 'outros';
  priority: 'alta' | 'media' | 'baixa';
  linkOrReason?: string;
  createdAt: string;
  isPurchased: boolean;
  purchasedAt?: string;
  updatedAt?: string; // ISO 8601
}

export type GoalType = 'reserva' | 'renda_mensal' | 'investimento' | 'divida' | 'renda_extra';

export interface FinanceGoal {
  id: string;
  title: string;
  targetAmount: number;
  currentAmount: number;
  type: GoalType;
  monthlyContribution?: number;
  deadline?: string;
  updatedAt?: string; // ISO 8601
}

export type IncomeStatus = 'ideia' | 'em_validacao' | 'executando' | 'lucrando';
export type IncomeCategory = 'marketing_digital' | 'automacao_ia' | 'ciencia_dados' | 'freelance' | 'servico' | 'digital' | 'investimento' | 'produto';

export interface IncomeIdea {
  id: string;
  title: string;
  status: IncomeStatus;
  potentialMonthlyGain: number;
  currentMonthlyGain: number;
  category: IncomeCategory;
  actionSteps: string[];
  estimatedHoursWeek?: number;
  notes?: string;
  updatedAt?: string; // ISO 8601
}

export interface SuggestedAction {
  title: string;
  category: 'rotina' | 'estudos' | 'financas';
  priority: PriorityLevel;
  estimatedMinutes?: number;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  suggestedActions?: SuggestedAction[];
}

export interface ChatSession {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  messages: ChatMessage[];
}

export type CommitmentCategory = 'estagio' | 'faculdade' | 'academia' | 'estudos' | 'rotina' | 'transporte';

export interface RecurringCommitment {
  id: string;
  title: string;
  category: CommitmentCategory;
  daysOfWeek: number[]; // 1 = Seg, 2 = Ter, 3 = Qua, 4 = Qui, 5 = Sex, 6 = Sáb, 0 = Dom
  startTime: string; // "HH:MM"
  endTime: string;   // "HH:MM"
  location?: string;
  notes?: string;
  subjectName?: string;
  updatedAt?: string; // ISO 8601
}

export interface DailyNote {
  id: string;
  date: string; // YYYY-MM-DD
  title?: string;
  content: string; // Considerações gerais e reflexões do dia
  devotionalNotes?: string; // 40 min Devocional, oração e gratidão
  whatWorked?: string; // O que funcionou bem hoje
  whatToImprove?: string; // O que ajustar para amanhã
  dayRating?: number; // Nota do dia (1 a 5)
  tags?: string[];
  updatedAt: string;
}

export type CalendarEventCategory = 'compromisso' | 'tarefa_importante' | 'faculdade' | 'prova' | 'igreja' | 'pessoal' | 'feriado';

export interface CalendarEvent {
  id: string;
  title: string;
  date: string; // YYYY-MM-DD
  startTime?: string; // HH:MM
  endTime?: string;   // HH:MM
  category: CalendarEventCategory;
  priority?: PriorityLevel;
  notes?: string;
  isHoliday?: boolean;
  completed?: boolean;
  location?: string;
  updatedAt?: string; // ISO 8601
}
