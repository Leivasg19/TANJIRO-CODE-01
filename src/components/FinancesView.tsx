import React, { useState } from 'react';
import { 
  TrendingUp, 
  Target, 
  Plus, 
  DollarSign, 
  Lightbulb, 
  Bot, 
  Trash2, 
  X,
  Zap,
  CheckCircle2,
  Clock,
  Briefcase,
  Layers,
  ArrowUpRight,
  ShieldCheck,
  CreditCard,
  Edit2,
  Check,
  ShoppingCart,
  Bookmark,
  Sparkles,
  AlertCircle,
  Coins,
  ArrowDownRight
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { 
  FinanceGoal, 
  IncomeIdea, 
  MonthlyExpense, 
  ExpenseCategory,
  WishlistItem,
  AppTheme
} from '../types';
import { TanjiroBadge } from './TanjiroBadge';

interface FinancesViewProps {
  monthlyIncome: number;
  onUpdateMonthlyIncome: (income: number) => void;
  availableBalanceToday: number;
  onUpdateAvailableBalanceToday: (balance: number) => void;
  monthlyExpenses: MonthlyExpense[];
  onAddExpense: (expense: Omit<MonthlyExpense, 'id'>) => void;
  onUpdateExpense: (expense: MonthlyExpense) => void;
  onDeleteExpense: (expenseId: string) => void;
  financeGoals: FinanceGoal[];
  incomeIdeas: IncomeIdea[];
  onAddGoal: (goal: Omit<FinanceGoal, 'id'>) => void;
  onUpdateGoal: (goal: FinanceGoal) => void;
  onDeleteGoal: (goalId: string) => void;
  onAddIncomeIdea: (idea: Omit<IncomeIdea, 'id'>) => void;
  onUpdateIncomeIdea: (idea: IncomeIdea) => void;
  onDeleteIncomeIdea: (ideaId: string) => void;
  wishlistItems?: WishlistItem[];
  onAddWishlistItem?: (item: Omit<WishlistItem, 'id' | 'createdAt'>) => void;
  onUpdateWishlistItem?: (item: WishlistItem) => void;
  onToggleWishlistItemPurchased?: (itemId: string) => void;
  onDeleteWishlistItem?: (itemId: string) => void;
  onAskAIWithPrompt: (prompt: string) => void;
  theme?: AppTheme;
}

export const FinancesView: React.FC<FinancesViewProps> = ({
  monthlyIncome,
  onUpdateMonthlyIncome,
  availableBalanceToday,
  onUpdateAvailableBalanceToday,
  monthlyExpenses,
  onAddExpense,
  onUpdateExpense,
  onDeleteExpense,
  financeGoals,
  incomeIdeas,
  onAddGoal,
  onUpdateGoal,
  onDeleteGoal,
  onAddIncomeIdea,
  onUpdateIncomeIdea,
  onDeleteIncomeIdea,
  wishlistItems = [],
  onAddWishlistItem,
  onUpdateWishlistItem,
  onToggleWishlistItemPurchased,
  onDeleteWishlistItem,
  onAskAIWithPrompt,
  theme = 'light',
}) => {
  const isDark = theme === 'dark' || theme === 'yellow' || theme === 'astral';

  // Active sub-tab: 'overview' | 'expenses' | 'wishlist' | 'side_hustle'
  const [activeSubTab, setActiveSubTab] = useState<'overview' | 'expenses' | 'wishlist' | 'side_hustle'>('overview');

  // Income edit modal
  const [isEditingIncome, setIsEditingIncome] = useState(false);
  const [incomeInput, setIncomeInput] = useState(monthlyIncome.toString());

  // Direct Available Balance Edit Modal (User can set exact amount for that day)
  const [isEditingAvailableBalance, setIsEditingAvailableBalance] = useState(false);
  const [balanceInput, setBalanceInput] = useState(availableBalanceToday.toString());

  // Fixed Expense modal
  const [isExpenseModalOpen, setIsExpenseModalOpen] = useState(false);
  const [expenseTitle, setExpenseTitle] = useState('');
  const [expenseAmount, setExpenseAmount] = useState<number>(100);
  const [expenseCategory, setExpenseCategory] = useState<ExpenseCategory>('transporte');
  const [expenseDueDate, setExpenseDueDate] = useState('10');
  const [expenseNotes, setExpenseNotes] = useState('');

  // Wishlist modal & editing state
  const [isWishlistModalOpen, setIsWishlistModalOpen] = useState(false);
  const [editingWishlistId, setEditingWishlistId] = useState<string | null>(null);
  const [wishlistTitle, setWishlistTitle] = useState('');
  const [wishlistPrice, setWishlistPrice] = useState<number>(80);
  const [wishlistCategory, setWishlistCategory] = useState<WishlistItem['category']>('livro_estudo');
  const [wishlistPriority, setWishlistPriority] = useState<WishlistItem['priority']>('alta');
  const [wishlistNotes, setWishlistNotes] = useState('');
  const [wishlistFilter, setWishlistFilter] = useState<'todos' | 'livro_estudo' | 'produtividade' | 'tecnologia' | 'pendentes' | 'comprados'>('todos');

  // Presets orientados a estudos e dia a dia
  const WISHLIST_PRESETS = [
    {
      title: 'Livro: Entendendo Algoritmos (Aditya Bhargava)',
      price: 65,
      category: 'livro_estudo' as const,
      priority: 'alta' as const,
      reason: 'Leitura leve e visual para os trajetos de ônibus: estruturas de dados e algoritmos essenciais.',
    },
    {
      title: 'Fone Bluetooth com Cancelamento de Ruído (ANC)',
      price: 179,
      category: 'tecnologia' as const,
      priority: 'alta' as const,
      reason: 'Isola o ruído do ônibus para escutar podcasts técnicos em inglês e focar nos estudos.',
    },
    {
      title: 'Caderno Pontilhado A5 & Canetas para Mapas Mentais de TI',
      price: 38,
      category: 'produtividade' as const,
      priority: 'media' as const,
      reason: 'Resumos manuais rápidos para fixação de Redes e Sistemas Distribuídos sem cansar a vista.',
    },
    {
      title: 'Garrafa Térmica Inox 750ml para Estágio & Academia',
      price: 55,
      category: 'produtividade' as const,
      priority: 'alta' as const,
      reason: 'Água gelada no estágio de 6h e pós-treino matinal, mantendo o dia a dia prático.',
    },
    {
      title: 'Mouse Sem Fio Ergonômico e Silencioso',
      price: 75,
      category: 'produtividade' as const,
      priority: 'media' as const,
      reason: 'Estudos silenciosos à noite e facilidade para levar na mochila da faculdade.',
    },
    {
      title: 'Assinatura App de Inglês / Listening de Repertório',
      price: 160,
      category: 'livro_estudo' as const,
      priority: 'media' as const,
      reason: 'Aproveitar a volta da faculdade (~21:30) para treinar vocabulário e compreensão auditiva.',
    },
  ];

  // Helper metadata para categorias do carrinho
  const getWishlistCategoryMeta = (cat?: WishlistItem['category']) => {
    switch (cat) {
      case 'livro_estudo':
        return {
          label: 'Estudos & Livros',
          badgeClass: isDark ? 'bg-indigo-500/20 text-indigo-300 border-indigo-500/30' : 'bg-indigo-50 text-indigo-700 border-indigo-200',
          icon: '📚',
        };
      case 'produtividade':
        return {
          label: 'Dia a Dia & Produtividade',
          badgeClass: isDark ? 'bg-amber-500/20 text-amber-300 border-amber-500/30' : 'bg-amber-50 text-amber-700 border-amber-200',
          icon: '⏱️',
        };
      case 'tecnologia':
        return {
          label: 'Tecnologia & TI',
          badgeClass: isDark ? 'bg-sky-500/20 text-sky-300 border-sky-500/30' : 'bg-sky-50 text-sky-700 border-sky-200',
          icon: '💻',
        };
      case 'pessoal':
        return {
          label: 'Pessoal & Conforto',
          badgeClass: isDark ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30' : 'bg-emerald-50 text-emerald-700 border-emerald-200',
          icon: '☕',
        };
      case 'outros':
      default:
        return {
          label: 'Outros',
          badgeClass: isDark ? 'bg-purple-500/20 text-purple-300 border-purple-500/30' : 'bg-purple-50 text-purple-700 border-purple-200',
          icon: '📦',
        };
    }
  };

  // Calculations
  const totalExpenses = monthlyExpenses.reduce((acc, e) => acc + e.amount, 0);
  const paidExpenses = monthlyExpenses.filter((e) => e.isPaid).reduce((acc, e) => acc + e.amount, 0);
  const pendingExpenses = totalExpenses - paidExpenses;
  const currentExtraMonthly = incomeIdeas.reduce((acc, i) => acc + i.currentMonthlyGain, 0);

  // Wishlist calculations
  const pendingWishlistItems = wishlistItems.filter((w) => !w.isPurchased);
  const totalWishlistAmount = pendingWishlistItems.reduce((acc, w) => acc + w.estimatedPrice, 0);

  const handleSaveIncome = (e: React.FormEvent) => {
    e.preventDefault();
    const val = parseFloat(incomeInput);
    if (!isNaN(val) && val >= 0) {
      onUpdateMonthlyIncome(val);
      setIsEditingIncome(false);
    }
  };

  const handleSaveAvailableBalance = (e: React.FormEvent) => {
    e.preventDefault();
    const val = parseFloat(balanceInput);
    if (!isNaN(val) && val >= 0) {
      onUpdateAvailableBalanceToday(val);
      setIsEditingAvailableBalance(false);
      confetti({ particleCount: 25, spread: 45, origin: { y: 0.6 } });
    }
  };

  const handleQuickAdjustBalance = (delta: number) => {
    const current = parseFloat(balanceInput) || availableBalanceToday;
    const next = Math.max(0, current + delta);
    setBalanceInput(next.toFixed(2));
  };

  const handleCreateExpense = (e: React.FormEvent) => {
    e.preventDefault();
    if (!expenseTitle.trim()) return;

    onAddExpense({
      title: expenseTitle.trim(),
      amount: Number(expenseAmount),
      category: expenseCategory,
      dueDate: expenseDueDate.trim() || undefined,
      isPaid: false,
      notes: expenseNotes.trim() || undefined,
    });

    setExpenseTitle('');
    setExpenseNotes('');
    setIsExpenseModalOpen(false);
  };

  const handleOpenAddWishlist = () => {
    setEditingWishlistId(null);
    setWishlistTitle('');
    setWishlistPrice(80);
    setWishlistCategory('livro_estudo');
    setWishlistPriority('alta');
    setWishlistNotes('');
    setIsWishlistModalOpen(true);
  };

  const handleOpenEditWishlist = (item: WishlistItem) => {
    setEditingWishlistId(item.id);
    setWishlistTitle(item.title);
    setWishlistPrice(item.estimatedPrice);
    setWishlistCategory(item.category || 'livro_estudo');
    setWishlistPriority(item.priority || 'alta');
    setWishlistNotes(item.linkOrReason || '');
    setIsWishlistModalOpen(true);
  };

  const handleApplyPreset = (preset: typeof WISHLIST_PRESETS[0]) => {
    setEditingWishlistId(null);
    setWishlistTitle(preset.title);
    setWishlistPrice(preset.price);
    setWishlistCategory(preset.category);
    setWishlistPriority(preset.priority);
    setWishlistNotes(preset.reason);
    setIsWishlistModalOpen(true);
  };

  const handleSaveWishlistItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!wishlistTitle.trim()) return;

    if (editingWishlistId) {
      if (onUpdateWishlistItem) {
        const existing = wishlistItems.find((w) => w.id === editingWishlistId);
        if (existing) {
          onUpdateWishlistItem({
            ...existing,
            title: wishlistTitle.trim(),
            estimatedPrice: Number(wishlistPrice),
            category: wishlistCategory,
            priority: wishlistPriority,
            linkOrReason: wishlistNotes.trim() || undefined,
          });
        }
      }
    } else {
      if (onAddWishlistItem) {
        onAddWishlistItem({
          title: wishlistTitle.trim(),
          estimatedPrice: Number(wishlistPrice),
          category: wishlistCategory,
          priority: wishlistPriority,
          linkOrReason: wishlistNotes.trim() || undefined,
          isPurchased: false,
        });
      }
    }

    setWishlistTitle('');
    setWishlistNotes('');
    setWishlistPrice(80);
    setEditingWishlistId(null);
    setIsWishlistModalOpen(false);
  };

  const handleToggleExpensePaid = (expense: MonthlyExpense) => {
    const nextPaid = !expense.isPaid;
    if (nextPaid) {
      confetti({
        particleCount: 25,
        spread: 40,
        origin: { y: 0.7 },
      });
      // Automatically deduct from available balance if desired
      onUpdateAvailableBalanceToday(Math.max(0, availableBalanceToday - expense.amount));
    } else {
      // Re-add to available balance if unchecking
      onUpdateAvailableBalanceToday(availableBalanceToday + expense.amount);
    }
    onUpdateExpense({
      ...expense,
      isPaid: nextPaid,
    });
  };

  const handleToggleWishlistPurchased = (item: WishlistItem) => {
    if (!item.isPurchased) {
      confetti({
        particleCount: 35,
        spread: 50,
        origin: { y: 0.6 },
      });
    }
    if (onToggleWishlistItemPurchased) {
      onToggleWishlistItemPurchased(item.id);
    }
  };

  const getCategoryLabel = (category: ExpenseCategory) => {
    switch (category) {
      case 'transporte': return 'Transporte';
      case 'academia': return 'Academia';
      case 'alimentacao': return 'Alimentação';
      case 'educacao': return 'Educação / Estudos';
      case 'moradia': return 'Moradia';
      case 'lazer': return 'Lazer & Pessoal';
      default: return 'Outros';
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Header with Palette #1B1B1B, #323232, #FFE7D0, #FC6E20 */}
      <div className={`flex flex-col sm:flex-row sm:items-center justify-between gap-4 border rounded-2xl p-5 transition-colors ${
        isDark ? 'bg-[#323232] border-[#4A4A4A] text-white' : 'bg-white border-[#F0D5C0] text-[#1B1B1B] shadow-xs'
      }`}>
        <div>
          <div className="flex items-center gap-2">
            <TanjiroBadge size="sm" showSubtitle={false} theme={theme} />
            <h2 className="text-xl font-black flex items-center gap-2">
              <DollarSign className="w-5 h-5 text-[#FC6E20]" />
              <span>Gestão Financeira & Renda</span>
            </h2>
          </div>
          <p className={`text-xs mt-1 ${isDark ? 'text-[#E0D3C7]' : 'text-[#5A524C]'}`}>
            Ajuste seu saldo disponível diretamente para o valor que você tem hoje no bolso, audite contas fixas e ative fontes viáveis de renda extra.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={() => {
              setBalanceInput(availableBalanceToday.toString());
              setIsEditingAvailableBalance(true);
            }}
            className="px-3.5 py-2 rounded-xl text-xs font-bold text-white bg-[#FC6E20] hover:bg-[#E45B10] shadow-md shadow-[#FC6E20]/25 transition-all cursor-pointer flex items-center gap-1.5"
            title="Definir o quanto você realmente tem disponível hoje"
          >
            <Coins className="w-4 h-4" />
            <span>Definir Saldo de Hoje</span>
          </button>

          <button
            onClick={() => {
              setIncomeInput(monthlyIncome.toString());
              setIsEditingIncome(true);
            }}
            className={`px-3 py-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer flex items-center gap-1.5 ${
              isDark 
                ? 'bg-[#1B1B1B] hover:bg-[#262626] text-white border-[#4A4A4A]' 
                : 'bg-[#FFE7D0] hover:bg-[#FBE5D5] text-[#1B1B1B] border-[#F0D5C0]'
            }`}
          >
            <Edit2 className="w-3.5 h-3.5 text-[#FC6E20]" />
            <span>Renda Fixa: R$ {monthlyIncome.toFixed(2)}</span>
          </button>

          <button
            onClick={() => onAskAIWithPrompt(
              `Tanjiro, por favor analise minhas finanças: tenho exatamente R$ ${availableBalanceToday.toFixed(2)} disponíveis hoje, minha renda fixa mensal é de R$ ${monthlyIncome.toFixed(2)} e tenho ${monthlyExpenses.length} contas fixas. Me dê 3 passos práticos para eu preservar esse saldo e ativar a meta de +R$ 250 a 500 de renda extra.`
            )}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer flex items-center gap-1.5 ${
              isDark ? 'bg-[#1B1B1B] hover:bg-[#262626] text-[#FC6E20] border-[#4A4A4A]' : 'bg-[#FFF8F2] hover:bg-[#FFE7D0] text-[#FC6E20] border-[#F0D5C0]'
            }`}
          >
            <Bot className="w-3.5 h-3.5 text-[#FC6E20]" />
            <span>Consultar Tanjiro</span>
          </button>
        </div>
      </div>

      {/* 4 Clean Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Saldo Disponível Hoje (EDITÁVEL EM TEMPO REAL) */}
        <div className={`p-4 rounded-2xl border transition-all relative overflow-hidden ${
          isDark ? 'bg-[#323232] border-[#FC6E20]/60' : 'bg-white border-[#FC6E20]/50 shadow-xs ring-1 ring-[#FC6E20]/30'
        }`}>
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-xs font-black uppercase text-[#FC6E20] flex items-center gap-1">
              <Coins className="w-3.5 h-3.5" />
              <span>Saldo Disponível Hoje</span>
            </span>
            <button
              onClick={() => {
                setBalanceInput(availableBalanceToday.toString());
                setIsEditingAvailableBalance(true);
              }}
              className="p-1 rounded-md bg-[#FC6E20]/15 text-[#FC6E20] hover:bg-[#FC6E20] hover:text-white transition-colors cursor-pointer"
              title="Ajustar saldo disponível de hoje"
            >
              <Edit2 className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="text-2xl font-black font-mono text-[#FC6E20]">
            R$ {availableBalanceToday.toFixed(2)}
          </div>
          <div className="flex items-center justify-between mt-2 pt-2 border-t border-black/10 dark:border-white/10 text-xs">
            <span className={isDark ? 'text-[#E0D3C7]' : 'text-[#5A524C]'}>
              Valor real no bolso/conta
            </span>
            <button
              onClick={() => {
                setBalanceInput(availableBalanceToday.toString());
                setIsEditingAvailableBalance(true);
              }}
              className="font-bold text-[#FC6E20] hover:underline cursor-pointer"
            >
              Editar Agora
            </button>
          </div>
        </div>

        {/* Card 2: Renda Fixa Mensal */}
        <div className={`p-4 rounded-2xl border transition-colors ${
          isDark ? 'bg-[#323232] border-[#4A4A4A]' : 'bg-white border-[#F0D5C0] shadow-xs'
        }`}>
          <div className="flex items-center justify-between mb-1.5">
            <span className={`text-xs font-bold uppercase ${isDark ? 'text-[#E0D3C7]' : 'text-[#5A524C]'}`}>
              Renda Fixa Mensal
            </span>
            <div className={`w-7 h-7 rounded-lg flex items-center justify-center ${
              isDark ? 'bg-[#1B1B1B] text-[#FC6E20]' : 'bg-[#FFE7D0] text-[#FC6E20]'
            }`}>
              <DollarSign className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black font-mono">
            R$ {monthlyIncome.toFixed(2)}
          </div>
          <div className="flex items-center justify-between mt-2 pt-2 border-t border-black/10 dark:border-white/10 text-xs">
            <span className={isDark ? 'text-[#E0D3C7]' : 'text-[#5A524C]'}>Bolsa Estágio</span>
            <button
              onClick={() => {
                setIncomeInput(monthlyIncome.toString());
                setIsEditingIncome(true);
              }}
              className="font-bold text-[#FC6E20] hover:underline cursor-pointer"
            >
              Alterar
            </button>
          </div>
        </div>

        {/* Card 3: Renda Extra Atual (R$ 0,00) */}
        <div className={`p-4 rounded-2xl border transition-colors ${
          isDark ? 'bg-[#323232] border-[#4A4A4A]' : 'bg-white border-[#F0D5C0] shadow-xs'
        }`}>
          <div className="flex items-center justify-between mb-1.5">
            <span className={`text-xs font-bold uppercase ${isDark ? 'text-[#E0D3C7]' : 'text-[#5A524C]'}`}>
              Renda Extra Atual
            </span>
            <div className={`w-7 h-7 rounded-lg flex items-center justify-center ${
              isDark ? 'bg-[#1B1B1B] text-amber-400' : 'bg-amber-100 text-amber-700'
            }`}>
              <Zap className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black font-mono text-amber-500">
            R$ {currentExtraMonthly.toFixed(2)}
          </div>
          <div className="flex items-center justify-between mt-2 pt-2 border-t border-black/10 dark:border-white/10 text-xs">
            <span className={isDark ? 'text-[#E0D3C7]' : 'text-[#5A524C]'}>Meta: +R$ 250 a 500</span>
            <button
              onClick={() => setActiveSubTab('side_hustle')}
              className="font-bold text-[#FC6E20] hover:underline cursor-pointer"
            >
              Ideias Diárias
            </button>
          </div>
        </div>

        {/* Card 4: Carrinho de Compras */}
        <div className={`p-4 rounded-2xl border transition-colors ${
          isDark ? 'bg-[#323232] border-[#4A4A4A]' : 'bg-white border-[#F0D5C0] shadow-xs'
        }`}>
          <div className="flex items-center justify-between mb-1.5">
            <span className={`text-xs font-bold uppercase ${isDark ? 'text-[#E0D3C7]' : 'text-[#5A524C]'}`}>
              Carrinho de Compras
            </span>
            <div className={`w-7 h-7 rounded-lg flex items-center justify-center ${
              isDark ? 'bg-[#1B1B1B] text-sky-400' : 'bg-sky-100 text-sky-700'
            }`}>
              <ShoppingCart className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black font-mono">
            {pendingWishlistItems.length} {pendingWishlistItems.length === 1 ? 'item' : 'itens'}
          </div>
          <div className="flex items-center justify-between mt-2 pt-2 border-t border-black/10 dark:border-white/10 text-xs">
            <span className={isDark ? 'text-[#E0D3C7]' : 'text-[#5A524C]'}>
              Total: R$ {totalWishlistAmount.toFixed(2)}
            </span>
            <button
              onClick={() => setActiveSubTab('wishlist')}
              className="font-bold text-[#FC6E20] hover:underline cursor-pointer"
            >
              Ver Lista
            </button>
          </div>
        </div>
      </div>

      {/* Sub-tab Navigation */}
      <div className={`flex items-center gap-1.5 border-b pb-1 ${
        isDark ? 'border-[#4A4A4A]' : 'border-[#F0D5C0]'
      }`}>
        <button
          onClick={() => setActiveSubTab('overview')}
          className={`px-4 py-2 text-xs font-bold rounded-xl transition-all cursor-pointer flex items-center gap-2 ${
            activeSubTab === 'overview'
              ? 'bg-[#FC6E20] text-white shadow-xs'
              : isDark ? 'text-[#E0D3C7] hover:bg-[#1B1B1B]' : 'text-[#5A524C] hover:bg-[#FFE7D0]'
          }`}
        >
          <Layers className="w-3.5 h-3.5" />
          <span>Visão Geral & Saldo</span>
        </button>

        <button
          onClick={() => setActiveSubTab('expenses')}
          className={`px-4 py-2 text-xs font-bold rounded-xl transition-all cursor-pointer flex items-center gap-2 ${
            activeSubTab === 'expenses'
              ? 'bg-[#FC6E20] text-white shadow-xs'
              : isDark ? 'text-[#E0D3C7] hover:bg-[#1B1B1B]' : 'text-[#5A524C] hover:bg-[#FFE7D0]'
          }`}
        >
          <CreditCard className="w-3.5 h-3.5" />
          <span>Gastos Fixos ({monthlyExpenses.length})</span>
        </button>

        <button
          onClick={() => setActiveSubTab('wishlist')}
          className={`px-4 py-2 text-xs font-bold rounded-xl transition-all cursor-pointer flex items-center gap-2 ${
            activeSubTab === 'wishlist'
              ? 'bg-[#FC6E20] text-white shadow-xs'
              : isDark ? 'text-[#E0D3C7] hover:bg-[#1B1B1B]' : 'text-[#5A524C] hover:bg-[#FFE7D0]'
          }`}
        >
          <ShoppingCart className="w-3.5 h-3.5" />
          <span>Carrinho de Compras ({pendingWishlistItems.length})</span>
        </button>

        <button
          onClick={() => setActiveSubTab('side_hustle')}
          className={`px-4 py-2 text-xs font-bold rounded-xl transition-all cursor-pointer flex items-center gap-2 ${
            activeSubTab === 'side_hustle'
              ? 'bg-[#FC6E20] text-white shadow-xs'
              : isDark ? 'text-[#E0D3C7] hover:bg-[#1B1B1B]' : 'text-[#5A524C] hover:bg-[#FFE7D0]'
          }`}
        >
          <Zap className="w-3.5 h-3.5" />
          <span>Sugestões de Renda Extra</span>
        </button>
      </div>

      {/* SUB-TAB 1: OVERVIEW */}
      {activeSubTab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Column: Lista de Gastos Fixos com Abatimento no Saldo */}
          <div className={`lg:col-span-2 border rounded-2xl p-5 transition-colors ${
            isDark ? 'bg-[#323232] border-[#4A4A4A] text-white' : 'bg-white border-[#F0D5C0] text-[#1B1B1B] shadow-xs'
          }`}>
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-base font-bold flex items-center gap-2">
                  <span>Lista de Gastos Fixos Mensais</span>
                  <span className={`text-xs px-2 py-0.5 rounded-full ${
                    isDark ? 'bg-[#1B1B1B] text-[#FC6E20]' : 'bg-[#FFE7D0] text-[#FC6E20]'
                  }`}>
                    {monthlyExpenses.filter((e) => e.isPaid).length} de {monthlyExpenses.length} pagos
                  </span>
                </h3>
                <p className={`text-xs ${isDark ? 'text-[#E0D3C7]' : 'text-[#5A524C]'}`}>
                  Ao marcar como pago, o valor abate automaticamente do seu saldo disponível de hoje.
                </p>
              </div>
              <button
                onClick={() => setIsExpenseModalOpen(true)}
                className="px-3 py-1.5 rounded-xl text-xs font-bold bg-[#FC6E20] hover:bg-[#E45B10] text-white transition-colors cursor-pointer flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Adicionar</span>
              </button>
            </div>

            <div className="space-y-2">
              {monthlyExpenses.map((exp) => (
                <div
                  key={exp.id}
                  className={`flex items-center justify-between p-3 rounded-xl border transition-all ${
                    exp.isPaid
                      ? isDark ? 'bg-[#1B1B1B]/40 border-[#4A4A4A]/40 opacity-70' : 'bg-slate-50 border-slate-200 opacity-75'
                      : isDark ? 'bg-[#1B1B1B] border-[#4A4A4A] hover:border-[#FC6E20]/50' : 'bg-white border-[#F0D5C0] hover:border-[#FC6E20]/50'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <button
                      onClick={() => handleToggleExpensePaid(exp)}
                      className={`w-6 h-6 rounded-lg flex items-center justify-center transition-colors cursor-pointer border ${
                        exp.isPaid
                          ? 'bg-[#FC6E20] text-white border-[#FC6E20]'
                          : isDark ? 'border-[#4A4A4A] hover:border-[#FC6E20] text-transparent' : 'border-slate-300 hover:border-[#FC6E20] text-transparent'
                      }`}
                      title={exp.isPaid ? 'Desmarcar pagamento' : 'Marcar como pago (abater do saldo)'}
                    >
                      <Check className="w-3.5 h-3.5" />
                    </button>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className={`text-sm font-bold ${exp.isPaid ? 'line-through text-slate-400' : ''}`}>
                          {exp.title}
                        </span>
                        <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-md ${
                          isDark ? 'bg-[#323232] text-[#E0D3C7]' : 'bg-[#FFE7D0] text-[#5A524C]'
                        }`}>
                          {getCategoryLabel(exp.category)}
                        </span>
                      </div>
                      {exp.dueDate && (
                        <span className={`text-[11px] flex items-center gap-1 ${isDark ? 'text-[#E0D3C7]' : 'text-[#5A524C]'}`}>
                          <Clock className="w-3 h-3 text-[#FC6E20]" /> Vence dia {exp.dueDate}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <span className="text-sm font-black font-mono">
                      R$ {exp.amount.toFixed(2)}
                    </span>
                    <button
                      onClick={() => onDeleteExpense(exp.id)}
                      className="p-1.5 rounded-lg opacity-60 hover:opacity-100 hover:text-rose-500 transition-colors cursor-pointer"
                      title="Excluir gasto"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-4 pt-3 border-t border-black/10 dark:border-white/10 flex items-center justify-between text-xs font-semibold">
              <span className={isDark ? 'text-[#E0D3C7]' : 'text-[#5A524C]'}>
                Soma de todos os gastos fixos:
              </span>
              <span className="font-mono font-bold text-sm">
                R$ {totalExpenses.toFixed(2)}
              </span>
            </div>
          </div>

          {/* Right Column: Carrinho de Compras & Ideias de Renda */}
          <div className="space-y-6">
            {/* Carrinho de Compras */}
            <div className={`border rounded-2xl p-5 transition-colors ${
              isDark ? 'bg-[#323232] border-[#4A4A4A] text-white' : 'bg-white border-[#F0D5C0] text-[#1B1B1B] shadow-xs'
            }`}>
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <ShoppingCart className="w-4 h-4 text-[#FC6E20]" />
                  <h3 className="text-sm font-bold">Carrinho de Compras</h3>
                </div>
                <button
                  onClick={() => setActiveSubTab('wishlist')}
                  className="text-xs font-bold text-[#FC6E20] hover:underline cursor-pointer"
                >
                  Ver todos ({pendingWishlistItems.length})
                </button>
              </div>

              <div className="space-y-2">
                {pendingWishlistItems.slice(0, 3).map((item) => {
                  const meta = getWishlistCategoryMeta(item.category);
                  return (
                    <div
                      key={item.id}
                      className={`p-2.5 rounded-xl border text-xs flex items-center justify-between transition-colors ${
                        isDark ? 'bg-[#1B1B1B] border-[#4A4A4A]' : 'bg-[#FFF8F2] border-[#F0D5C0]'
                      }`}
                    >
                      <div className="flex-1 min-w-0 pr-2">
                        <div className="font-bold truncate">{item.title}</div>
                        <div className={`text-[10px] flex items-center gap-1.5 mt-0.5 ${isDark ? 'text-[#E0D3C7]' : 'text-[#5A524C]'}`}>
                          <span>{meta.icon}</span>
                          <span>{meta.label}</span>
                          <span>•</span>
                          <span className="font-semibold uppercase text-[#FC6E20]">Prio {item.priority}</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-xs text-[#FC6E20]">
                          R$ {item.estimatedPrice.toFixed(2)}
                        </span>
                        <button
                          onClick={() => handleOpenEditWishlist(item)}
                          className="p-1 rounded-lg hover:bg-[#FC6E20]/15 text-[#FC6E20] transition-colors cursor-pointer"
                          title="Editar item"
                        >
                          <Edit2 className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              <button
                onClick={handleOpenAddWishlist}
                className="w-full mt-3 py-2 rounded-xl text-xs font-bold border border-[#FC6E20] text-[#FC6E20] hover:bg-[#FC6E20] hover:text-white transition-colors cursor-pointer flex items-center justify-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Guardar Item no Carrinho</span>
              </button>
            </div>

            {/* Ideias de Renda Extra */}
            <div className={`border rounded-2xl p-5 transition-colors ${
              isDark ? 'bg-[#323232] border-[#4A4A4A] text-white' : 'bg-white border-[#F0D5C0] text-[#1B1B1B] shadow-xs'
            }`}>
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <Zap className="w-4 h-4 text-[#FC6E20]" />
                  <h3 className="text-sm font-bold">Renda Extra (+R$ 250-500)</h3>
                </div>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-[#FC6E20]/15 text-[#FC6E20]">
                  Viável
                </span>
              </div>

              <div className="space-y-2 mt-3">
                {incomeIdeas.slice(0, 2).map((idea) => (
                  <div
                    key={idea.id}
                    className={`p-2.5 rounded-xl border text-xs ${
                      isDark ? 'bg-[#1B1B1B] border-[#4A4A4A]' : 'bg-[#FFF8F2] border-[#F0D5C0]'
                    }`}
                  >
                    <div className="font-bold flex items-center justify-between">
                      <span className="truncate pr-2">{idea.title}</span>
                      <span className="text-[#FC6E20] font-mono font-bold whitespace-nowrap">
                        +R$ {idea.potentialMonthlyGain}/mês
                      </span>
                    </div>
                  </div>
                ))}
              </div>

              <button
                onClick={() => setActiveSubTab('side_hustle')}
                className="w-full mt-3 py-2 rounded-xl text-xs font-bold bg-[#FC6E20] hover:bg-[#E45B10] text-white transition-colors cursor-pointer flex items-center justify-center gap-1.5"
              >
                <span>Ver Todas as Sugestões</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* SUB-TAB 2: GASTOS FIXOS */}
      {activeSubTab === 'expenses' && (
        <div className={`border rounded-2xl p-6 transition-colors ${
          isDark ? 'bg-[#323232] border-[#4A4A4A] text-white' : 'bg-white border-[#F0D5C0] text-[#1B1B1B] shadow-xs'
        }`}>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
            <div>
              <h3 className="text-lg font-bold flex items-center gap-2">
                <CreditCard className="w-5 h-5 text-[#FC6E20]" />
                <span>Lista Completa de Gastos Fixos</span>
              </h3>
              <p className={`text-xs mt-1 ${isDark ? 'text-[#E0D3C7]' : 'text-[#5A524C]'}`}>
                Gerencie todas as despesas mensais e marque as contas pagas.
              </p>
            </div>
            <button
              onClick={() => setIsExpenseModalOpen(true)}
              className="px-4 py-2 rounded-xl text-xs font-bold bg-[#FC6E20] hover:bg-[#E45B10] text-white transition-colors cursor-pointer flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              <span>Adicionar Gasto Fixo</span>
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className={`border-b ${isDark ? 'border-[#4A4A4A] text-[#E0D3C7]' : 'border-slate-200 text-[#5A524C]'}`}>
                  <th className="py-3 px-4 font-bold">Status</th>
                  <th className="py-3 px-4 font-bold">Descrição da Despesa</th>
                  <th className="py-3 px-4 font-bold">Categoria</th>
                  <th className="py-3 px-4 font-bold">Vencimento</th>
                  <th className="py-3 px-4 font-bold text-right">Valor</th>
                  <th className="py-3 px-4 font-bold text-center">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/10 dark:divide-white/10">
                {monthlyExpenses.map((exp) => (
                  <tr key={exp.id} className={exp.isPaid ? 'opacity-70' : ''}>
                    <td className="py-3 px-4">
                      <button
                        onClick={() => handleToggleExpensePaid(exp)}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg font-bold text-[11px] cursor-pointer transition-colors border ${
                          exp.isPaid
                            ? 'bg-[#FC6E20] text-white border-[#FC6E20]'
                            : isDark ? 'bg-[#1B1B1B] text-amber-400 border-amber-400/40' : 'bg-amber-50 text-amber-700 border-amber-200'
                        }`}
                      >
                        {exp.isPaid ? (
                          <>
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Pago</span>
                          </>
                        ) : (
                          <>
                            <Clock className="w-3.5 h-3.5" />
                            <span>Pendente</span>
                          </>
                        )}
                      </button>
                    </td>
                    <td className="py-3 px-4 font-bold text-sm">
                      <span className={exp.isPaid ? 'line-through text-slate-400' : ''}>{exp.title}</span>
                    </td>
                    <td className="py-3 px-4">
                      <span className={`px-2 py-0.5 rounded text-[11px] ${
                        isDark ? 'bg-[#1B1B1B] text-[#E0D3C7]' : 'bg-[#FFE7D0] text-[#5A524C]'
                      }`}>
                        {getCategoryLabel(exp.category)}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-mono">
                      {exp.dueDate ? `Dia ${exp.dueDate}` : '—'}
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-bold text-sm">
                      R$ {exp.amount.toFixed(2)}
                    </td>
                    <td className="py-3 px-4 text-center">
                      <button
                        onClick={() => onDeleteExpense(exp.id)}
                        className="p-1.5 opacity-60 hover:opacity-100 hover:text-rose-500 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* SUB-TAB 3: CARRINHO DE COMPRAS */}
      {activeSubTab === 'wishlist' && (
        <div className="space-y-6">
          {/* Header & Main Actions */}
          <div className={`border rounded-2xl p-6 transition-colors ${
            isDark ? 'bg-[#323232] border-[#4A4A4A] text-white' : 'bg-white border-[#F0D5C0] text-[#1B1B1B] shadow-xs'
          }`}>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-[#FC6E20]">
                    Finanças • Planejamento & Desejos
                  </span>
                  <span className={`text-[10px] px-2 py-0.5 rounded-md font-semibold ${
                    isDark ? 'bg-[#1B1B1B] text-[#FFE7D0]' : 'bg-[#FFE7D0] text-[#1B1B1B]'
                  }`}>
                    100% Editável
                  </span>
                </div>
                <h3 className="text-lg sm:text-xl font-black mt-1 flex items-center gap-2">
                  <ShoppingCart className="w-5 h-5 text-[#FC6E20]" />
                  <span>Carrinho de Compras & Metas de Aquisição</span>
                </h3>
                <p className={`text-xs mt-1 max-w-2xl ${isDark ? 'text-[#E0D3C7]' : 'text-[#5A524C]'}`}>
                  Guarde livros, materiais de estudo (Python, IA, Inglês) e itens simples para o seu dia a dia (ônibus, estágio, rotina). Edite, organize por prioridade e acompanhe o que já comprou sem estourar o orçamento.
                </p>
              </div>

              <button
                onClick={handleOpenAddWishlist}
                className="px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold bg-[#FC6E20] hover:bg-[#E45B10] text-white transition-all cursor-pointer flex items-center justify-center gap-2 shadow-sm shrink-0"
              >
                <Plus className="w-4 h-4" />
                <span>Guardar Novo Item</span>
              </button>
            </div>

            {/* KPI Summary Cards */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-5 pt-4 border-t border-black/10 dark:border-white/10">
              <div className={`p-3 rounded-xl border ${
                isDark ? 'bg-[#1B1B1B] border-[#4A4A4A]' : 'bg-[#FFF8F2] border-[#F0D5C0]'
              }`}>
                <span className={`text-[10px] font-bold block ${isDark ? 'text-[#E0D3C7]' : 'text-[#5A524C]'}`}>
                  Total Guardado
                </span>
                <span className="text-lg font-black font-mono text-[#FC6E20]">
                  R$ {totalWishlistAmount.toFixed(2)}
                </span>
                <span className={`text-[10px] block mt-0.5 ${isDark ? 'text-[#A3968A]' : 'text-[#8E8277]'}`}>
                  {pendingWishlistItems.length} {pendingWishlistItems.length === 1 ? 'item pendente' : 'itens pendentes'}
                </span>
              </div>

              <div className={`p-3 rounded-xl border ${
                isDark ? 'bg-[#1B1B1B] border-[#4A4A4A]' : 'bg-[#FFF8F2] border-[#F0D5C0]'
              }`}>
                <span className={`text-[10px] font-bold block ${isDark ? 'text-[#E0D3C7]' : 'text-[#5A524C]'}`}>
                  Prioridade Alta
                </span>
                <span className="text-lg font-black font-mono text-amber-500">
                  {wishlistItems.filter((w) => !w.isPurchased && w.priority === 'alta').length}
                </span>
                <span className={`text-[10px] block mt-0.5 ${isDark ? 'text-[#A3968A]' : 'text-[#8E8277]'}`}>
                  Próximos passos
                </span>
              </div>

              <div className={`p-3 rounded-xl border ${
                isDark ? 'bg-[#1B1B1B] border-[#4A4A4A]' : 'bg-[#FFF8F2] border-[#F0D5C0]'
              }`}>
                <span className={`text-[10px] font-bold block ${isDark ? 'text-[#E0D3C7]' : 'text-[#5A524C]'}`}>
                  Já Comprados
                </span>
                <span className="text-lg font-black font-mono text-emerald-500">
                  {wishlistItems.filter((w) => w.isPurchased).length}
                </span>
                <span className={`text-[10px] block mt-0.5 ${isDark ? 'text-[#A3968A]' : 'text-[#8E8277]'}`}>
                  Conquistas realizadas
                </span>
              </div>

              <div className={`p-3 rounded-xl border ${
                isDark ? 'bg-[#1B1B1B] border-[#4A4A4A]' : 'bg-[#FFE7D0] border-[#F0D5C0]'
              }`}>
                <span className={`text-[10px] font-bold block ${isDark ? 'text-[#FC6E20]' : 'text-[#FC6E20]'}`}>
                  Meta com Renda Extra
                </span>
                <span className="text-xs font-bold leading-tight block mt-1">
                  1 projeto extra (~R$ 450)
                </span>
                <span className={`text-[10px] block mt-0.5 ${isDark ? 'text-[#A3968A]' : 'text-[#8E8277]'}`}>
                  Cobre os 3 itens prioritários!
                </span>
              </div>
            </div>
          </div>

          {/* Quick Preset Suggestions for Studies and Daily Life */}
          <div className={`border rounded-2xl p-5 transition-colors ${
            isDark ? 'bg-[#323232] border-[#4A4A4A] text-white' : 'bg-white border-[#F0D5C0] text-[#1B1B1B] shadow-xs'
          }`}>
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#FC6E20]" />
                <h4 className="text-xs font-bold uppercase tracking-wider">
                  Sugestões Rápidas para Estudos & Dia a Dia (1-Clique para Adicionar/Editar)
                </h4>
              </div>
              <span className={`text-[10px] ${isDark ? 'text-[#E0D3C7]' : 'text-[#5A524C]'}`}>
                Toque para preencher
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {WISHLIST_PRESETS.map((preset, idx) => (
                <button
                  key={idx}
                  onClick={() => handleApplyPreset(preset)}
                  className={`text-left p-3 rounded-xl border transition-all cursor-pointer flex items-start justify-between gap-2 group ${
                    isDark 
                      ? 'bg-[#1B1B1B] border-[#4A4A4A] hover:border-[#FC6E20]' 
                      : 'bg-[#FFF8F2] border-[#F0D5C0] hover:border-[#FC6E20]'
                  }`}
                >
                  <div className="flex-1 min-w-0">
                    <div className="text-xs font-bold truncate group-hover:text-[#FC6E20] transition-colors">
                      {preset.title}
                    </div>
                    <div className={`text-[11px] line-clamp-1 mt-0.5 ${isDark ? 'text-[#E0D3C7]' : 'text-[#5A524C]'}`}>
                      {preset.reason}
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="font-mono font-bold text-xs text-[#FC6E20] block">
                      R$ {preset.price.toFixed(2)}
                    </span>
                    <span className="text-[10px] font-bold text-[#FC6E20] opacity-0 group-hover:opacity-100 transition-opacity">
                      + Usar
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Filter Bar */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            <button
              onClick={() => setWishlistFilter('todos')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                wishlistFilter === 'todos'
                  ? 'bg-[#FC6E20] text-white shadow-xs'
                  : isDark ? 'bg-[#323232] text-[#E0D3C7] hover:text-white' : 'bg-white border border-[#F0D5C0] text-[#5A524C]'
              }`}
            >
              Todos ({wishlistItems.length})
            </button>
            <button
              onClick={() => setWishlistFilter('livro_estudo')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap flex items-center gap-1.5 ${
                wishlistFilter === 'livro_estudo'
                  ? 'bg-[#FC6E20] text-white shadow-xs'
                  : isDark ? 'bg-[#323232] text-[#E0D3C7] hover:text-white' : 'bg-white border border-[#F0D5C0] text-[#5A524C]'
              }`}
            >
              <span>📚 Estudos & Livros</span>
              <span>({wishlistItems.filter((w) => w.category === 'livro_estudo').length})</span>
            </button>
            <button
              onClick={() => setWishlistFilter('produtividade')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap flex items-center gap-1.5 ${
                wishlistFilter === 'produtividade'
                  ? 'bg-[#FC6E20] text-white shadow-xs'
                  : isDark ? 'bg-[#323232] text-[#E0D3C7] hover:text-white' : 'bg-white border border-[#F0D5C0] text-[#5A524C]'
              }`}
            >
              <span>⏱️ Dia a Dia & Produtividade</span>
              <span>({wishlistItems.filter((w) => w.category === 'produtividade').length})</span>
            </button>
            <button
              onClick={() => setWishlistFilter('tecnologia')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap flex items-center gap-1.5 ${
                wishlistFilter === 'tecnologia'
                  ? 'bg-[#FC6E20] text-white shadow-xs'
                  : isDark ? 'bg-[#323232] text-[#E0D3C7] hover:text-white' : 'bg-white border border-[#F0D5C0] text-[#5A524C]'
              }`}
            >
              <span>💻 Tecnologia</span>
              <span>({wishlistItems.filter((w) => w.category === 'tecnologia').length})</span>
            </button>
            <button
              onClick={() => setWishlistFilter('pendentes')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                wishlistFilter === 'pendentes'
                  ? 'bg-[#FC6E20] text-white shadow-xs'
                  : isDark ? 'bg-[#323232] text-[#E0D3C7] hover:text-white' : 'bg-white border border-[#F0D5C0] text-[#5A524C]'
              }`}
            >
              ⏳ Pendentes ({pendingWishlistItems.length})
            </button>
            <button
              onClick={() => setWishlistFilter('comprados')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                wishlistFilter === 'comprados'
                  ? 'bg-[#FC6E20] text-white shadow-xs'
                  : isDark ? 'bg-[#323232] text-[#E0D3C7] hover:text-white' : 'bg-white border border-[#F0D5C0] text-[#5A524C]'
              }`}
            >
              ✅ Comprados ({wishlistItems.filter((w) => w.isPurchased).length})
            </button>
          </div>

          {/* Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {wishlistItems
              .filter((item) => {
                if (wishlistFilter === 'todos') return true;
                if (wishlistFilter === 'pendentes') return !item.isPurchased;
                if (wishlistFilter === 'comprados') return item.isPurchased;
                return item.category === wishlistFilter;
              })
              .map((item) => {
                const meta = getWishlistCategoryMeta(item.category);
                return (
                  <div
                    key={item.id}
                    className={`p-4 rounded-2xl border flex flex-col justify-between transition-all ${
                      item.isPurchased
                        ? isDark ? 'bg-[#1B1B1B]/40 opacity-75 border-[#4A4A4A]' : 'bg-slate-50 opacity-75 border-slate-200'
                        : isDark ? 'bg-[#323232] border-[#4A4A4A] hover:border-[#FC6E20]/60' : 'bg-white border-[#F0D5C0] hover:border-[#FC6E20]/60 shadow-xs'
                    }`}
                  >
                    <div>
                      {/* Card Top: Badges and Actions */}
                      <div className="flex items-center justify-between gap-2 mb-3">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md border flex items-center gap-1 ${meta.badgeClass}`}>
                            <span>{meta.icon}</span>
                            <span>{meta.label}</span>
                          </span>

                          <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-md ${
                            item.priority === 'alta'
                              ? 'bg-rose-500/15 text-rose-400 border border-rose-500/20'
                              : item.priority === 'media'
                              ? 'bg-amber-500/15 text-amber-400 border border-amber-500/20'
                              : 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/20'
                          }`}>
                            Prioridade {item.priority}
                          </span>
                        </div>

                        {/* Action buttons: Edit and Delete */}
                        <div className="flex items-center gap-1">
                          <button
                            onClick={() => handleOpenEditWishlist(item)}
                            className="p-1.5 rounded-lg text-[#FC6E20] hover:bg-[#FC6E20]/15 transition-colors cursor-pointer"
                            title="Editar item"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => onDeleteWishlistItem && onDeleteWishlistItem(item.id)}
                            className="p-1.5 rounded-lg opacity-50 hover:opacity-100 hover:text-rose-500 transition-colors cursor-pointer"
                            title="Remover do carrinho"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      {/* Card Title */}
                      <h4 className={`text-sm sm:text-base font-bold ${
                        item.isPurchased ? 'line-through text-slate-400' : ''
                      }`}>
                        {item.title}
                      </h4>

                      {/* Card Notes / Motivo */}
                      {item.linkOrReason && (
                        <div className={`mt-2 p-2 rounded-xl text-xs border ${
                          isDark ? 'bg-[#1B1B1B] border-[#4A4A4A]/50 text-[#E0D3C7]' : 'bg-[#FFF8F2] border-[#F0D5C0]/60 text-[#5A524C]'
                        }`}>
                          <span className="font-semibold text-[#FC6E20] block text-[10px] uppercase">
                            💡 Como vai ajudar:
                          </span>
                          <p className="mt-0.5">{item.linkOrReason}</p>
                        </div>
                      )}
                    </div>

                    {/* Card Footer: Price & Purchase Toggle */}
                    <div className="mt-4 pt-3 border-t border-black/10 dark:border-white/10 flex items-center justify-between gap-3">
                      <div>
                        <span className={`text-[10px] block ${isDark ? 'text-[#E0D3C7]' : 'text-[#5A524C]'}`}>
                          Preço Estimado
                        </span>
                        <span className="font-mono font-black text-base text-[#FC6E20]">
                          R$ {item.estimatedPrice.toFixed(2)}
                        </span>
                      </div>

                      <button
                        onClick={() => handleToggleWishlistPurchased(item)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer flex items-center gap-1.5 ${
                          item.isPurchased
                            ? 'bg-emerald-500 text-white border-emerald-500 shadow-xs'
                            : 'border-[#FC6E20] text-[#FC6E20] hover:bg-[#FC6E20] hover:text-white'
                        }`}
                      >
                        {item.isPurchased ? (
                          <>
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Comprado!</span>
                          </>
                        ) : (
                          <>
                            <ShoppingCart className="w-3.5 h-3.5" />
                            <span>Já Comprei</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                );
              })}
          </div>

          {/* Empty state when filtering */}
          {wishlistItems.filter((item) => {
            if (wishlistFilter === 'todos') return true;
            if (wishlistFilter === 'pendentes') return !item.isPurchased;
            if (wishlistFilter === 'comprados') return item.isPurchased;
            return item.category === wishlistFilter;
          }).length === 0 && (
            <div className={`p-8 rounded-2xl border text-center ${
              isDark ? 'bg-[#323232] border-[#4A4A4A] text-white' : 'bg-white border-[#F0D5C0] text-[#1B1B1B]'
            }`}>
              <ShoppingCart className="w-8 h-8 text-[#FC6E20] mx-auto mb-2 opacity-60" />
              <h4 className="font-bold text-sm">Nenhum item encontrado nesta categoria</h4>
              <p className={`text-xs mt-1 ${isDark ? 'text-[#E0D3C7]' : 'text-[#5A524C]'}`}>
                Adicione um novo item ou clique em uma das sugestões acima.
              </p>
              <button
                onClick={handleOpenAddWishlist}
                className="mt-4 px-4 py-2 rounded-xl text-xs font-bold bg-[#FC6E20] text-white hover:bg-[#E45B10] transition-colors cursor-pointer"
              >
                + Guardar Novo Item
              </button>
            </div>
          )}
        </div>
      )}

      {/* SUB-TAB 4: SUGESTÕES DE RENDA EXTRA */}
      {activeSubTab === 'side_hustle' && (
        <div className={`border rounded-2xl p-6 transition-colors ${
          isDark ? 'bg-[#323232] border-[#4A4A4A] text-white' : 'bg-white border-[#F0D5C0] text-[#1B1B1B] shadow-xs'
        }`}>
          <h3 className="text-lg font-bold flex items-center gap-2 mb-4">
            <Zap className="w-5 h-5 text-[#FC6E20]" />
            <span>Sugestões Diárias de Renda Extra (+R$ 250 a 500/mês)</span>
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {incomeIdeas.map((idea) => (
              <div
                key={idea.id}
                className={`p-5 rounded-2xl border flex flex-col justify-between ${
                  isDark ? 'bg-[#1B1B1B] border-[#4A4A4A]' : 'bg-white border-[#F0D5C0]'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-md bg-[#FC6E20]/15 text-[#FC6E20]">
                      {idea.category.replace('_', ' ')}
                    </span>
                    <span className="font-mono font-bold text-[#FC6E20] text-sm">
                      +R$ {idea.potentialMonthlyGain}/mês
                    </span>
                  </div>
                  <h4 className="font-bold text-sm mb-2">{idea.title}</h4>
                  {idea.notes && (
                    <p className={`text-xs mb-3 ${isDark ? 'text-[#E0D3C7]' : 'text-[#5A524C]'}`}>
                      {idea.notes}
                    </p>
                  )}
                  <div className="space-y-1.5 my-3">
                    {idea.actionSteps.map((step, idx) => (
                      <div key={idx} className="flex items-start gap-2 text-xs">
                        <CheckCircle2 className="w-3.5 h-3.5 text-[#FC6E20] shrink-0 mt-0.5" />
                        <span>{step}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-black/10 dark:border-white/10 flex items-center justify-between text-xs">
                  <span>Dedicação: ~{idea.estimatedHoursWeek || 2}h / semana</span>
                  <button
                    onClick={() => onAskAIWithPrompt(
                      `Tanjiro, quero dar o primeiro passo prático na renda extra "${idea.title}". O que posso fazer hoje em 20 minutos?`
                    )}
                    className="font-bold text-[#FC6E20] hover:underline cursor-pointer flex items-center gap-1"
                  >
                    <span>Orientação do Tanjiro</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* MODAL 1: DEFINIR SALDO DISPONÍVEL DE HOJE (EDITÁVEL EM TEMPO REAL) */}
      {isEditingAvailableBalance && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs">
          <div className={`w-full max-w-md rounded-2xl border p-6 shadow-2xl ${
            isDark ? 'bg-[#323232] border-[#4A4A4A] text-white' : 'bg-white border-[#F0D5C0] text-[#1B1B1B]'
          }`}>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Coins className="w-5 h-5 text-[#FC6E20]" />
                <h3 className="text-base font-bold">Definir Saldo Disponível de Hoje</h3>
              </div>
              <button
                onClick={() => setIsEditingAvailableBalance(false)}
                className="p-1 rounded-lg hover:bg-slate-500/20 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveAvailableBalance} className="space-y-4">
              <div>
                <label className="block text-xs font-bold mb-1 opacity-80">
                  Quanto você tem disponível hoje na conta / bolso? (R$)
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={balanceInput}
                  onChange={(e) => setBalanceInput(e.target.value)}
                  className={`w-full p-3 rounded-xl border text-lg font-mono font-black focus:outline-hidden text-[#FC6E20] ${
                    isDark ? 'bg-[#1B1B1B] border-[#4A4A4A] focus:border-[#FC6E20]' : 'bg-white border-[#F0D5C0] focus:border-[#FC6E20]'
                  }`}
                  placeholder="Ex: 350.00"
                  required
                />
              </div>

              {/* Quick +/- adjustment buttons */}
              <div>
                <span className="text-[11px] font-bold block mb-1.5 opacity-80">
                  Ajustes Rápidos de Gastos / Entradas:
                </span>
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleQuickAdjustBalance(-10)}
                    className="px-2.5 py-1 rounded-lg text-xs font-bold bg-rose-500/15 text-rose-500 hover:bg-rose-500/25 cursor-pointer"
                  >
                    - R$ 10
                  </button>
                  <button
                    type="button"
                    onClick={() => handleQuickAdjustBalance(-20)}
                    className="px-2.5 py-1 rounded-lg text-xs font-bold bg-rose-500/15 text-rose-500 hover:bg-rose-500/25 cursor-pointer"
                  >
                    - R$ 20
                  </button>
                  <button
                    type="button"
                    onClick={() => handleQuickAdjustBalance(-50)}
                    className="px-2.5 py-1 rounded-lg text-xs font-bold bg-rose-500/15 text-rose-500 hover:bg-rose-500/25 cursor-pointer"
                  >
                    - R$ 50
                  </button>
                  <button
                    type="button"
                    onClick={() => handleQuickAdjustBalance(50)}
                    className="px-2.5 py-1 rounded-lg text-xs font-bold bg-emerald-500/15 text-emerald-500 hover:bg-emerald-500/25 cursor-pointer"
                  >
                    + R$ 50
                  </button>
                  <button
                    type="button"
                    onClick={() => handleQuickAdjustBalance(100)}
                    className="px-2.5 py-1 rounded-lg text-xs font-bold bg-emerald-500/15 text-emerald-500 hover:bg-emerald-500/25 cursor-pointer"
                  >
                    + R$ 100
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsEditingAvailableBalance(false)}
                  className="px-4 py-2 rounded-xl text-xs font-bold cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl text-xs font-bold bg-[#FC6E20] hover:bg-[#E45B10] text-white transition-colors cursor-pointer shadow-md"
                >
                  Salvar Saldo de Hoje
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: EDITAR RENDA FIXA */}
      {isEditingIncome && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs">
          <div className={`w-full max-w-md rounded-2xl border p-6 shadow-2xl ${
            isDark ? 'bg-[#323232] border-[#4A4A4A] text-white' : 'bg-white border-[#F0D5C0] text-[#1B1B1B]'
          }`}>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-bold flex items-center gap-2">
                <DollarSign className="w-5 h-5 text-[#FC6E20]" />
                <span>Atualizar Renda Fixa Mensal</span>
              </h3>
              <button onClick={() => setIsEditingIncome(false)} className="cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveIncome} className="space-y-4">
              <div>
                <label className="block text-xs font-bold mb-1 opacity-80">
                  Novo Valor da Renda Fixa (R$)
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={incomeInput}
                  onChange={(e) => setIncomeInput(e.target.value)}
                  className={`w-full p-3 rounded-xl border text-sm font-mono font-bold focus:outline-hidden ${
                    isDark ? 'bg-[#1B1B1B] border-[#4A4A4A] text-white focus:border-[#FC6E20]' : 'bg-white border-[#F0D5C0] text-[#1B1B1B] focus:border-[#FC6E20]'
                  }`}
                  required
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsEditingIncome(false)}
                  className="px-4 py-2 rounded-xl text-xs font-bold cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl text-xs font-bold bg-[#FC6E20] text-white hover:bg-[#E45B10] cursor-pointer"
                >
                  Salvar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 3: ADICIONAR GASTO FIXO */}
      {isExpenseModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs">
          <div className={`w-full max-w-md rounded-2xl border p-6 shadow-2xl ${
            isDark ? 'bg-[#323232] border-[#4A4A4A] text-white' : 'bg-white border-[#F0D5C0] text-[#1B1B1B]'
          }`}>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-bold flex items-center gap-2">
                <CreditCard className="w-5 h-5 text-[#FC6E20]" />
                <span>Cadastrar Novo Gasto Fixo</span>
              </h3>
              <button onClick={() => setIsExpenseModalOpen(false)} className="cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateExpense} className="space-y-4">
              <div>
                <label className="block text-xs font-bold mb-1 opacity-80">
                  Nome da Despesa
                </label>
                <input
                  type="text"
                  value={expenseTitle}
                  onChange={(e) => setExpenseTitle(e.target.value)}
                  className={`w-full p-2.5 rounded-xl border text-xs focus:outline-hidden ${
                    isDark ? 'bg-[#1B1B1B] border-[#4A4A4A] text-white focus:border-[#FC6E20]' : 'bg-white border-[#F0D5C0] text-[#1B1B1B] focus:border-[#FC6E20]'
                  }`}
                  placeholder="Ex: Condução, Academia"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold mb-1 opacity-80">
                    Valor Mensal (R$)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    value={expenseAmount}
                    onChange={(e) => setExpenseAmount(Number(e.target.value))}
                    className={`w-full p-2.5 rounded-xl border text-xs font-mono font-bold ${
                      isDark ? 'bg-[#1B1B1B] border-[#4A4A4A] text-white' : 'bg-white border-[#F0D5C0]'
                    }`}
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1 opacity-80">
                    Dia Vencimento
                  </label>
                  <input
                    type="text"
                    value={expenseDueDate}
                    onChange={(e) => setExpenseDueDate(e.target.value)}
                    className={`w-full p-2.5 rounded-xl border text-xs ${
                      isDark ? 'bg-[#1B1B1B] border-[#4A4A4A] text-white' : 'bg-white border-[#F0D5C0]'
                    }`}
                    placeholder="Ex: 10"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold mb-1 opacity-80">
                  Categoria
                </label>
                <select
                  value={expenseCategory}
                  onChange={(e) => setExpenseCategory(e.target.value as ExpenseCategory)}
                  className={`w-full p-2.5 rounded-xl border text-xs ${
                    isDark ? 'bg-[#1B1B1B] border-[#4A4A4A] text-white' : 'bg-white border-[#F0D5C0]'
                  }`}
                >
                  <option value="transporte">Transporte (Passagens / Condução)</option>
                  <option value="academia">Academia</option>
                  <option value="alimentacao">Alimentação & Refeições</option>
                  <option value="educacao">Educação / Cursos</option>
                  <option value="lazer">Lazer / Pessoal</option>
                  <option value="outros">Outros</option>
                </select>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsExpenseModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-bold cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl text-xs font-bold bg-[#FC6E20] text-white hover:bg-[#E45B10] cursor-pointer"
                >
                  Salvar Despesa
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 4: CRIAR / EDITAR NO CARRINHO */}
      {isWishlistModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs">
          <div className={`w-full max-w-lg rounded-2xl border p-6 shadow-2xl transition-all ${
            isDark ? 'bg-[#323232] border-[#4A4A4A] text-white' : 'bg-white border-[#F0D5C0] text-[#1B1B1B]'
          }`}>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-[#FC6E20]/20 flex items-center justify-center text-[#FC6E20]">
                  {editingWishlistId ? <Edit2 className="w-4 h-4" /> : <ShoppingCart className="w-4 h-4" />}
                </div>
                <div>
                  <h3 className="text-base font-bold">
                    {editingWishlistId ? 'Editar Item do Carrinho' : 'Guardar no Carrinho de Compras'}
                  </h3>
                  <p className={`text-[11px] ${isDark ? 'text-[#E0D3C7]' : 'text-[#5A524C]'}`}>
                    {editingWishlistId ? 'Altere o nome, valor, prioridade ou como ele ajuda nos seus estudos/rotina.' : 'Planeje sua compra para quando a renda extra entrar.'}
                  </p>
                </div>
              </div>
              <button
                onClick={() => {
                  setIsWishlistModalOpen(false);
                  setEditingWishlistId(null);
                }}
                className="p-1.5 rounded-lg opacity-60 hover:opacity-100 hover:bg-[#FC6E20]/15 cursor-pointer transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Presets Chips (When creating new item) */}
            {!editingWishlistId && (
              <div className="mb-4">
                <span className={`text-[11px] font-bold block mb-1.5 ${isDark ? 'text-[#E0D3C7]' : 'text-[#5A524C]'}`}>
                  Sugestões frequentes para estudos & dia a dia:
                </span>
                <div className="flex items-center gap-1.5 flex-wrap">
                  {WISHLIST_PRESETS.slice(0, 4).map((p, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => handleApplyPreset(p)}
                      className={`text-[11px] px-2.5 py-1 rounded-lg border font-medium transition-colors cursor-pointer ${
                        isDark 
                          ? 'bg-[#1B1B1B] border-[#4A4A4A] text-[#FFE7D0] hover:border-[#FC6E20]' 
                          : 'bg-[#FFF8F2] border-[#F0D5C0] text-[#1B1B1B] hover:border-[#FC6E20]'
                      }`}
                    >
                      {p.title.split(' ')[0]} {p.title.split(' ')[1]} (~R$ {p.price})
                    </button>
                  ))}
                </div>
              </div>
            )}

            <form onSubmit={handleSaveWishlistItem} className="space-y-4">
              <div>
                <label className="block text-xs font-bold mb-1 opacity-90">
                  O que você quer comprar? (Estudos ou Dia a Dia)
                </label>
                <input
                  type="text"
                  value={wishlistTitle}
                  onChange={(e) => setWishlistTitle(e.target.value)}
                  className={`w-full p-2.5 rounded-xl border text-xs ${
                    isDark ? 'bg-[#1B1B1B] border-[#4A4A4A] text-white focus:border-[#FC6E20]' : 'bg-white border-[#F0D5C0] text-[#1B1B1B] focus:border-[#FC6E20]'
                  }`}
                  placeholder="Ex: Livro Entendendo Algoritmos, Fone ANC, Garrafa Térmica, Caderno TI"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold mb-1 opacity-90">
                  Categoria do Item
                </label>
                <select
                  value={wishlistCategory}
                  onChange={(e) => setWishlistCategory(e.target.value as WishlistItem['category'])}
                  className={`w-full p-2.5 rounded-xl border text-xs font-medium ${
                    isDark ? 'bg-[#1B1B1B] border-[#4A4A4A] text-white focus:border-[#FC6E20]' : 'bg-white border-[#F0D5C0] text-[#1B1B1B] focus:border-[#FC6E20]'
                  }`}
                >
                  <option value="livro_estudo">📚 Estudos & Livros Técnicos (Python, IA, Algoritmos, Inglês)</option>
                  <option value="produtividade">⏱️ Dia a Dia & Produtividade (Garrafa, Mochila, Cadernos, Foco)</option>
                  <option value="tecnologia">💻 Tecnologia & TI (Fones ANC, Mouse, Cabos, Periféricos)</option>
                  <option value="pessoal">☕ Pessoal & Bem-Estar (Treino, Tênis, Conforto)</option>
                  <option value="outros">📦 Outros</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold mb-1 opacity-90">
                    Preço Estimado (R$)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="1"
                    value={wishlistPrice}
                    onChange={(e) => setWishlistPrice(Number(e.target.value))}
                    className={`w-full p-2.5 rounded-xl border text-xs font-mono font-bold ${
                      isDark ? 'bg-[#1B1B1B] border-[#4A4A4A] text-white focus:border-[#FC6E20]' : 'bg-white border-[#F0D5C0] text-[#1B1B1B] focus:border-[#FC6E20]'
                    }`}
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold mb-1 opacity-90">
                    Nível de Prioridade
                  </label>
                  <select
                    value={wishlistPriority}
                    onChange={(e) => setWishlistPriority(e.target.value as WishlistItem['priority'])}
                    className={`w-full p-2.5 rounded-xl border text-xs font-medium ${
                      isDark ? 'bg-[#1B1B1B] border-[#4A4A4A] text-white focus:border-[#FC6E20]' : 'bg-white border-[#F0D5C0] text-[#1B1B1B] focus:border-[#FC6E20]'
                    }`}
                  >
                    <option value="alta">Alta (Meta Imediata / Próxima Renda Extra)</option>
                    <option value="media">Média (Importante para estudos)</option>
                    <option value="baixa">Baixa (Desejo secundário)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold mb-1 opacity-90">
                  Como vai ajudar nos estudos ou no dia a dia? (Motivo / Link)
                </label>
                <textarea
                  rows={2}
                  value={wishlistNotes}
                  onChange={(e) => setWishlistNotes(e.target.value)}
                  className={`w-full p-2.5 rounded-xl border text-xs resize-none ${
                    isDark ? 'bg-[#1B1B1B] border-[#4A4A4A] text-white focus:border-[#FC6E20]' : 'bg-white border-[#F0D5C0] text-[#1B1B1B] focus:border-[#FC6E20]'
                  }`}
                  placeholder="Ex: Leitura leve no trajeto do ônibus de ida da faculdade para fixar algoritmos sem cansaço."
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-black/10 dark:border-white/10">
                <button
                  type="button"
                  onClick={() => {
                    setIsWishlistModalOpen(false);
                    setEditingWishlistId(null);
                  }}
                  className={`px-4 py-2 rounded-xl text-xs font-bold cursor-pointer transition-colors ${
                    isDark ? 'text-[#E0D3C7] hover:bg-[#1B1B1B]' : 'text-[#5A524C] hover:bg-slate-100'
                  }`}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl text-xs font-bold bg-[#FC6E20] text-white hover:bg-[#E45B10] shadow-sm cursor-pointer transition-all flex items-center gap-1.5"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>{editingWishlistId ? 'Salvar Alterações' : 'Guardar no Carrinho'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
