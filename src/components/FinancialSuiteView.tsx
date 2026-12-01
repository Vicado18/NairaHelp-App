import React, { useState, useEffect } from 'react';
import { User } from '../types/index.ts';
import {
  IosLargeHeader,
  IosSegmentedControl,
  IosGroupedSection,
  IosEmptyState,
} from './ui/IosPrimitives.tsx';
import {
  Plus,
  Trash2,
  Sparkles,
  ExternalLink,
  Bookmark,
  CheckCircle2,
  AlertTriangle,
  Info,
} from 'lucide-react';
import { formatNaira } from '../lib/currency.ts';
import { ServiceSpendingGraph } from './ServiceSpendingGraph.tsx';

interface FinancialSuiteViewProps {
  currentUser: User | null;
  isOnline?: boolean;
}

const EXPENSE_CATEGORIES = [
  'Food',
  'Transport',
  'Rent',
  'Utilities',
  'Education',
  'Health',
  'Business',
  'Family',
  'Entertainment',
  'Other',
];

const SAVINGS_CATEGORIES = [
  'Emergency fund',
  'Rent',
  'School fees',
  'Business capital',
  'Phone',
  'Laptop',
  'Travel',
  'Personal goal',
];

export const FinancialSuiteView: React.FC<FinancialSuiteViewProps> = ({ currentUser }) => {
  const [activeTab, setActiveTab] = useState<
    'overview' | 'tracking' | 'goals' | 'ai-advisor' | 'opportunities'
  >('overview');

  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string>('');
  const [finData, setFinData] = useState<any>(null);
  const [opportunities, setOpportunities] = useState<any[]>([]);
  const [savedOppIds, setSavedOppIds] = useState<number[]>([]);
  const [selectedOppCategory, setSelectedOppCategory] = useState<string>('All');

  // Budget Editor Form State
  const [plannedIncome, setPlannedIncome] = useState<string>('250000');
  const [plannedExpenses, setPlannedExpenses] = useState<string>('180000');
  const [plannedSavings, setPlannedSavings] = useState<string>('40000');
  const [savingBudget, setSavingBudget] = useState<boolean>(false);
  const [budgetSavedToast, setBudgetSavedToast] = useState<boolean>(false);

  // Category Limit Form State
  const [catName, setCatName] = useState<string>('Food');
  const [catLimit, setCatLimit] = useState<string>('55000');

  // Add Income Form State
  const [incTitle, setIncTitle] = useState<string>('');
  const [incSource, setIncSource] = useState<string>('Service Job / Salary / Side Hustle');
  const [incAmount, setIncAmount] = useState<string>('');
  const [incFrequency, setIncFrequency] = useState<string>('monthly');
  const [addingIncome, setAddingIncome] = useState<boolean>(false);

  // Add Expense Form State
  const [expTitle, setExpTitle] = useState<string>('');
  const [expCategory, setExpCategory] = useState<string>('Food');
  const [expAmount, setExpAmount] = useState<string>('');
  const [expFrequency, setExpFrequency] = useState<string>('daily');
  const [addingExpense, setAddingExpense] = useState<boolean>(false);

  // Add Savings Goal Form State
  const [goalName, setGoalName] = useState<string>('');
  const [goalCategory, setGoalCategory] = useState<string>('Emergency fund');
  const [goalTarget, setGoalTarget] = useState<string>('');
  const [goalCurrent, setGoalCurrent] = useState<string>('0');
  const [goalDate, setGoalDate] = useState<string>('2027-03-31');
  const [addingGoal, setAddingGoal] = useState<boolean>(false);
  const [topUpAmounts, setTopUpAmounts] = useState<Record<number, string>>({});

  // Interactive Calculators State
  const [calcMonthlyEssential, setCalcMonthlyEssential] = useState<string>('150000');
  const [calcDebtTotal, setCalcDebtTotal] = useState<string>('300000');
  const [calcDebtMonthly, setCalcDebtMonthly] = useState<string>('50000');

  // AI Financial Advisor State
  const [aiQuestion, setAiQuestion] = useState<string>('');
  const [aiLoading, setAiLoading] = useState<boolean>(false);
  const [aiResponse, setAiResponse] = useState<any>(null);

  const getAuthHeader = () => {
    const savedToken = localStorage.getItem('nairahelp_session_token');
    if (savedToken) return `Bearer ${savedToken}`;
    if (currentUser?.id) return `Bearer user-${currentUser.id}`;
    return 'Bearer demo-customer';
  };

  const fetchFinancialSuiteData = async () => {
    setLoading(true);
    setError('');
    try {
      const headers = { Authorization: getAuthHeader() };
      const [finRes, oppRes, savedRes] = await Promise.all([
        fetch('/api/financial/overview', { headers }),
        fetch('/api/opportunities'),
        fetch('/api/opportunities/saved', { headers }),
      ]);

      if (finRes.ok) {
        const data = await finRes.json();
        setFinData(data);
        if (data.budget) {
          setPlannedIncome(String(data.budget.plannedIncome || 250000));
          setPlannedExpenses(String(data.budget.plannedExpenses || 180000));
          setPlannedSavings(String(data.budget.plannedSavings || 40000));
        }
      } else {
        setError('Unable to load financial records. Please verify your connection.');
      }

      if (oppRes.ok) {
        const oppList = await oppRes.json();
        if (Array.isArray(oppList)) setOpportunities(oppList);
      }

      if (savedRes.ok) {
        const savedList = await savedRes.json();
        if (Array.isArray(savedList)) {
          setSavedOppIds(savedList.map((s: any) => s.opportunityId));
        }
      }
    } catch (err: any) {
      setError(err.message || 'Network error while loading financial overview.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFinancialSuiteData();
  }, [currentUser?.id]);

  const handleSaveBudget = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingBudget(true);
    setBudgetSavedToast(false);
    try {
      const res = await fetch('/api/financial/budget', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: getAuthHeader(),
        },
        body: JSON.stringify({
          plannedIncome: Number(plannedIncome) || 0,
          plannedExpenses: Number(plannedExpenses) || 0,
          plannedSavings: Number(plannedSavings) || 0,
        }),
      });
      if (res.ok) {
        setBudgetSavedToast(true);
        await fetchFinancialSuiteData();
        setTimeout(() => setBudgetSavedToast(false), 3000);
      }
    } finally {
      setSavingBudget(false);
    }
  };

  const handleAddCategoryLimit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!finData?.budget?.id) return;
    await fetch('/api/financial/budget-categories', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: getAuthHeader(),
      },
      body: JSON.stringify({
        budgetId: finData.budget.id,
        categoryName: catName,
        plannedAmount: Number(catLimit) || 20000,
      }),
    });
    await fetchFinancialSuiteData();
  };

  const handleAddIncome = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!incTitle.trim() || !incAmount) return;
    setAddingIncome(true);
    try {
      const res = await fetch('/api/financial/income', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: getAuthHeader(),
        },
        body: JSON.stringify({
          title: incTitle.trim(),
          source: incSource,
          amount: Number(incAmount),
          frequency: incFrequency,
        }),
      });
      if (res.ok) {
        setIncTitle('');
        setIncAmount('');
        await fetchFinancialSuiteData();
      }
    } finally {
      setAddingIncome(false);
    }
  };

  const handleDeleteIncome = async (id: number) => {
    await fetch(`/api/financial/income/${id}`, {
      method: 'DELETE',
      headers: { Authorization: getAuthHeader() },
    });
    await fetchFinancialSuiteData();
  };

  const handleAddExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!expTitle.trim() || !expAmount) return;
    setAddingExpense(true);
    try {
      const res = await fetch('/api/financial/expenses', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: getAuthHeader(),
        },
        body: JSON.stringify({
          title: expTitle.trim(),
          category: expCategory,
          amount: Number(expAmount),
          frequency: expFrequency,
        }),
      });
      if (res.ok) {
        setExpTitle('');
        setExpAmount('');
        await fetchFinancialSuiteData();
      }
    } finally {
      setAddingExpense(false);
    }
  };

  const handleDeleteExpense = async (id: number) => {
    await fetch(`/api/financial/expenses/${id}`, {
      method: 'DELETE',
      headers: { Authorization: getAuthHeader() },
    });
    await fetchFinancialSuiteData();
  };

  const handleCreateGoal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!goalName.trim() || !goalTarget) return;
    setAddingGoal(true);
    try {
      const res = await fetch('/api/financial/goals', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: getAuthHeader(),
        },
        body: JSON.stringify({
          goalName: goalName.trim(),
          category: goalCategory,
          targetAmount: Number(goalTarget),
          currentAmount: Number(goalCurrent) || 0,
          targetDate: goalDate,
        }),
      });
      if (res.ok) {
        setGoalName('');
        setGoalTarget('');
        setGoalCurrent('0');
        await fetchFinancialSuiteData();
      }
    } finally {
      setAddingGoal(false);
    }
  };

  const handleTopUpGoal = async (goalId: number) => {
    const amount = Number(topUpAmounts[goalId]);
    if (!amount || amount <= 0) return;
    const res = await fetch(`/api/financial/goals/${goalId}/contribute`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: getAuthHeader(),
      },
      body: JSON.stringify({ addAmount: amount }),
    });
    if (res.ok) {
      setTopUpAmounts((prev) => ({ ...prev, [goalId]: '' }));
      await fetchFinancialSuiteData();
    }
  };

  const handleDeleteGoal = async (goalId: number) => {
    await fetch(`/api/financial/goals/${goalId}`, {
      method: 'DELETE',
      headers: { Authorization: getAuthHeader() },
    });
    await fetchFinancialSuiteData();
  };

  const handleToggleSaveOpportunity = async (opportunityId: number) => {
    const res = await fetch('/api/opportunities/save', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: getAuthHeader(),
      },
      body: JSON.stringify({ opportunityId }),
    });
    if (res.ok) {
      const data = await res.json();
      if (data.saved) {
        setSavedOppIds((prev) => [...prev, opportunityId]);
      } else {
        setSavedOppIds((prev) => prev.filter((id) => id !== opportunityId));
      }
    }
  };

  const handleAskAiAdvisor = async (customPrompt?: string) => {
    const q = (customPrompt || aiQuestion).trim();
    if (!q) return;
    setAiLoading(true);
    try {
      const res = await fetch('/api/ai/financial-assistant', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: getAuthHeader(),
        },
        body: JSON.stringify({ question: q }),
      });
      if (res.ok) {
        const data = await res.json();
        setAiResponse(data);
      }
    } finally {
      setAiLoading(false);
    }
  };

  const metrics = finData?.metrics || {
    totalIncome: 0,
    totalExpenses: 0,
    totalSaved: 0,
    netMonthlySurplus: 0,
    savingsRatePercent: 0,
    emergencyFund3Months: 450000,
    emergencyFund6Months: 900000,
    rule50Needs: 125000,
    rule30Wants: 75000,
    rule20Savings: 50000,
  };

  const filteredOpportunities = opportunities.filter((opp) =>
    selectedOppCategory === 'All' ? true : opp.category === selectedOppCategory
  );

  const essentialNum = Number(calcMonthlyEssential) || 150000;
  const debtTotalNum = Number(calcDebtTotal) || 300000;
  const debtMonthlyNum = Math.max(1000, Number(calcDebtMonthly) || 50000);
  const debtMonths = Math.ceil(debtTotalNum / debtMonthlyNum);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-5 pb-24 space-y-6">
      {/* iOS Segmented Control Navigation */}
      <IosSegmentedControl
        ariaLabel="Financial Hub Sections"
        value={activeTab}
        onChange={(val) => setActiveTab(val)}
        options={[
          { value: 'overview', label: 'Budget & Plan' },
          { value: 'tracking', label: 'Ledger' },
          { value: 'goals', label: 'Savings & Tools' },
          { value: 'opportunities', label: 'Grants', count: opportunities.length },
          { value: 'ai-advisor', label: 'Learn & Coach' },
        ]}
      />

      {error && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-900 text-xs font-medium flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* ================================================================= */}
      {/* TAB 1: MONTHLY NAIRA BUDGET & OVERVIEW                            */}
      {/* ================================================================= */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          <IosLargeHeader
            kicker={`Wallet Holder: ${currentUser?.fullName || 'Verified Member'}`}
            title="Monthly Naira Plan"
            subtitle="Track your real income, essential living costs, and monthly savings rate."
          />

          {/* Top Financial Summary Card (Matured Sovereign Pine & Terracotta Bronze Wallet Card) */}
          <div className="bg-[#0F261F] text-white rounded-3xl border border-[#1E4236] p-5 sm:p-6 space-y-5 shadow-md">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#1E4236]">
              <div className="space-y-1">
                <p className="text-xs font-semibold text-[#E5B869]">
                  💳 Net Monthly Cash Flow (Income minus Expenses)
                </p>
                <div className="flex items-baseline gap-3">
                  <span
                    className={`text-3xl sm:text-4xl font-extrabold tracking-tight font-mono tabular-nums ${
                      metrics.netMonthlySurplus >= 0 ? 'text-[#FAF9F5]' : 'text-rose-300'
                    }`}
                  >
                    {formatNaira(metrics.netMonthlySurplus)}
                  </span>
                  <span className="text-xs font-semibold text-[#E5B869] font-mono tabular-nums">
                    {metrics.savingsRatePercent}% Savings Rate
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setActiveTab('tracking')}
                  className="min-h-[44px] px-4 py-2 bg-[#C87D3B] hover:bg-[#B56D2E] text-white rounded-xl text-xs font-bold cursor-pointer ios-press whitespace-nowrap shadow-xs"
                >
                  + Log Income / Expense
                </button>
              </div>
            </div>

            {/* 3-Column Core Naira Figures */}
            <div className="grid grid-cols-3 gap-3">
              <div className="p-3.5 rounded-2xl bg-[#18382E] border border-white/10">
                <span className="text-[11px] text-stone-300 block">📈 Recorded Income</span>
                <span className="text-base sm:text-lg font-bold text-white font-mono tabular-nums mt-0.5 block">
                  {formatNaira(metrics.totalIncome)}
                </span>
              </div>
              <div className="p-3.5 rounded-2xl bg-[#18382E] border border-white/10">
                <span className="text-[11px] text-stone-300 block">🧾 Expenses</span>
                <span className="text-base sm:text-lg font-bold text-white font-mono tabular-nums mt-0.5 block">
                  {formatNaira(metrics.totalExpenses)}
                </span>
              </div>
              <div className="p-3.5 rounded-2xl bg-[#18382E] border border-white/10">
                <span className="text-[11px] text-stone-300 block">🎯 Goal Savings</span>
                <span className="text-base sm:text-lg font-bold text-[#E5B869] font-mono tabular-nums mt-0.5 block">
                  {formatNaira(metrics.totalSaved)}
                </span>
              </div>
            </div>
          </div>

          {/* VISUAL GRAPH: RECHARTS MONTHLY LOCAL SERVICES SPENDING VS BUDGET GOALS */}
          <ServiceSpendingGraph
            currentMonthlyBudget={
              Number(plannedExpenses) > 0 ? Math.round(Number(plannedExpenses) * 0.3) : 55000
            }
            onBudgetUpdated={(newBudget) => {
              // Automatically sync the local services budget
              setCatLimit(String(newBudget));
            }}
          />

          {/* Monthly Budget Planner & Category Allocations */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <form
              onSubmit={handleSaveBudget}
              className="bg-white dark:bg-[#0F1420] text-slate-900 dark:text-slate-100 rounded-3xl border border-slate-200/80 dark:border-slate-800 p-5 sm:p-6 space-y-4"
            >
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  Monthly Budget Targets
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Set your planned Naira targets for the current month
                </p>
              </div>

              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    Planned Monthly Income (₦)
                  </label>
                  <input
                    type="number"
                    value={plannedIncome}
                    onChange={(e) => setPlannedIncome(e.target.value)}
                    className="w-full min-h-[40px] px-3.5 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-sm font-mono text-slate-900 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    Planned Monthly Expenses Cap (₦)
                  </label>
                  <input
                    type="number"
                    value={plannedExpenses}
                    onChange={(e) => setPlannedExpenses(e.target.value)}
                    className="w-full min-h-[40px] px-3.5 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-sm font-mono text-slate-900 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    Planned Monthly Savings Target (₦)
                  </label>
                  <input
                    type="number"
                    value={plannedSavings}
                    onChange={(e) => setPlannedSavings(e.target.value)}
                    className="w-full min-h-[40px] px-3.5 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-sm font-mono text-slate-900 dark:text-slate-100"
                  />
                </div>
              </div>

              {budgetSavedToast && (
                <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Monthly Naira budget saved!</span>
                </p>
              )}

              <button
                type="submit"
                disabled={savingBudget}
                className="w-full min-h-[42px] py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-semibold cursor-pointer ios-press"
              >
                {savingBudget ? 'Updating Budget...' : 'Save Monthly Plan'}
              </button>
            </form>

            {/* Category Spending Progress Bars */}
            <div className="bg-white dark:bg-[#0F1420] text-slate-900 dark:text-slate-100 rounded-3xl border border-slate-200/80 dark:border-slate-800 p-5 sm:p-6 space-y-4">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  Category Spending Limits
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Alerts trigger automatically when any category exceeds 80%
                </p>
              </div>

              <div className="space-y-3">
                {(finData?.categories || []).map((cat: any) => {
                  const pct =
                    cat.plannedAmount > 0
                      ? Math.min(100, Math.round((cat.actualAmount / cat.plannedAmount) * 100))
                      : 0;
                  const isHigh = pct >= 85;
                  return (
                    <div key={cat.id} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-slate-800">
                          {cat.categoryName}
                        </span>
                        <span className="font-mono tabular-nums text-slate-600">
                          {formatNaira(cat.actualAmount)} / {formatNaira(cat.plannedAmount)} ({pct}%)
                        </span>
                      </div>
                      <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full ${
                            isHigh ? 'bg-rose-500' : 'bg-emerald-600'
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

              <form onSubmit={handleAddCategoryLimit} className="pt-2 border-t border-slate-100 grid grid-cols-3 gap-2">
                <select
                  value={catName}
                  onChange={(e) => setCatName(e.target.value)}
                  className="min-h-[38px] px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900"
                >
                  {EXPENSE_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  value={catLimit}
                  onChange={(e) => setCatLimit(e.target.value)}
                  placeholder="Limit (₦)"
                  className="min-h-[38px] px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono text-slate-900"
                />
                <button
                  type="submit"
                  className="min-h-[38px] px-3 py-1.5 bg-slate-900 text-white rounded-xl text-xs font-semibold cursor-pointer ios-press"
                >
                  Set Limit
                </button>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* TAB 2: INCOME & EXPENSE LEDGER                                    */}
      {/* ================================================================= */}
      {activeTab === 'tracking' && (
        <div className="space-y-6">
          <IosLargeHeader
            kicker="Naira Cash Flow Ledger"
            title="Income & Expenses"
            subtitle="Record salary, business jobs, side hustles, and daily living expenses."
          />

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* Add Income Form */}
            <form
              onSubmit={handleAddIncome}
              className="bg-white dark:bg-[#0F1420] text-slate-900 dark:text-slate-100 rounded-3xl border border-slate-200/80 dark:border-slate-800 p-5 space-y-3.5"
            >
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">Record Income</h3>
              <input
                type="text"
                value={incTitle}
                onChange={(e) => setIncTitle(e.target.value)}
                placeholder="Income description (e.g. Monthly Salary, AC Repair Job)"
                className="w-full min-h-[40px] px-3.5 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 rounded-xl text-xs sm:text-sm"
                required
              />
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="number"
                  value={incAmount}
                  onChange={(e) => setIncAmount(e.target.value)}
                  placeholder="Amount (₦)"
                  className="min-h-[40px] px-3.5 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 rounded-xl text-xs sm:text-sm font-mono"
                  required
                />
                <select
                  value={incFrequency}
                  onChange={(e) => setIncFrequency(e.target.value)}
                  className="min-h-[40px] px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 rounded-xl text-xs sm:text-sm"
                >
                  <option value="monthly">Monthly</option>
                  <option value="weekly">Weekly</option>
                  <option value="one-time">One-Time</option>
                </select>
              </div>
              <button
                type="submit"
                disabled={addingIncome}
                className="w-full min-h-[40px] py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-semibold cursor-pointer ios-press"
              >
                {addingIncome ? 'Saving...' : '+ Add Income Record'}
              </button>
            </form>

            {/* Add Expense Form */}
            <form
              onSubmit={handleAddExpense}
              className="bg-white dark:bg-[#0F1420] text-slate-900 dark:text-slate-100 rounded-3xl border border-slate-200/80 dark:border-slate-800 p-5 space-y-3.5"
            >
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">Record Expense</h3>
              <input
                type="text"
                value={expTitle}
                onChange={(e) => setExpTitle(e.target.value)}
                placeholder="Expense item (e.g. Generator Fuel, Market Foodstuff)"
                className="w-full min-h-[40px] px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm"
                required
              />
              <div className="grid grid-cols-2 gap-3">
                <select
                  value={expCategory}
                  onChange={(e) => setExpCategory(e.target.value)}
                  className="min-h-[40px] px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm"
                >
                  {EXPENSE_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  value={expAmount}
                  onChange={(e) => setExpAmount(e.target.value)}
                  placeholder="Amount (₦)"
                  className="min-h-[40px] px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm font-mono"
                  required
                />
              </div>
              <button
                type="submit"
                disabled={addingExpense}
                className="w-full min-h-[40px] py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-semibold cursor-pointer ios-press"
              >
                {addingExpense ? 'Saving...' : '+ Add Expense Record'}
              </button>
            </form>
          </div>

          {/* Grouped Income & Expense History */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <IosGroupedSection header="Income Records">
              {(finData?.incomes || []).length === 0 ? (
                <div className="p-5 text-xs text-slate-500 text-center">No income entries yet.</div>
              ) : (
                (finData?.incomes || []).map((inc: any) => (
                  <div
                    key={inc.id}
                    className="px-4 py-3 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900 truncate">{inc.title}</p>
                      <p className="text-xs text-slate-500">
                        {inc.frequency} · {inc.dateRecorded}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-sm font-bold text-emerald-700 font-mono tabular-nums">
                        +{formatNaira(inc.amount)}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleDeleteIncome(inc.id)}
                        className="p-1.5 text-slate-400 hover:text-rose-600 cursor-pointer"
                        aria-label="Delete income"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </IosGroupedSection>

            <IosGroupedSection header="Expense Records">
              {(finData?.expenses || []).length === 0 ? (
                <div className="p-5 text-xs text-slate-500 text-center">No expense entries yet.</div>
              ) : (
                (finData?.expenses || []).map((exp: any) => (
                  <div
                    key={exp.id}
                    className="px-4 py-3 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900 truncate">{exp.title}</p>
                      <p className="text-xs text-slate-500">
                        {exp.category} · {exp.dateRecorded}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-sm font-bold text-slate-900 font-mono tabular-nums">
                        -{formatNaira(exp.amount)}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleDeleteExpense(exp.id)}
                        className="p-1.5 text-slate-400 hover:text-rose-600 cursor-pointer"
                        aria-label="Delete expense"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </IosGroupedSection>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* TAB 3: TARGET SAVINGS GOALS & NAIRA CALCULATORS                   */}
      {/* ================================================================= */}
      {activeTab === 'goals' && (
        <div className="space-y-6">
          <IosLargeHeader
            kicker="Target Reserves & Calculators"
            title="Savings Goals & Naira Tools"
            subtitle="Build your emergency buffer, save toward annual rent, and run quick Naira calculations."
          />

          {/* Create Savings Goal Form */}
          <form
            onSubmit={handleCreateGoal}
            className="bg-white rounded-3xl border border-slate-200/80 p-5 sm:p-6 space-y-4"
          >
            <h3 className="text-sm font-bold text-slate-900">Create New Savings Goal</h3>
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <input
                type="text"
                value={goalName}
                onChange={(e) => setGoalName(e.target.value)}
                placeholder="Goal title (e.g. 2027 House Rent)"
                className="min-h-[40px] px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm"
                required
              />
              <select
                value={goalCategory}
                onChange={(e) => setGoalCategory(e.target.value)}
                className="min-h-[40px] px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm"
              >
                {SAVINGS_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              <input
                type="number"
                value={goalTarget}
                onChange={(e) => setGoalTarget(e.target.value)}
                placeholder="Target Amount (₦)"
                className="min-h-[40px] px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm font-mono"
                required
              />
              <button
                type="submit"
                disabled={addingGoal}
                className="min-h-[40px] px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer ios-press"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{addingGoal ? 'Creating...' : 'Create Goal'}</span>
              </button>
            </div>
          </form>

          {/* Active Savings Goals Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {(finData?.goals || []).map((g: any) => {
              const pct =
                g.targetAmount > 0
                  ? Math.min(100, Math.round((g.currentAmount / g.targetAmount) * 100))
                  : 0;
              return (
                <div
                  key={g.id}
                  className="bg-white rounded-2xl border border-slate-200/80 p-5 space-y-4"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-xs font-semibold text-emerald-700">{g.category}</p>
                      <h4 className="text-base font-bold text-slate-900 mt-0.5">{g.goalName}</h4>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Target Date: {g.targetDate}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteGoal(g.id)}
                      className="p-1.5 text-slate-400 hover:text-rose-600 cursor-pointer"
                      aria-label="Delete goal"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-mono font-bold text-slate-900 tabular-nums">
                        {formatNaira(g.currentAmount)} saved
                      </span>
                      <span className="font-mono text-slate-500 tabular-nums">
                        of {formatNaira(g.targetAmount)} ({pct}%)
                      </span>
                    </div>
                    <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-emerald-600 rounded-full"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>

                  <div className="flex items-center gap-2 pt-1">
                    <input
                      type="number"
                      value={topUpAmounts[g.id] || ''}
                      onChange={(e) =>
                        setTopUpAmounts((prev) => ({ ...prev, [g.id]: e.target.value }))
                      }
                      placeholder="Add Naira (e.g. 10000)"
                      className="flex-1 min-h-[38px] px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono"
                    />
                    <button
                      type="button"
                      onClick={() => handleTopUpGoal(g.id)}
                      className="min-h-[38px] px-3.5 py-1.5 bg-slate-900 text-white rounded-xl text-xs font-semibold cursor-pointer ios-press whitespace-nowrap"
                    >
                      + Top Up
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Interactive Nigerian Financial Calculators */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-white rounded-2xl border border-slate-200/80 p-5 space-y-3">
              <p className="text-xs font-semibold text-emerald-700">Calculator 01</p>
              <h3 className="text-sm font-bold text-slate-900">
                Emergency Survival Buffer (3–6 Months)
              </h3>
              <div>
                <label className="block text-xs text-slate-500 mb-1">
                  Monthly Essential Living Cost (₦)
                </label>
                <input
                  type="number"
                  value={calcMonthlyEssential}
                  onChange={(e) => setCalcMonthlyEssential(e.target.value)}
                  className="w-full min-h-[38px] px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono"
                />
              </div>
              <div className="grid grid-cols-2 gap-2.5 pt-1">
                <div className="p-3 rounded-xl bg-slate-50">
                  <span className="text-[11px] text-slate-500 block">3-Month Starter</span>
                  <strong className="text-sm font-mono tabular-nums text-slate-900">
                    {formatNaira(essentialNum * 3)}
                  </strong>
                </div>
                <div className="p-3 rounded-xl bg-emerald-50/70">
                  <span className="text-[11px] text-emerald-800 block">6-Month Safe Buffer</span>
                  <strong className="text-sm font-mono tabular-nums text-emerald-900">
                    {formatNaira(essentialNum * 6)}
                  </strong>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200/80 p-5 space-y-3">
              <p className="text-xs font-semibold text-emerald-700">Calculator 02</p>
              <h3 className="text-sm font-bold text-slate-900">
                Debt Payoff Timeline Estimator
              </h3>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs text-slate-500 mb-1">Total Debt (₦)</label>
                  <input
                    type="number"
                    value={calcDebtTotal}
                    onChange={(e) => setCalcDebtTotal(e.target.value)}
                    className="w-full min-h-[38px] px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-500 mb-1">Monthly Payment (₦)</label>
                  <input
                    type="number"
                    value={calcDebtMonthly}
                    onChange={(e) => setCalcDebtMonthly(e.target.value)}
                    className="w-full min-h-[38px] px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono"
                  />
                </div>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 flex items-center justify-between">
                <span className="text-xs text-slate-600">Estimated Payoff Time</span>
                <strong className="text-sm font-mono tabular-nums text-slate-900">
                  {debtMonths} {debtMonths === 1 ? 'Month' : 'Months'}
                </strong>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* TAB 4: VERIFIED NIGERIAN GRANTS, FELLOWSHIPS & LOANS              */}
      {/* ================================================================= */}
      {activeTab === 'opportunities' && (
        <div className="space-y-5">
          <IosLargeHeader
            kicker="Scam-Free Official Directory"
            title="Verified Grants & Opportunities"
            subtitle="Curated Nigerian federal, state, and private opportunities. Never pay anyone to apply for a grant."
          />

          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {['All', 'Grants', 'Training', 'SME Loans', 'Student Support', 'State Funds'].map(
              (cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedOppCategory(cat)}
                  className={`min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    selectedOppCategory === cat
                      ? 'bg-slate-900 text-white'
                      : 'bg-white text-slate-700 border border-slate-200/80 hover:bg-slate-100'
                  }`}
                >
                  {cat}
                </button>
              )
            )}
          </div>

          {filteredOpportunities.length === 0 ? (
            <IosEmptyState
              title="No opportunities in this category"
              description="Switch back to All to view verified federal and private programs."
              actionLabel="Show All"
              onAction={() => setSelectedOppCategory('All')}
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredOpportunities.map((opp) => {
                const isSaved = savedOppIds.includes(opp.id);
                return (
                  <div
                    key={opp.id}
                    className="bg-white rounded-2xl border border-slate-200/80 p-5 flex flex-col justify-between space-y-4"
                  >
                    <div className="space-y-2">
                      {/* Quiet Unboxed Metadata Kicker */}
                      <div className="flex items-center justify-between text-xs text-slate-500">
                        <span>
                          <strong className="text-emerald-700">{opp.category}</strong> ·{' '}
                          {opp.location}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleToggleSaveOpportunity(opp.id)}
                          className={`flex items-center gap-1 font-semibold cursor-pointer ${
                            isSaved ? 'text-emerald-700' : 'text-slate-400 hover:text-slate-700'
                          }`}
                        >
                          <Bookmark className={`w-3.5 h-3.5 ${isSaved ? 'fill-emerald-700' : ''}`} />
                          <span>{isSaved ? 'Saved' : 'Save'}</span>
                        </button>
                      </div>

                      <h3 className="text-base font-bold text-slate-900">{opp.title}</h3>
                      <p className="text-xs text-slate-600 leading-relaxed">{opp.description}</p>
                      <p className="text-[11px] text-slate-500">
                        <strong>Eligibility:</strong> {opp.eligibility}
                      </p>
                    </div>

                    <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                      <span className="text-slate-500 truncate max-w-[180px]">
                        Source: <strong className="text-slate-800">{opp.officialSource}</strong>
                      </span>
                      <a
                        href={opp.applicationLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="min-h-[36px] px-3.5 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl font-semibold flex items-center gap-1.5 whitespace-nowrap ios-press"
                      >
                        <span>Official Portal</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ================================================================= */}
      {/* TAB 5: AI FINANCIAL LITERACY & BUDGETING COACH                    */}
      {/* ================================================================= */}
      {activeTab === 'ai-advisor' && (
        <div className="space-y-5">
          <IosLargeHeader
            kicker="Educational Financial Coach"
            title="Learn & Ask NairaHelp Coach"
            subtitle="Practical Nigerian budgeting, emergency reserve, and small-business cash-flow guidance."
          />

          <div className="bg-white rounded-3xl border border-slate-200/80 p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap gap-2">
              {[
                'How do I build a 3-month emergency fund on ₦250,000 monthly income?',
                'How can I separate my small business money from personal family expenses?',
                'Best way to save monthly toward annual house rent in Port Harcourt?',
              ].map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => {
                    setAiQuestion(q);
                    handleAskAiAdvisor(q);
                  }}
                  className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200/80 text-xs font-medium text-slate-700 text-left cursor-pointer transition-colors"
                >
                  {q}
                </button>
              ))}
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5">
              <input
                type="text"
                value={aiQuestion}
                onChange={(e) => setAiQuestion(e.target.value)}
                placeholder="Ask a budgeting, savings, or business cash-flow question..."
                className="flex-1 min-h-[44px] px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900"
              />
              <button
                type="button"
                disabled={aiLoading}
                onClick={() => handleAskAiAdvisor()}
                className="min-h-[44px] px-5 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs sm:text-sm font-semibold flex items-center justify-center gap-1.5 cursor-pointer ios-press whitespace-nowrap"
              >
                <Sparkles className="w-4 h-4" />
                <span>{aiLoading ? 'Analyzing...' : 'Get Guidance'}</span>
              </button>
            </div>

            {aiResponse && (
              <div className="mt-4 pt-4 border-t border-slate-100 space-y-4">
                <div>
                  <h3 className="text-base font-bold text-slate-900">{aiResponse.headline}</h3>
                  <p className="text-xs sm:text-sm text-slate-700 mt-1 leading-relaxed">
                    {aiResponse.summary}
                  </p>
                </div>

                {Array.isArray(aiResponse.actionSteps) && (
                  <div className="space-y-2">
                    <h4 className="text-xs font-bold text-slate-900">Recommended Action Steps</h4>
                    <div className="space-y-1.5">
                      {aiResponse.actionSteps.map((step: string, i: number) => (
                        <div key={i} className="p-3 rounded-xl bg-slate-50 text-xs text-slate-700">
                          <strong className="font-mono text-emerald-700 mr-1.5">0{i + 1}.</strong>
                          {step}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="p-3 rounded-xl bg-slate-100 text-[11px] text-slate-500 flex items-start gap-2">
                  <Info className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                  <span>{aiResponse.disclaimer}</span>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
