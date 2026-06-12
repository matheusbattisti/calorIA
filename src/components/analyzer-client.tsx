"use client";

import NextImage from "next/image";
import { MealUploader } from "@/components/meal-uploader";
import {
  DEFAULT_DAILY_CALORIE_GOAL,
  type MealAnalysis,
  type MealType,
  type SavedMealAnalysis,
} from "@/types/analysis";
import {
  FormEvent,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type RefObject,
} from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

const STORAGE_KEYS = {
  history: "caloria.history",
  calorieGoal: "caloria.dailyCalorieGoal",
};

const MEAL_TYPES: Array<{ value: MealType; label: string }> = [
  { value: "cafe-da-manha", label: "Café da manhã" },
  { value: "almoco", label: "Almoço" },
  { value: "jantar", label: "Jantar" },
  { value: "lanche", label: "Lanche" },
];

const PERIOD_OPTIONS: Array<{ value: HistoryPeriod; label: string }> = [
  { value: "today", label: "Hoje" },
  { value: "7d", label: "Últimos 7 dias" },
  { value: "30d", label: "Últimos 30 dias" },
  { value: "custom", label: "Intervalo customizado" },
];

const SORT_OPTIONS: Array<{ value: HistorySort; label: string }> = [
  { value: "recent", label: "Mais recente" },
  { value: "mostCaloric", label: "Mais calórica" },
  { value: "leastCaloric", label: "Menos calórica" },
];

type HistoryPeriod = "today" | "7d" | "30d" | "custom";
type HistorySort = "recent" | "mostCaloric" | "leastCaloric";

interface HistoryFilters {
  search: string;
  mealType: MealType | "todos";
  period: HistoryPeriod;
  startDate: string;
  endDate: string;
  minCalories: number;
  maxCalories: number;
  sort: HistorySort;
}

interface DailyCaloriePoint {
  date: string;
  label: string;
  calorias: number;
}

interface HistorySummary {
  totalCalories: number;
  averageCalories: number;
  averageProteins: number;
  averageCarbs: number;
  averageFats: number;
  count: number;
}

const INITIAL_FILTERS: HistoryFilters = {
  search: "",
  mealType: "todos",
  period: "today",
  startDate: toLocalDateInput(new Date()),
  endDate: toLocalDateInput(new Date()),
  minCalories: 0,
  maxCalories: 5000,
  sort: "recent",
};

export function AnalyzerClient() {
  const [file, setFile] = useState<File | null>(null);
  const [mealType, setMealType] = useState<MealType>("almoco");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<MealAnalysis | null>(null);
  const [history, setHistory] = useState<SavedMealAnalysis[]>([]);
  const [dailyCalorieGoal, setDailyCalorieGoal] = useState(DEFAULT_DAILY_CALORIE_GOAL);
  const [filters, setFilters] = useState<HistoryFilters>(INITIAL_FILTERS);
  const importInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const savedHistory = safeReadJson<SavedMealAnalysis[]>(STORAGE_KEYS.history, []);
    const savedGoal = Number(localStorage.getItem(STORAGE_KEYS.calorieGoal));
    const validHistory = Array.isArray(savedHistory) ? savedHistory.filter(isSavedMealAnalysis) : [];

    setHistory(validHistory);
    setDailyCalorieGoal(Number.isFinite(savedGoal) && savedGoal > 0 ? savedGoal : DEFAULT_DAILY_CALORIE_GOAL);
  }, []);

  const todayCalories = useMemo(() => {
    const today = toLocalDateInput(new Date());
    return history
      .filter((item) => item.data.slice(0, 10) === today)
      .reduce((total, item) => total + item.totais.calorias, 0);
  }, [history]);

  const calorieProgress = useMemo(() => {
    return Math.min(100, Math.round((todayCalories / dailyCalorieGoal) * 100));
  }, [dailyCalorieGoal, todayCalories]);

  const filteredHistory = useMemo(() => filterHistory(history, filters), [filters, history]);
  const historySummary = useMemo(() => summarizeHistory(filteredHistory), [filteredHistory]);
  const dailyCalories = useMemo(() => buildDailyCaloriePoints(filteredHistory, filters), [filters, filteredHistory]);

  const handleFileSelected = useCallback((nextFile: File) => {
    setFile(nextFile);
    setAnalysis(null);
    setError(null);
  }, []);

  const handleGoalChange = (event: ChangeEvent<HTMLInputElement>) => {
    const nextGoal = Number(event.target.value);

    if (!Number.isFinite(nextGoal) || nextGoal <= 0) return;

    setDailyCalorieGoal(nextGoal);
    localStorage.setItem(STORAGE_KEYS.calorieGoal, String(Math.round(nextGoal)));
  };

  const persistHistory = useCallback((nextHistory: SavedMealAnalysis[]) => {
    setHistory(nextHistory);
    localStorage.setItem(STORAGE_KEYS.history, JSON.stringify(nextHistory));
  }, []);

  const handleDeleteMeal = useCallback(
    (id: string) => {
      if (!window.confirm("Excluir esta refeição do histórico?")) return;
      persistHistory(history.filter((item) => item.id !== id));
    },
    [history, persistHistory],
  );

  const handleClearHistory = useCallback(() => {
    if (!window.confirm("Tem certeza? Isso apagará todo o histórico salvo neste navegador.")) return;
    persistHistory([]);
  }, [persistHistory]);

  const handleExportHistory = useCallback(() => {
    const backup = JSON.stringify(history, null, 2);
    const blob = new Blob([backup], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = `caloria-historico-${toLocalDateInput(new Date())}.json`;
    link.click();

    URL.revokeObjectURL(url);
  }, [history]);

  const handleImportHistory = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!window.confirm("Importar este backup substituirá o histórico atual. Continuar?")) {
      event.currentTarget.value = "";
      return;
    }

    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as unknown;
      const importedHistory = Array.isArray(parsed) ? parsed : Array.isArray((parsed as { history?: unknown }).history) ? (parsed as { history: unknown[] }).history : [];
      const validHistory = importedHistory.filter(isSavedMealAnalysis);

      persistHistory(validHistory);
      setError(null);
    } catch {
      setError("Arquivo JSON inválido. Escolha um backup exportado pelo Caloria.");
    } finally {
      event.currentTarget.value = "";
    }
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();

    if (!file) {
      setError("Escolha uma foto antes de analisar.");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const formData = new FormData();
      formData.append("image", file);

      const response = await fetch("/api/analisar", {
        method: "POST",
        body: formData,
      });

      const payload = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(payload.error ?? "Não foi possível analisar a imagem.");
      }

      const nextAnalysis = payload.analysis as MealAnalysis;
      setAnalysis(nextAnalysis);

      const thumbnail = await compressImageToDataUrl(file).catch(async () => fileToDataUrl(file));
      const savedAnalysis: SavedMealAnalysis = {
        id: createId(),
        data: new Date().toISOString(),
        tipoRefeicao: mealType,
        miniatura: thumbnail,
        alimentos: nextAnalysis.alimentos,
        totais: nextAnalysis.totais,
      };

      persistHistory([savedAnalysis, ...history]);
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Erro inesperado ao analisar a imagem.");
    } finally {
      setLoading(false);
    }
  };

  const updateFilter = <Key extends keyof HistoryFilters>(key: Key, value: HistoryFilters[Key]) => {
    setFilters((current) => ({ ...current, [key]: value }));
  };

  return (
    <section className="py-10 sm:py-16">
      <div className="mx-auto max-w-3xl text-center">
        <p className="text-sm font-medium uppercase tracking-[0.35em] text-emerald-300">
          Analisador de refeições
        </p>
        <h1 className="mt-5 text-4xl font-semibold tracking-tight text-white sm:text-5xl">
          Analise calorias por foto
        </h1>
        <p className="mx-auto mt-5 max-w-2xl text-lg leading-8 text-slate-400">
          A imagem vai para a route handler do servidor, que chama a OpenRouter sem expor sua chave no navegador.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="mx-auto mt-10 grid gap-6 lg:grid-cols-[minmax(0,1.1fr)_minmax(360px,0.9fr)] lg:items-start">
        <div className="space-y-6">
          <div className="rounded-[2rem] border border-white/10 bg-slate-900/70 p-6 shadow-2xl shadow-black/30 backdrop-blur-xl">
            <label htmlFor="meal-type" className="mb-3 block text-sm font-medium text-slate-300">
              Tipo de refeição
            </label>
            <select
              id="meal-type"
              value={mealType}
              onChange={(event) => setMealType(event.target.value as MealType)}
              className="w-full rounded-2xl border border-slate-700 bg-slate-950 px-4 py-3 text-slate-100 outline-none transition focus:border-emerald-300 focus:ring-2 focus:ring-emerald-300/20"
            >
              {MEAL_TYPES.map((type) => (
                <option key={type.value} value={type.value}>
                  {type.label}
                </option>
              ))}
            </select>

            <div className="mt-6">
              <MealUploader onFileSelected={handleFileSelected} />
            </div>

            <button
              type="submit"
              disabled={loading || !file}
              className="mt-6 flex w-full items-center justify-center rounded-full bg-emerald-300 px-6 py-4 font-semibold text-slate-950 shadow-[0_0_34px_rgba(52,211,153,0.28)] transition hover:bg-emerald-200 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading ? (
                <span className="flex items-center gap-3">
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-slate-950 border-t-transparent" />
                  Analisando foto…
                </span>
              ) : (
                "Analisar com IA"
              )}
            </button>

            {error ? (
              <p className="mt-4 rounded-2xl border border-rose-300/20 bg-rose-300/10 px-4 py-3 text-sm text-rose-200">
                {error}
              </p>
            ) : null}
          </div>

          {analysis ? <AnalysisResult analysis={analysis} /> : null}
        </div>

        <div className="space-y-6">
          <GoalPanel
            todayCalories={todayCalories}
            dailyCalorieGoal={dailyCalorieGoal}
            calorieProgress={calorieProgress}
            onGoalChange={handleGoalChange}
          />

          <HistoryPanel
            history={history}
            filteredHistory={filteredHistory}
            filters={filters}
            summary={historySummary}
            dailyCalories={dailyCalories}
            onUpdateFilter={updateFilter}
            onDeleteMeal={handleDeleteMeal}
            onClearHistory={handleClearHistory}
            onExportHistory={handleExportHistory}
            onImportHistory={handleImportHistory}
            importInputRef={importInputRef}
          />
        </div>
      </form>
    </section>
  );
}

function AnalysisResult({ analysis }: { analysis: MealAnalysis }) {
  return (
    <section className="rounded-[2rem] border border-white/10 bg-slate-900/70 p-6 shadow-2xl shadow-black/30 backdrop-blur-xl">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-emerald-300">Resultado</p>
          <h2 className="mt-2 text-2xl font-semibold tracking-tight text-white">Alimentos identificados</h2>
        </div>
        <span className="rounded-full bg-emerald-300/10 px-3 py-1 text-sm text-emerald-200 ring-1 ring-emerald-300/20">
          {analysis.alimentos.length} itens
        </span>
      </div>

      <div className="mt-6 grid gap-3 sm:grid-cols-2">
        {analysis.alimentos.map((food, index) => (
          <div key={`${food.nome}-${index}`} className="rounded-3xl border border-white/10 bg-white/[0.04] p-5">
            <p className="font-medium text-white">{food.nome}</p>
            <p className="mt-1 text-sm text-slate-400">{food.quantidade}</p>
            <p className="mt-4 text-2xl font-semibold text-emerald-200">{food.calorias} kcal</p>
          </div>
        ))}
      </div>

      <div className="mt-6 grid gap-3 sm:grid-cols-4">
        <TotalCard label="Calorias" value={`${analysis.totais.calorias}`} suffix="kcal" />
        <TotalCard label="Proteínas" value={analysis.totais.proteinas.toFixed(1)} suffix="g" />
        <TotalCard label="Carboidratos" value={analysis.totais.carboidratos.toFixed(1)} suffix="g" />
        <TotalCard label="Gorduras" value={analysis.totais.gorduras.toFixed(1)} suffix="g" />
      </div>
    </section>
  );
}

function GoalPanel({
  todayCalories,
  dailyCalorieGoal,
  calorieProgress,
  onGoalChange,
}: {
  todayCalories: number;
  dailyCalorieGoal: number;
  calorieProgress: number;
  onGoalChange: (event: ChangeEvent<HTMLInputElement>) => void;
}) {
  const remainingCalories = dailyCalorieGoal - todayCalories;

  return (
    <div className="rounded-[2rem] border border-white/10 bg-slate-900/70 p-6 shadow-2xl shadow-black/30 backdrop-blur-xl">
      <p className="text-sm font-medium text-emerald-300">Meta do dia</p>
      <div className="mt-5 flex items-center justify-center">
        <CalorieRing progress={calorieProgress} />
      </div>

      <div className="mt-6 text-center">
        <p className="text-4xl font-semibold tracking-tight text-white">{todayCalories}</p>
        <p className="mt-1 text-sm text-slate-400">kcal consumidas hoje</p>
      </div>

      <div className="mt-6 grid gap-3 sm:grid-cols-3">
        <SidebarStat label="Meta" value={dailyCalorieGoal} />
        <SidebarStat label="Restante" value={Math.max(0, remainingCalories)} />
        <SidebarStat label="Progresso" value={`${calorieProgress}%`} />
      </div>

      <label className="mt-6 block text-sm font-medium text-slate-300" htmlFor="daily-goal">
        Meta editável
      </label>
      <input
        id="daily-goal"
        type="number"
        min={500}
        step={50}
        value={dailyCalorieGoal}
        onChange={onGoalChange}
        className="mt-2 w-full rounded-2xl border border-slate-700 bg-slate-950 px-4 py-3 text-slate-100 outline-none transition focus:border-emerald-300 focus:ring-2 focus:ring-emerald-300/20"
      />
    </div>
  );
}

function HistoryPanel({
  history,
  filteredHistory,
  filters,
  summary,
  dailyCalories,
  onUpdateFilter,
  onDeleteMeal,
  onClearHistory,
  onExportHistory,
  onImportHistory,
  importInputRef,
}: {
  history: SavedMealAnalysis[];
  filteredHistory: SavedMealAnalysis[];
  filters: HistoryFilters;
  summary: HistorySummary;
  dailyCalories: DailyCaloriePoint[];
  onUpdateFilter: <Key extends keyof HistoryFilters>(key: Key, value: HistoryFilters[Key]) => void;
  onDeleteMeal: (id: string) => void;
  onClearHistory: () => void;
  onExportHistory: () => void;
  onImportHistory: (event: ChangeEvent<HTMLInputElement>) => void;
  importInputRef: RefObject<HTMLInputElement | null>;
}) {
  return (
    <section className="rounded-[2rem] border border-white/10 bg-slate-900/70 p-6 shadow-2xl shadow-black/30 backdrop-blur-xl">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-emerald-300">Histórico</p>
          <h2 className="mt-2 text-2xl font-semibold tracking-tight text-white">Painel de refeições</h2>
        </div>
        <span className="rounded-full bg-slate-800 px-3 py-1 text-sm text-slate-400">
          {filteredHistory.length}/{history.length}
        </span>
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        <label className="block">
          <span className="mb-2 block text-sm font-medium text-slate-300">Buscar alimento</span>
          <input
            value={filters.search}
            onChange={(event) => onUpdateFilter("search", event.target.value)}
            placeholder="Ex: arroz, frango, salada…"
            className="w-full rounded-2xl border border-slate-700 bg-slate-950 px-4 py-3 text-slate-100 outline-none transition placeholder:text-slate-600 focus:border-emerald-300 focus:ring-2 focus:ring-emerald-300/20"
          />
        </label>

        <label className="block">
          <span className="mb-2 block text-sm font-medium text-slate-300">Ordenação</span>
          <select
            value={filters.sort}
            onChange={(event) => onUpdateFilter("sort", event.target.value as HistorySort)}
            className="w-full rounded-2xl border border-slate-700 bg-slate-950 px-4 py-3 text-slate-100 outline-none transition focus:border-emerald-300 focus:ring-2 focus:ring-emerald-300/20"
          >
            {SORT_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>

        <label className="block">
          <span className="mb-2 block text-sm font-medium text-slate-300">Tipo de refeição</span>
          <select
            value={filters.mealType}
            onChange={(event) => onUpdateFilter("mealType", event.target.value as MealType | "todos")}
            className="w-full rounded-2xl border border-slate-700 bg-slate-950 px-4 py-3 text-slate-100 outline-none transition focus:border-emerald-300 focus:ring-2 focus:ring-emerald-300/20"
          >
            <option value="todos">Todos os tipos</option>
            {MEAL_TYPES.map((type) => (
              <option key={type.value} value={type.value}>
                {type.label}
              </option>
            ))}
          </select>
        </label>

        <label className="block">
          <span className="mb-2 block text-sm font-medium text-slate-300">Período</span>
          <select
            value={filters.period}
            onChange={(event) => onUpdateFilter("period", event.target.value as HistoryPeriod)}
            className="w-full rounded-2xl border border-slate-700 bg-slate-950 px-4 py-3 text-slate-100 outline-none transition focus:border-emerald-300 focus:ring-2 focus:ring-emerald-300/20"
          >
            {PERIOD_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>

        {filters.period === "custom" ? (
          <>
            <label className="block">
              <span className="mb-2 block text-sm font-medium text-slate-300">Data inicial</span>
              <input
                type="date"
                value={filters.startDate}
                onChange={(event) => onUpdateFilter("startDate", event.target.value)}
                className="w-full rounded-2xl border border-slate-700 bg-slate-950 px-4 py-3 text-slate-100 outline-none transition focus:border-emerald-300 focus:ring-2 focus:ring-emerald-300/20"
              />
            </label>
            <label className="block">
              <span className="mb-2 block text-sm font-medium text-slate-300">Data final</span>
              <input
                type="date"
                value={filters.endDate}
                onChange={(event) => onUpdateFilter("endDate", event.target.value)}
                className="w-full rounded-2xl border border-slate-700 bg-slate-950 px-4 py-3 text-slate-100 outline-none transition focus:border-emerald-300 focus:ring-2 focus:ring-emerald-300/20"
              />
            </label>
          </>
        ) : null}

        <div className="rounded-3xl border border-white/10 bg-slate-950/60 p-4 sm:col-span-2">
          <div className="flex items-center justify-between gap-4">
            <span className="text-sm font-medium text-slate-300">Faixa de calorias</span>
            <span className="text-sm text-slate-400">
              {filters.minCalories}–{filters.maxCalories} kcal
            </span>
          </div>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <input
              type="range"
              min={0}
              max={5000}
              step={50}
              value={filters.minCalories}
              onChange={(event) =>
                onUpdateFilter("minCalories", Math.min(Number(event.target.value), filters.maxCalories))
              }
              className="accent-emerald-300"
            />
            <input
              type="range"
              min={0}
              max={5000}
              step={50}
              value={filters.maxCalories}
              onChange={(event) =>
                onUpdateFilter("maxCalories", Math.max(Number(event.target.value), filters.minCalories))
              }
              className="accent-emerald-300"
            />
          </div>
        </div>
      </div>

      <div className="mt-5 flex flex-wrap gap-3">
        <button
          type="button"
          onClick={() => {
            onUpdateFilter("search", "");
            onUpdateFilter("mealType", "todos");
            onUpdateFilter("period", "today");
          }}
          className="rounded-full border border-white/10 px-4 py-2 text-sm font-medium text-slate-300 transition hover:border-emerald-300/40 hover:text-emerald-200"
        >
          Limpar filtros
        </button>
        <button
          type="button"
          onClick={onExportHistory}
          disabled={history.length === 0}
          className="rounded-full border border-white/10 px-4 py-2 text-sm font-medium text-slate-300 transition hover:border-emerald-300/40 hover:text-emerald-200 disabled:cursor-not-allowed disabled:opacity-50"
        >
          Exportar JSON
        </button>
        <button
          type="button"
          onClick={() => importInputRef.current?.click()}
          className="rounded-full border border-white/10 px-4 py-2 text-sm font-medium text-slate-300 transition hover:border-emerald-300/40 hover:text-emerald-200"
        >
          Importar JSON
        </button>
        <button
          type="button"
          onClick={onClearHistory}
          disabled={history.length === 0}
          className="rounded-full border border-rose-300/20 px-4 py-2 text-sm font-medium text-rose-200 transition hover:border-rose-300/50 disabled:cursor-not-allowed disabled:opacity-50"
        >
          Limpar histórico
        </button>
        <input
          ref={importInputRef}
          type="file"
          accept="application/json,.json"
          className="hidden"
          onChange={onImportHistory}
        />
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-4">
        <SummaryCard label="Total kcal" value={summary.totalCalories} />
        <SummaryCard label="Média kcal" value={summary.averageCalories} />
        <SummaryCard label="Proteína média" value={`${summary.averageProteins.toFixed(1)}g`} />
        <SummaryCard label="Carb./Gord. média" value={`${summary.averageCarbs.toFixed(1)}g / ${summary.averageFats.toFixed(1)}g`} />
      </div>

      <div className="mt-6 rounded-3xl border border-white/10 bg-slate-950/60 p-4">
        <div className="mb-3 flex items-center justify-between gap-4">
          <div>
            <p className="text-sm font-medium text-emerald-300">Calorias por dia</p>
            <p className="text-xs text-slate-500">{periodLabel(filters.period)}</p>
          </div>
          <p className="text-sm text-slate-400">{summary.count} {summary.count === 1 ? "refeição" : "refeições"}</p>
        </div>
        <div>
          {dailyCalories.length === 0 ? (
            <div className="grid h-full place-items-center text-sm text-slate-500">
              Sem dados para este filtro.
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={224}>
              <BarChart data={dailyCalories} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.16)" vertical={false} />
                <XAxis dataKey="label" tick={{ fill: "#94a3b8", fontSize: 12 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: "#94a3b8", fontSize: 12 }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    background: "#020617",
                    border: "1px solid rgba(255,255,255,0.12)",
                    borderRadius: 16,
                    color: "#e2e8f0",
                  }}
                />
                <Bar dataKey="calorias" fill="#34d399" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      <div className="mt-6 space-y-3">
        {filteredHistory.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-slate-700 bg-slate-950/60 p-8 text-center">
            <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-slate-800 text-2xl text-slate-500">
              ↧
            </div>
            <p className="mt-5 text-lg font-medium text-slate-200">Nenhuma refeição encontrada</p>
            <p className="mt-2 text-sm leading-6 text-slate-500">
              Ajuste os filtros ou analise uma nova refeição.
            </p>
          </div>
        ) : (
          filteredHistory.map((item) => (
            <article key={item.id} className="overflow-hidden rounded-3xl border border-white/10 bg-slate-950/60">
              <div className="grid gap-4 p-4 sm:grid-cols-[96px_1fr]">
                <div className="relative h-24 overflow-hidden rounded-2xl sm:h-full">
                  <NextImage src={item.miniatura} alt="" fill unoptimized className="object-cover" />
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="font-medium text-white">{mealTypeLabel(item.tipoRefeicao)}</p>
                      <p className="mt-1 text-xs text-slate-500">{formatDateTime(item.data)}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onDeleteMeal(item.id)}
                      className="rounded-full border border-rose-300/20 px-3 py-1 text-xs font-medium text-rose-200 transition hover:border-rose-300/50"
                    >
                      Excluir
                    </button>
                  </div>

                  <p className="mt-3 text-sm text-slate-400">
                    {item.alimentos.map((food) => food.nome).join(", ") || "Sem alimentos identificados"}
                  </p>

                  <div className="mt-4 grid grid-cols-4 gap-2 text-center text-xs">
                    <MacroPill label="kcal" value={item.totais.calorias} />
                    <MacroPill label="P" value={item.totais.proteinas} suffix="g" />
                    <MacroPill label="C" value={item.totais.carboidratos} suffix="g" />
                    <MacroPill label="G" value={item.totais.gorduras} suffix="g" />
                  </div>
                </div>
              </div>
            </article>
          ))
        )}
      </div>
    </section>
  );
}

function CalorieRing({ progress }: { progress: number }) {
  const size = 176;
  const stroke = 14;
  const radius = (size - stroke) / 2;
  const circumference = radius * 2 * Math.PI;
  const offset = circumference - (progress / 100) * circumference;

  return (
    <div className="relative grid h-44 w-44 place-items-center">
      <svg width={size} height={size} className="rotate-[-90deg]">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="rgba(148,163,184,0.18)"
          strokeWidth={stroke}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="rgb(52,211,153)"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          className="transition-all duration-500"
        />
      </svg>
      <div className="absolute text-center">
        <p className="text-3xl font-semibold tracking-tight text-white">{progress}%</p>
        <p className="text-xs text-slate-500">da meta</p>
      </div>
    </div>
  );
}

function TotalCard({ label, value, suffix }: { label: string; value: string; suffix: string }) {
  return (
    <div className="rounded-3xl border border-white/10 bg-white/[0.04] p-5">
      <p className="text-sm text-slate-400">{label}</p>
      <p className="mt-3 text-2xl font-semibold tracking-tight text-white">
        {value} <span className="text-sm font-medium text-slate-500">{suffix}</span>
      </p>
    </div>
  );
}

function SidebarStat({ label, value }: { label: string; value: number | string }) {
  return (
    <div className="rounded-2xl bg-slate-950/70 p-4 text-center">
      <p className="text-lg font-semibold text-white">{value}</p>
      <p className="mt-1 text-xs text-slate-500">{label}</p>
    </div>
  );
}

function SummaryCard({ label, value }: { label: string; value: number | string }) {
  return (
    <div className="rounded-3xl border border-white/10 bg-slate-950/60 p-4">
      <p className="text-sm text-slate-500">{label}</p>
      <p className="mt-2 text-2xl font-semibold tracking-tight text-white">{value}</p>
    </div>
  );
}

function MacroPill({ label, value, suffix }: { label: string; value: number | string; suffix?: string }) {
  return (
    <div className="rounded-2xl bg-white/[0.04] p-2">
      <p className="text-[10px] uppercase tracking-wide text-slate-500">{label}</p>
      <p className="mt-1 font-semibold text-slate-200">
        {value}
        {suffix ? <span className="text-slate-500"> {suffix}</span> : null}
      </p>
    </div>
  );
}

function filterHistory(history: SavedMealAnalysis[], filters: HistoryFilters) {
  const search = normalizeText(filters.search);
  const range = getPeriodRange(filters);
  const start = startOfDay(range.start).getTime();
  const end = endOfDay(range.end).getTime();

  return history
    .filter((item) => {
      const itemDate = new Date(item.data).getTime();
      const matchesPeriod = itemDate >= start && itemDate <= end;
      const matchesType = filters.mealType === "todos" || item.tipoRefeicao === filters.mealType;
      const matchesSearch =
        search.length === 0 ||
        item.alimentos.some((food) => normalizeText(food.nome).includes(search));
      const matchesCalories =
        item.totais.calorias >= filters.minCalories && item.totais.calorias <= filters.maxCalories;

      return matchesPeriod && matchesType && matchesSearch && matchesCalories;
    })
    .sort((a, b) => {
      if (filters.sort === "mostCaloric") return b.totais.calorias - a.totais.calorias;
      if (filters.sort === "leastCaloric") return a.totais.calorias - b.totais.calorias;
      return new Date(b.data).getTime() - new Date(a.data).getTime();
    });
}

function summarizeHistory(history: SavedMealAnalysis[]): HistorySummary {
  if (history.length === 0) {
    return {
      totalCalories: 0,
      averageCalories: 0,
      averageProteins: 0,
      averageCarbs: 0,
      averageFats: 0,
      count: 0,
    };
  }

  const totals = history.reduce(
    (acc, item) => {
      acc.calories += item.totais.calorias;
      acc.proteins += item.totais.proteinas;
      acc.carbs += item.totais.carboidratos;
      acc.fats += item.totais.gorduras;
      return acc;
    },
    { calories: 0, proteins: 0, carbs: 0, fats: 0 },
  );

  return {
    totalCalories: Math.round(totals.calories),
    averageCalories: Math.round(totals.calories / history.length),
    averageProteins: totals.proteins / history.length,
    averageCarbs: totals.carbs / history.length,
    averageFats: totals.fats / history.length,
    count: history.length,
  };
}

function buildDailyCaloriePoints(history: SavedMealAnalysis[], filters: HistoryFilters): DailyCaloriePoint[] {
  const range = getPeriodRange(filters);
  const days = getDaysInRange(range.start, range.end);
  const caloriesByDate = new Map<string, number>();

  history.forEach((item) => {
    const dateKey = toLocalDateInput(new Date(item.data));
    caloriesByDate.set(dateKey, (caloriesByDate.get(dateKey) ?? 0) + item.totais.calorias);
  });

  return days.map((date) => ({
    date,
    label: formatShortDate(new Date(date)),
    calorias: caloriesByDate.get(date) ?? 0,
  }));
}

function getPeriodRange(filters: HistoryFilters) {
  const today = startOfDay(new Date());

  if (filters.period === "today") {
    return { start: today, end: today };
  }

  if (filters.period === "7d") {
    return { start: addDays(today, -6), end: today };
  }

  if (filters.period === "30d") {
    return { start: addDays(today, -29), end: today };
  }

  const startDate = parseDateInput(filters.startDate) ?? addDays(today, -6);
  const endDate = parseDateInput(filters.endDate) ?? today;

  return {
    start: startDate <= endDate ? startDate : endDate,
    end: startDate <= endDate ? endDate : startDate,
  };
}

function getDaysInRange(start: Date, end: Date) {
  const days: string[] = [];
  let cursor = startOfDay(start);
  const final = startOfDay(end);

  while (cursor <= final) {
    days.push(toLocalDateInput(cursor));
    cursor = addDays(cursor, 1);
  }

  return days;
}

function isSavedMealAnalysis(value: unknown): value is SavedMealAnalysis {
  if (!value || typeof value !== "object") return false;
  const item = value as Partial<SavedMealAnalysis>;

  return (
    typeof item.id === "string" &&
    typeof item.data === "string" &&
    isMealType(item.tipoRefeicao) &&
    typeof item.miniatura === "string" &&
    Array.isArray(item.alimentos) &&
    typeof item.totais === "object" &&
    item.totais !== null &&
    "calorias" in item.totais &&
    typeof item.totais.calorias === "number"
  );
}

function isMealType(value: unknown): value is MealType {
  return typeof value === "string" && MEAL_TYPES.some((type) => type.value === value);
}

function safeReadJson<T>(key: string, fallback: T): T {
  try {
    const value = localStorage.getItem(key);
    return value ? (JSON.parse(value) as T) : fallback;
  } catch {
    return fallback;
  }
}

function compressImageToDataUrl(file: File, maxSize = 420, quality = 0.72) {
  return new Promise<string>((resolve, reject) => {
    const image = new Image();
    const sourceUrl = URL.createObjectURL(file);

    image.onload = () => {
      const scale = Math.min(1, maxSize / Math.max(image.width, image.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(image.width * scale));
      canvas.height = Math.max(1, Math.round(image.height * scale));

      const context = canvas.getContext("2d");
      context?.drawImage(image, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(sourceUrl);

      try {
        resolve(canvas.toDataURL("image/jpeg", quality));
      } catch (error) {
        reject(error);
      }
    };

    image.onerror = () => {
      URL.revokeObjectURL(sourceUrl);
      reject(new Error("Não foi possível comprimir a imagem."));
    };

    image.src = sourceUrl;
  });
}

function fileToDataUrl(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("Não foi possível ler a imagem."));
    reader.readAsDataURL(file);
  });
}

function createId() {
  return globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function formatDateTime(value: string) {
  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));
}

function formatShortDate(value: Date) {
  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "2-digit",
  }).format(value);
}

function mealTypeLabel(value: MealType) {
  return MEAL_TYPES.find((type) => type.value === value)?.label ?? value;
}

function periodLabel(value: HistoryPeriod) {
  return PERIOD_OPTIONS.find((option) => option.value === value)?.label ?? value;
}

function normalizeText(value: string) {
  return value.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
}

function startOfDay(date: Date) {
  const next = new Date(date);
  next.setHours(0, 0, 0, 0);
  return next;
}

function endOfDay(date: Date) {
  const next = new Date(date);
  next.setHours(23, 59, 59, 999);
  return next;
}

function addDays(date: Date, days: number) {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

function parseDateInput(value: string) {
  if (!value) return null;
  const [year, month, day] = value.split("-").map(Number);
  if (!year || !month || !day) return null;
  return new Date(year, month - 1, day);
}

function toLocalDateInput(date: Date) {
  const offset = date.getTimezoneOffset();
  const local = new Date(date.getTime() - offset * 60_000);
  return local.toISOString().slice(0, 10);
}
