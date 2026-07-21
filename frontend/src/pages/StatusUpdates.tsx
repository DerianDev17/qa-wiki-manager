import { useMemo, useRef, useState, type ElementType } from "react";
import { useNavigate } from "react-router-dom";
import {
  AlertTriangle,
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  CircleDashed,
  Clock3,
  Goal,
  PauseCircle,
  Plus,
  Rocket,
  Send,
  ShieldCheck,
  Target,
} from "lucide-react";
import { useGtiStore } from "@/store/gtiStore";
import { buildCertificationPortfolio, type CertificationReportRow } from "@/utils/certificationAnalytics";
import { buildDashboardInsights } from "@/utils/dashboardInsights";
import { STATUS_COLORS, STATUS_LABELS } from "@/pages/certifications/constants";
import { cn } from "@/utils/cn";
import type { GtiCertification } from "@/types";

type ViewMode = "projects" | "goals";
type GoalHealth = "completed" | "on_track" | "at_risk" | "off_track";

interface PortfolioGoal {
  id: string;
  title: string;
  description: string;
  current: number;
  target: number;
  health: GoalHealth;
  href: string;
}

const CLOSED_STATUSES = new Set(["certificada", "no_certificada", "cerrada"]);

const HEALTH_STYLES: Record<GoalHealth, { label: string; color: string; bar: string }> = {
  completed: { label: "Completada", color: "text-blue-700 bg-blue-50 dark:bg-blue-950/40 dark:text-blue-300", bar: "bg-blue-500" },
  on_track: { label: "Según lo previsto", color: "text-emerald-700 bg-emerald-50 dark:bg-emerald-950/40 dark:text-emerald-300", bar: "bg-emerald-500" },
  at_risk: { label: "En riesgo", color: "text-amber-700 bg-amber-50 dark:bg-amber-950/40 dark:text-amber-300", bar: "bg-amber-500" },
  off_track: { label: "No según lo previsto", color: "text-rose-700 bg-rose-50 dark:bg-rose-950/40 dark:text-rose-300", bar: "bg-rose-500" },
};

function goalHealth(current: number, target: number): GoalHealth {
  if (current >= 100) return "completed";
  if (current >= target) return "on_track";
  if (current >= Math.max(0, target - 20)) return "at_risk";
  return "off_track";
}

function relativeDate(value: string) {
  const timestamp = new Date(value).getTime();
  if (Number.isNaN(timestamp)) return "Sin actualización";
  const days = Math.max(0, Math.floor((Date.now() - timestamp) / 86400000));
  if (days === 0) return "Actualizado hoy";
  if (days === 1) return "Actualizado ayer";
  if (days < 30) return `Actualizado hace ${days} días`;
  return new Intl.DateTimeFormat("es-EC", { day: "numeric", month: "short" }).format(new Date(value));
}

function periodLabel(mode: ViewMode, offset: number) {
  const date = new Date();
  if (mode === "projects") date.setDate(date.getDate() + offset * 7);
  else date.setMonth(date.getMonth() + offset);
  if (mode === "goals") return new Intl.DateTimeFormat("es-EC", { month: "long", year: "numeric" }).format(date);
  if (offset === 0) return "Esta semana";
  if (offset === -1) return "La semana pasada";
  if (offset === 1) return "La próxima semana";
  return new Intl.DateTimeFormat("es-EC", { day: "numeric", month: "long" }).format(date);
}

function ProgressBar({ value, tone = "bg-blue-500" }: { value: number; tone?: string }) {
  return (
    <div className="h-1.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800" aria-label={`${value}% completado`}>
      <div className={cn("h-full rounded-full transition-all", tone)} style={{ width: `${Math.min(100, Math.max(0, value))}%` }} />
    </div>
  );
}

function SummaryCard({ icon: Icon, value, label, detail, tone }: { icon: ElementType; value: number; label: string; detail: string; tone: "green" | "amber" | "rose" | "slate" | "blue" }) {
  const styles = {
    green: "text-emerald-600 bg-emerald-50 dark:bg-emerald-950/30 dark:text-emerald-300",
    amber: "text-amber-600 bg-amber-50 dark:bg-amber-950/30 dark:text-amber-300",
    rose: "text-rose-600 bg-rose-50 dark:bg-rose-950/30 dark:text-rose-300",
    slate: "text-slate-500 bg-slate-100 dark:bg-slate-800 dark:text-slate-300",
    blue: "text-blue-600 bg-blue-50 dark:bg-blue-950/30 dark:text-blue-300",
  }[tone];
  return (
    <article className="min-w-0 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
      <div className="flex items-start gap-3">
        <span className={cn("flex h-9 w-9 shrink-0 items-center justify-center rounded-lg", styles)}><Icon className="h-4 w-4" /></span>
        <div className="min-w-0">
          <p className="text-2xl font-bold tracking-tight text-slate-950 dark:text-white">{value}</p>
          <p className="mt-0.5 text-sm font-semibold text-slate-800 dark:text-slate-100">{label}</p>
          <p className="mt-1 text-xs leading-4 text-slate-500 dark:text-slate-400">{detail}</p>
        </div>
      </div>
    </article>
  );
}

function ProjectRow({ row, certification, onOpen }: { row: CertificationReportRow; certification?: GtiCertification; onOpen: () => void }) {
  return (
    <button type="button" onClick={onOpen} className="group grid w-full min-w-0 gap-4 rounded-xl border border-slate-200 bg-white p-4 text-left transition hover:border-blue-200 hover:shadow-sm sm:grid-cols-[minmax(0,1.2fr)_minmax(150px,0.8fr)_auto] sm:items-center dark:border-slate-800 dark:bg-slate-900 dark:hover:border-blue-900">
      <span className="min-w-0">
        <span className="block font-mono text-[10px] font-semibold uppercase tracking-wider text-blue-600 dark:text-blue-400">{row.code}</span>
        <span className="mt-1 block truncate text-sm font-semibold text-slate-950 group-hover:text-blue-700 dark:text-white dark:group-hover:text-blue-300">{row.name}</span>
        <span className="mt-1 block truncate text-xs text-slate-500">{row.tester} · {relativeDate(certification?.updatedAt || "")}</span>
      </span>
      <span className="min-w-0">
        <span className="mb-2 flex items-center justify-between gap-2 text-xs text-slate-500"><span>Ejecución</span><strong className="text-slate-700 dark:text-slate-200">{row.progressPercent}%</strong></span>
        <ProgressBar value={row.progressPercent} tone={row.riskReasons.length > 0 ? "bg-amber-500" : "bg-emerald-500"} />
      </span>
      <span className="flex items-center justify-between gap-2 sm:justify-end">
        <span className={cn("inline-flex max-w-full rounded-full px-2.5 py-1 text-xs font-medium", STATUS_COLORS[row.status])}>{STATUS_LABELS[row.status]}</span>
        <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" />
      </span>
    </button>
  );
}

function GoalCard({ goal, onOpen }: { goal: PortfolioGoal; onOpen: () => void }) {
  const style = HEALTH_STYLES[goal.health];
  return (
    <button type="button" onClick={onOpen} className="group w-full rounded-xl border border-slate-200 bg-white p-5 text-left transition hover:border-blue-200 hover:shadow-sm dark:border-slate-800 dark:bg-slate-900 dark:hover:border-blue-900">
      <div className="flex min-w-0 items-start gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-violet-50 text-violet-600 dark:bg-violet-950/40 dark:text-violet-300"><Target className="h-5 w-5" /></span>
        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-sm font-semibold text-slate-950 group-hover:text-blue-700 dark:text-white dark:group-hover:text-blue-300">{goal.title}</span>
            <span className={cn("rounded-full px-2.5 py-1 text-[11px] font-semibold", style.color)}>{style.label}</span>
          </span>
          <span className="mt-1 block text-xs leading-5 text-slate-500 dark:text-slate-400">{goal.description}</span>
          <span className="mt-4 block"><ProgressBar value={goal.current} tone={style.bar} /></span>
          <span className="mt-2 flex items-center justify-between text-xs text-slate-500"><span>Actual {goal.current}%</span><span>Meta {goal.target}%</span></span>
        </span>
      </div>
    </button>
  );
}

function SideList({ title, items, empty, onOpen }: { title: string; items: CertificationReportRow[]; empty: string; onOpen: (id: number) => void }) {
  return (
    <section>
      <h2 className="text-sm font-semibold text-slate-950 dark:text-white">{title}</h2>
      <div className="mt-3 space-y-2">
        {items.length > 0 ? items.slice(0, 4).map((item) => (
          <button key={item.id} type="button" onClick={() => onOpen(item.id)} className="flex w-full min-w-0 items-center gap-3 rounded-lg p-2 text-left transition hover:bg-slate-100 dark:hover:bg-slate-800">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-300"><ShieldCheck className="h-4 w-4" /></span>
            <span className="min-w-0 flex-1"><span className="block truncate text-xs font-semibold text-slate-800 dark:text-slate-100">{item.name}</span><span className="mt-0.5 block text-[11px] text-slate-500">{item.code}</span></span>
            <ChevronRight className="h-3.5 w-3.5 shrink-0 text-slate-400" />
          </button>
        )) : <p className="rounded-lg bg-slate-50 px-3 py-4 text-xs leading-5 text-slate-500 dark:bg-slate-950/50 dark:text-slate-400">{empty}</p>}
      </div>
    </section>
  );
}

export function StatusUpdatesPage() {
  const navigate = useNavigate();
  const certifications = useGtiStore((state) => state.certifications);
  const testCases = useGtiStore((state) => state.testCases);
  const defects = useGtiStore((state) => state.defects);
  const [mode, setMode] = useState<ViewMode>("projects");
  const [periodOffset, setPeriodOffset] = useState(0);
  const feedRef = useRef<HTMLDivElement>(null);

  const portfolio = useMemo(() => buildCertificationPortfolio(certifications, testCases, defects), [certifications, testCases, defects]);
  const insights = useMemo(() => buildDashboardInsights(portfolio.rows, certifications), [portfolio.rows, certifications]);
  const certificationById = useMemo(() => new Map(certifications.map((certification) => [certification.id, certification])), [certifications]);
  const activeRows = insights.activeRows;
  const overdueRows = activeRows.filter((row) => row.scheduleStatus === "overdue");
  const atRiskRows = activeRows.filter((row) => row.riskReasons.length > 0 && row.scheduleStatus !== "overdue");
  const onTrackRows = activeRows.filter((row) => row.riskReasons.length === 0);
  const noUpdateRows = activeRows.filter((row) => (certificationById.get(row.id)?.historialEstado.length || 0) === 0);
  const suspendedRows = activeRows.filter((row) => row.status === "suspendida");
  const completedRows = portfolio.rows.filter((row) => CLOSED_STATUSES.has(row.status));
  const recentRows = [...portfolio.rows].sort((a, b) => new Date(certificationById.get(b.id)?.createdAt || 0).getTime() - new Date(certificationById.get(a.id)?.createdAt || 0).getTime());

  const resolvedDefects = defects.filter((defect) => defect.estado === "cerrado" || defect.estado === "resuelto").length;
  const defectControl = defects.length > 0 ? Math.round((resolvedDefects / defects.length) * 100) : 100;
  const scheduleHealth = activeRows.length > 0 ? Math.round((activeRows.filter((row) => row.scheduleStatus !== "overdue").length / activeRows.length) * 100) : 100;
  const goals: PortfolioGoal[] = [
    { id: "execution", title: "Ejecución de casos", description: "Completar los casos planificados del portafolio activo.", current: portfolio.summary.executionPercent, target: 85, health: goalHealth(portfolio.summary.executionPercent, 85), href: "/time-reports" },
    { id: "documentation", title: "Documentación obligatoria", description: "Mantener listos los documentos requeridos para cada certificación.", current: insights.averageDocumentationPercent, target: 95, health: goalHealth(insights.averageDocumentationPercent, 95), href: "/certifications/documentation" },
    { id: "defects", title: "Control de defectos", description: "Resolver los defectos registrados antes del cierre de certificación.", current: defectControl, target: 90, health: goalHealth(defectControl, 90), href: "/defects" },
    { id: "schedule", title: "Cumplimiento del plan", description: "Conservar las certificaciones activas dentro de su plazo acordado.", current: scheduleHealth, target: 90, health: goalHealth(scheduleHealth, 90), href: "/time-reports" },
  ];
  const highlightedGoals = goals.filter((goal) => goal.health !== "completed");
  const completedGoals = goals.filter((goal) => goal.health === "completed");

  const openProject = (id: number) => navigate(`/certifications/${id}`);
  const updateTarget = insights.attentionRows[0] || activeRows[0] || portfolio.rows[0];

  return (
    <div className="min-h-full bg-slate-50/70 text-slate-950 dark:bg-slate-950 dark:text-white">
      <header className="border-b border-slate-200 bg-white px-4 pt-5 dark:border-slate-800 dark:bg-slate-900 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Actualizaciones de estado</h1>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Avance semanal de certificaciones y metas operativas de QA.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => feedRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })} className="inline-flex h-10 items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"><Clock3 className="h-4 w-4" /> Ponerme al día</button>
            <button type="button" onClick={() => updateTarget ? openProject(updateTarget.id) : navigate("/certifications/new")} className="inline-flex h-10 items-center gap-2 rounded-lg bg-blue-600 px-3.5 text-sm font-semibold text-white transition hover:bg-blue-700"><Send className="h-4 w-4" /> Escribir actualización</button>
          </div>
        </div>
        <div role="tablist" aria-label="Vista de actualizaciones" className="mt-5 flex gap-5">
          {([{"id":"projects","label":"Proyectos"},{"id":"goals","label":"Metas"}] as const).map((tab) => (
            <button key={tab.id} role="tab" aria-selected={mode === tab.id} type="button" onClick={() => { setMode(tab.id); setPeriodOffset(0); }} className={cn("border-b-2 px-1 pb-3 text-sm font-semibold transition", mode === tab.id ? "border-blue-600 text-blue-600 dark:text-blue-400" : "border-transparent text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white")}>{tab.label}</button>
          ))}
        </div>
      </header>

      <div className="grid min-w-0 xl:grid-cols-[minmax(0,1fr)_20rem]">
        <main className="min-w-0 px-4 py-6 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-5xl">
            <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-5">
              <div className="flex items-start gap-3">
                <span className={cn("flex h-9 w-9 shrink-0 items-center justify-center rounded-lg", mode === "projects" ? "bg-blue-50 text-blue-600 dark:bg-blue-950/40 dark:text-blue-300" : "bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-300")}>{mode === "projects" ? <Rocket className="h-4 w-4" /> : <Goal className="h-4 w-4" />}</span>
                <div className="min-w-0 flex-1">
                  <h2 className="text-sm font-semibold text-slate-950 dark:text-white">{mode === "projects" ? "Resumen semanal del portafolio" : "Metas operativas del equipo QA"}</h2>
                  <p className="mt-1 text-sm leading-6 text-slate-600 dark:text-slate-300">{mode === "projects" ? "Aquí verás los cambios recientes, riesgos y cierres de las certificaciones que sigue el equipo." : "Estas metas se calculan con la ejecución, documentación, defectos y fechas reales del portafolio."}</p>
                  <button type="button" onClick={() => navigate(mode === "projects" ? "/certifications/new" : "/time-reports")} className="mt-3 inline-flex items-center gap-2 text-sm font-semibold text-blue-600 hover:text-blue-700 dark:text-blue-400">{mode === "projects" ? <><Plus className="h-4 w-4" /> Crear proyecto</> : <><Target className="h-4 w-4" /> Revisar indicadores</>}<ArrowRight className="h-4 w-4" /></button>
                </div>
              </div>
            </section>

            <div className="mt-7 flex items-center justify-between gap-3">
              <button type="button" onClick={() => setPeriodOffset((value) => value - 1)} className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:hover:bg-slate-800" aria-label="Periodo anterior"><ChevronLeft className="h-4 w-4" /></button>
              <h2 className="text-center text-xl font-bold capitalize tracking-tight text-slate-950 dark:text-white">{periodLabel(mode, periodOffset)}</h2>
              <button type="button" onClick={() => setPeriodOffset((value) => value + 1)} className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:hover:bg-slate-800" aria-label="Periodo siguiente"><ChevronRight className="h-4 w-4" /></button>
            </div>

            {mode === "projects" ? (
              <>
                <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  <SummaryCard icon={CheckCircle2} value={onTrackRows.length} label="Según lo previsto" detail="Sin alertas operativas" tone="green" />
                  <SummaryCard icon={AlertTriangle} value={atRiskRows.length} label="En riesgo" detail="Requieren seguimiento" tone="amber" />
                  <SummaryCard icon={CalendarDays} value={overdueRows.length} label="Fuera de plazo" detail="Plan vencido" tone="rose" />
                  <SummaryCard icon={CircleDashed} value={noUpdateRows.length} label="Sin actualizaciones" detail="Sin historial registrado" tone="slate" />
                  <SummaryCard icon={PauseCircle} value={suspendedRows.length} label="Suspendidos" detail="En pausa operativa" tone="slate" />
                  <SummaryCard icon={ShieldCheck} value={completedRows.length} label="Completados" detail="Certificados o cerrados" tone="blue" />
                </div>
                <section ref={feedRef} className="mt-8 scroll-mt-4">
                  <div className="flex items-end justify-between gap-3"><div><h2 className="text-lg font-bold text-slate-950 dark:text-white">Proyectos que sigues</h2><p className="mt-1 text-sm text-slate-500">{activeRows.length} certificaciones activas · ordenadas por atención.</p></div><button type="button" onClick={() => navigate("/certifications")} className="text-sm font-semibold text-blue-600 hover:text-blue-700 dark:text-blue-400">Ver todas</button></div>
                  <div className="mt-4 space-y-3">
                    {[...insights.attentionRows, ...activeRows.filter((row) => !insights.attentionRows.some((item) => item.id === row.id)), ...completedRows].slice(0, 8).map((row) => <ProjectRow key={row.id} row={row} certification={certificationById.get(row.id)} onOpen={() => openProject(row.id)} />)}
                    {portfolio.rows.length === 0 && <p className="rounded-xl border border-dashed border-slate-300 bg-white px-4 py-12 text-center text-sm text-slate-500 dark:border-slate-700 dark:bg-slate-900">Todavía no hay certificaciones para mostrar.</p>}
                  </div>
                </section>
              </>
            ) : (
              <>
                <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  <SummaryCard icon={CheckCircle2} value={goals.filter((goal) => goal.health === "on_track").length} label="Según lo previsto" detail="Alcanzaron su objetivo" tone="green" />
                  <SummaryCard icon={AlertTriangle} value={goals.filter((goal) => goal.health === "at_risk").length} label="En riesgo" detail="Cerca del umbral" tone="amber" />
                  <SummaryCard icon={Target} value={goals.filter((goal) => goal.health === "off_track").length} label="No según lo previsto" detail="Necesitan un plan de acción" tone="rose" />
                  <SummaryCard icon={CircleDashed} value={0} label="Sin actualizaciones" detail="Todas tienen datos" tone="slate" />
                  <SummaryCard icon={PauseCircle} value={0} label="Canceladas" detail="Sin metas canceladas" tone="slate" />
                  <SummaryCard icon={Goal} value={completedGoals.length} label="Completadas" detail="Objetivo al 100%" tone="blue" />
                </div>
                <section ref={feedRef} className="mt-8 scroll-mt-4"><h2 className="text-lg font-bold text-slate-950 dark:text-white">Metas del portafolio</h2><p className="mt-1 text-sm text-slate-500">Indicadores calculados con la información actual de QA.</p><div className="mt-4 grid gap-3 lg:grid-cols-2">{goals.map((goal) => <GoalCard key={goal.id} goal={goal} onOpen={() => navigate(goal.href)} />)}</div></section>
              </>
            )}
          </div>
        </main>

        <aside className="min-w-0 border-t border-slate-200 bg-white px-5 py-6 dark:border-slate-800 dark:bg-slate-900 xl:border-l xl:border-t-0">
          <div className="sticky top-4 space-y-8">
            {mode === "projects" ? (
              <><SideList title="Nuevos proyectos" items={recentRows.filter((row) => !CLOSED_STATUSES.has(row.status))} empty="No hay proyectos nuevos en este periodo." onOpen={openProject} /><SideList title="Proyectos completados" items={completedRows} empty="Ningún proyecto completado en este periodo." onOpen={openProject} /></>
            ) : (
              <><section><h2 className="text-sm font-semibold text-slate-950 dark:text-white">Metas destacadas</h2><div className="mt-3 space-y-2">{highlightedGoals.map((goal) => <button key={goal.id} type="button" onClick={() => navigate(goal.href)} className="w-full rounded-lg bg-slate-50 p-3 text-left hover:bg-slate-100 dark:bg-slate-950/50 dark:hover:bg-slate-800"><span className="block text-xs font-semibold text-slate-800 dark:text-slate-100">{goal.title}</span><span className="mt-2 block"><ProgressBar value={goal.current} tone={HEALTH_STYLES[goal.health].bar} /></span><span className="mt-1.5 block text-[11px] text-slate-500">{goal.current}% de {goal.target}%</span></button>)}</div></section><section><h2 className="text-sm font-semibold text-slate-950 dark:text-white">Metas cumplidas</h2><p className="mt-3 rounded-lg bg-slate-50 px-3 py-4 text-xs leading-5 text-slate-500 dark:bg-slate-950/50 dark:text-slate-400">{completedGoals.length > 0 ? `${completedGoals.length} metas alcanzaron el 100%.` : "Ninguna meta completada en este periodo."}</p></section></>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
