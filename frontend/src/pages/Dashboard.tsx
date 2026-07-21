import { useEffect, useMemo, useRef } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link, useNavigate } from "react-router-dom";
import {
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  BookOpenText,
  Bug,
  CalendarClock,
  CheckCircle2,
  ChevronRight,
  GaugeCircle,
  ClipboardCheck,
  FileText,
  Folder,
  Plus,
  ShieldCheck,
  Sparkles,
  UserRoundCheck,
  UsersRound,
} from "lucide-react";
import { STATUS_COLORS, STATUS_LABELS } from "@/pages/certifications/constants";
import { api } from "@/services/api";
import { useAppStore } from "@/store/appStore";
import { useGtiStore } from "@/store/gtiStore";
import type { GtiCertificationStatus } from "@/types";
import { buildCertificationPortfolio, type CertificationReportRow } from "@/utils/certificationAnalytics";
import { buildDashboardInsights } from "@/utils/dashboardInsights";

const PRIORITY_STYLES = {
  high: "bg-rose-50 text-rose-700 ring-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:ring-rose-900",
  medium: "bg-amber-50 text-amber-700 ring-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:ring-amber-900",
  low: "bg-slate-100 text-slate-600 ring-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-700",
} as const;

function progressTone(value: number) {
  if (value >= 80) return "bg-emerald-500";
  if (value >= 40) return "bg-blue-500";
  return "bg-amber-500";
}

function relativeDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Sin actividad";
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const compared = new Date(date);
  compared.setHours(0, 0, 0, 0);
  const days = Math.round((today.getTime() - compared.getTime()) / (24 * 60 * 60 * 1000));
  if (days <= 0) return "Actualizada hoy";
  if (days === 1) return "Actualizada ayer";
  if (days < 7) return `Actualizada hace ${days} días`;
  return date.toLocaleDateString("es-EC", { day: "2-digit", month: "short" });
}

function nextAction(row: CertificationReportRow): string {
  const actions: Partial<Record<GtiCertificationStatus, string>> = {
    pendiente_asignacion_qa: "Asignar tester QA",
    suspendida: "Evaluar reanudación",
    documentacion_incompleta: "Completar documentación",
    ambiente_no_disponible: "Resolver disponibilidad",
    con_defectos: "Dar seguimiento a defectos",
    plan_pruebas_revision: "Revisar plan de pruebas",
    informe_revision: "Revisar informe de cierre",
  };
  if (actions[row.status]) return actions[row.status] as string;
  if (row.scheduleStatus === "overdue") return "Revisar y replanificar";
  if (row.highDefects > 0) return "Priorizar defecto alto";
  return "Revisar certificación";
}

function MetricCard({
  icon,
  label,
  value,
  detail,
  tone,
}: {
  icon: React.ReactNode;
  label: string;
  value: string | number;
  detail: string;
  tone: "blue" | "emerald" | "amber" | "rose";
}) {
  const tones = {
    blue: "bg-blue-50 text-blue-700 dark:bg-blue-950/50 dark:text-blue-300",
    emerald: "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300",
    amber: "bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300",
    rose: "bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300",
  };
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm transition-transform duration-200 hover:-translate-y-0.5 dark:border-slate-800 dark:bg-slate-900">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-500 dark:text-slate-400">{label}</p>
          <p className="mt-2 text-3xl font-bold tracking-tight text-slate-950 dark:text-white">{value}</p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{detail}</p>
        </div>
        <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${tones[tone]}`}>{icon}</span>
      </div>
    </div>
  );
}

function SectionHeading({
  icon,
  title,
  description,
  action,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-slate-200 px-5 py-4 dark:border-slate-800">
      <div className="flex gap-3">
        <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">{icon}</span>
        <div>
          <h2 className="font-semibold text-slate-950 dark:text-white">{title}</h2>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{description}</p>
        </div>
      </div>
      {action}
    </div>
  );
}

export function Dashboard() {
  const navigate = useNavigate();
  const spaces = useAppStore((state) => state.spaces);
  const fetchSpaces = useAppStore((state) => state.fetchSpaces);
  const certifications = useGtiStore((state) => state.certifications);
  const testCases = useGtiStore((state) => state.testCases);
  const defects = useGtiStore((state) => state.defects);
  const loadFromApi = useGtiStore((state) => state.loadFromApi);
  const fetchedRef = useRef(false);

  const { data: wikiStats, isLoading: wikiLoading } = useQuery({
    queryKey: ["dashboard-stats"],
    queryFn: api.dashboard.getStats,
  });

  useEffect(() => {
    if (fetchedRef.current) return;
    fetchedRef.current = true;
    fetchSpaces();
    loadFromApi();
  }, [fetchSpaces, loadFromApi]);

  const portfolio = useMemo(
    () => buildCertificationPortfolio(certifications, testCases, defects),
    [certifications, testCases, defects],
  );
  const insights = useMemo(
    () => buildDashboardInsights(portfolio.rows, certifications),
    [portfolio.rows, certifications],
  );
  const statusDistribution = portfolio.statusDistribution.slice(0, 6);
  const maxStatusCount = Math.max(...statusDistribution.map((item) => item.count), 1);
  const heroMessage = portfolio.summary.atRiskCertifications > 0
    ? `${portfolio.summary.atRiskCertifications} certificaciones requieren atención prioritaria`
    : "El portafolio activo se encuentra bajo control";

  return (
    <div className="min-h-full bg-slate-100/80 dark:bg-slate-950">
      <header className="border-b border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <div className="mx-auto flex max-w-[1600px] flex-col gap-4 px-5 py-5 sm:px-6 lg:flex-row lg:items-end lg:justify-between lg:px-8">
          <div>
            <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-blue-600 dark:text-blue-400">
              <Sparkles className="h-4 w-4" /> Operación QA en tiempo real
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-950 dark:text-white">Panel de control QA</h1>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Prioridades, ejecución y carga del equipo en una sola vista.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link to="/time-reports" className="inline-flex h-10 items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 text-sm font-semibold text-slate-700 hover:border-blue-300 hover:text-blue-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200">
              <BarChart3 className="h-4 w-4" /> Ver reportes
            </Link>
            <Link to="/certifications/new" className="inline-flex h-10 items-center gap-2 rounded-lg bg-blue-600 px-3.5 text-sm font-semibold text-white shadow-sm hover:bg-blue-700">
              <Plus className="h-4 w-4" /> Nueva certificación
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1600px] space-y-5 p-5 sm:p-6 lg:p-8">
        <section className="relative overflow-hidden rounded-2xl bg-slate-950 px-5 py-6 text-white shadow-lg sm:px-6 lg:px-8">
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_85%_15%,rgba(37,99,235,0.34),transparent_34%),radial-gradient(circle_at_10%_100%,rgba(16,185,129,0.18),transparent_30%)]" />
          <div className="relative grid gap-6 xl:grid-cols-[1.25fr_1fr] xl:items-end">
            <div>
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-blue-300">
                <ShieldCheck className="h-4 w-4" /> Pulso del portafolio
              </div>
              <h2 className="mt-3 max-w-2xl text-2xl font-semibold tracking-tight sm:text-3xl">{heroMessage}</h2>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-400">
                {insights.dueSoonCertifications > 0
                  ? `${insights.dueSoonCertifications} certificaciones vencen en los próximos 3 días. Revisa capacidad y bloqueos antes de comprometer el cierre.`
                  : "No hay vencimientos inmediatos. Mantén el foco en la ejecución y el cierre de riesgos abiertos."}
              </p>
              <div className="mt-5 flex flex-wrap gap-2">
                <button type="button" onClick={() => document.getElementById("atencion-inmediata")?.scrollIntoView({ behavior: "smooth" })} className="inline-flex h-9 items-center gap-2 rounded-lg bg-white px-3 text-sm font-semibold text-slate-950 hover:bg-slate-100">
                  Revisar prioridades <ArrowRight className="h-4 w-4" />
                </button>
                <Link to="/certifications" className="inline-flex h-9 items-center gap-2 rounded-lg bg-white/10 px-3 text-sm font-semibold text-white ring-1 ring-inset ring-white/15 hover:bg-white/15">
                  Ver portafolio
                </Link>
              </div>
            </div>
            <div className="grid grid-cols-3 divide-x divide-white/10 rounded-xl border border-white/10 bg-white/[0.06] p-4 backdrop-blur-sm">
              <div className="px-3 text-center">
                <p className="text-3xl font-bold tabular-nums">{portfolio.summary.activeCertifications}</p>
                <p className="mt-1 text-[11px] uppercase tracking-wide text-slate-400">Activas</p>
              </div>
              <div className="px-3 text-center">
                <p className="text-3xl font-bold tabular-nums">{portfolio.summary.executionPercent}%</p>
                <p className="mt-1 text-[11px] uppercase tracking-wide text-slate-400">Ejecución</p>
              </div>
              <div className="px-3 text-center">
                <p className="text-3xl font-bold tabular-nums">{portfolio.summary.completedCertifications}</p>
                <p className="mt-1 text-[11px] uppercase tracking-wide text-slate-400">Finalizadas</p>
              </div>
            </div>
          </div>
        </section>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <MetricCard icon={<ClipboardCheck className="h-5 w-5" />} label="Certificaciones activas" value={portfolio.summary.activeCertifications} detail={`${portfolio.summary.unassignedCertifications} sin tester asignado`} tone="blue" />
          <MetricCard icon={<GaugeCircle className="h-5 w-5" />} label="Casos ejecutados" value={`${portfolio.summary.executionPercent}%`} detail={`${portfolio.summary.completedCases} de ${portfolio.summary.totalCases} completados`} tone="emerald" />
          <MetricCard icon={<Bug className="h-5 w-5" />} label="Defectos abiertos" value={portfolio.summary.openDefects} detail={`${portfolio.summary.highDefects} de severidad alta`} tone="rose" />
          <MetricCard icon={<FileText className="h-5 w-5" />} label="Documentación lista" value={`${insights.averageDocumentationPercent}%`} detail="Promedio de certificaciones activas" tone="amber" />
        </div>

        <div className="grid gap-5 xl:grid-cols-[1.2fr_0.8fr]">
          <section id="atencion-inmediata" className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm scroll-mt-5 dark:border-slate-800 dark:bg-slate-900">
            <SectionHeading
              icon={<AlertTriangle className="h-4 w-4 text-amber-600 dark:text-amber-400" />}
              title="Atención inmediata"
              description="Ordenada por bloqueos, severidad y prioridad."
              action={insights.attentionRows.length > 0 ? <span className="rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-700 dark:bg-amber-950/40 dark:text-amber-300">{insights.attentionRows.length} pendientes</span> : undefined}
            />
            {insights.attentionRows.length > 0 ? (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {insights.attentionRows.slice(0, 5).map((row) => (
                  <button key={row.id} type="button" onClick={() => navigate(`/certifications/${row.id}`)} className="group flex w-full items-center gap-4 px-5 py-4 text-left transition-colors hover:bg-blue-50/50 dark:hover:bg-blue-950/10">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-50 font-mono text-sm font-bold text-amber-700 dark:bg-amber-950/40 dark:text-amber-300">{row.riskReasons.length}</span>
                    <span className="min-w-0 flex-1">
                      <span className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-slate-950 dark:text-white">{row.name}</span>
                        <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ring-1 ring-inset ${PRIORITY_STYLES[row.priority]}`}>{row.priority === "high" ? "Alta" : row.priority === "medium" ? "Media" : "Baja"}</span>
                      </span>
                      <span className="mt-1 block truncate text-xs text-slate-500 dark:text-slate-400">{row.code} · {row.riskReasons.join(" · ")}</span>
                    </span>
                    <span className="hidden text-right sm:block">
                      <span className="block text-xs font-semibold text-blue-700 dark:text-blue-300">{nextAction(row)}</span>
                      <span className="mt-1 block text-[11px] text-slate-400">{row.tester}</span>
                    </span>
                    <ChevronRight className="h-4 w-4 shrink-0 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:text-blue-600" />
                  </button>
                ))}
              </div>
            ) : (
              <div className="flex flex-col items-center px-5 py-12 text-center">
                <CheckCircle2 className="h-9 w-9 text-emerald-500" />
                <p className="mt-3 font-semibold text-slate-800 dark:text-slate-100">Sin alertas operativas</p>
                <p className="mt-1 text-sm text-slate-500">No se detectaron bloqueos o riesgos en certificaciones activas.</p>
              </div>
            )}
          </section>

          <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <SectionHeading icon={<UsersRound className="h-4 w-4 text-blue-600 dark:text-blue-400" />} title="Carga del equipo" description="Avance y riesgos por tester QA." />
            {insights.testerWorkload.length > 0 ? (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {insights.testerWorkload.slice(0, 5).map((tester) => (
                  <div key={tester.tester} className="px-5 py-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex min-w-0 items-center gap-3">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-blue-50 text-sm font-bold text-blue-700 dark:bg-blue-950/40 dark:text-blue-300">{tester.tester.slice(0, 1).toUpperCase()}</span>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">{tester.tester}</p>
                          <p className="mt-0.5 text-xs text-slate-500">{tester.activeCertifications} certificaciones · {tester.openDefects} defectos</p>
                        </div>
                      </div>
                      {tester.atRiskCertifications > 0 && <span className="shrink-0 rounded-full bg-amber-50 px-2 py-1 text-[10px] font-semibold text-amber-700 dark:bg-amber-950/40 dark:text-amber-300">{tester.atRiskCertifications} en riesgo</span>}
                    </div>
                    <div className="mt-3 flex items-center gap-3">
                      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800"><div className={`h-full rounded-full ${progressTone(tester.progressPercent)}`} style={{ width: `${tester.progressPercent}%` }} /></div>
                      <span className="w-10 text-right text-xs font-semibold tabular-nums text-slate-600 dark:text-slate-300">{tester.progressPercent}%</span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="px-5 py-12 text-center text-sm text-slate-500"><UserRoundCheck className="mx-auto mb-3 h-8 w-8 text-slate-300" />No hay testers con certificaciones activas.</div>
            )}
          </section>
        </div>

        <div className="grid gap-5 xl:grid-cols-[0.9fr_1.1fr]">
          <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <SectionHeading
              icon={<BarChart3 className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />}
              title="Flujo de certificaciones"
              description="Distribución actual por estado."
              action={<Link to="/time-reports" className="text-xs font-semibold text-blue-600 hover:text-blue-700 dark:text-blue-400">Analizar</Link>}
            />
            {statusDistribution.length > 0 ? (
              <div className="space-y-3 p-5">
                {statusDistribution.map((item) => (
                  <div key={item.status} className="grid grid-cols-[minmax(130px,0.9fr)_minmax(100px,1fr)_28px] items-center gap-3">
                    <span className="truncate text-xs font-medium text-slate-600 dark:text-slate-300">{STATUS_LABELS[item.status]}</span>
                    <span className="h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800"><span className="block h-full rounded-full bg-indigo-500" style={{ width: `${(item.count / maxStatusCount) * 100}%` }} /></span>
                    <span className="text-right text-xs font-bold tabular-nums text-slate-700 dark:text-slate-200">{item.count}</span>
                  </div>
                ))}
              </div>
            ) : <div className="px-5 py-12 text-center text-sm text-slate-500">Sin datos de certificaciones.</div>}
          </section>

          <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <SectionHeading
              icon={<CalendarClock className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />}
              title="Actividad reciente"
              description="Últimas certificaciones actualizadas."
              action={<Link to="/certifications" className="text-xs font-semibold text-blue-600 hover:text-blue-700 dark:text-blue-400">Ver todas</Link>}
            />
            {insights.recentCertifications.length > 0 ? (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {insights.recentCertifications.map((certification) => (
                  <button key={certification.id} type="button" onClick={() => navigate(`/certifications/${certification.id}`)} className="group flex w-full items-center gap-3 px-5 py-3.5 text-left hover:bg-slate-50 dark:hover:bg-slate-800/50">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-300"><ClipboardCheck className="h-4 w-4" /></span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold text-slate-900 dark:text-white">{certification.nombre}</span>
                      <span className="mt-0.5 block text-xs text-slate-500">{certification.codigoRequerimiento} · {relativeDate(certification.updatedAt)}</span>
                    </span>
                    <span className={`hidden max-w-[160px] rounded-full px-2.5 py-1 text-xs font-medium sm:inline-flex ${STATUS_COLORS[certification.estado]}`}>{STATUS_LABELS[certification.estado]}</span>
                    <ChevronRight className="h-4 w-4 text-slate-400 transition-transform group-hover:translate-x-0.5" />
                  </button>
                ))}
              </div>
            ) : <div className="px-5 py-12 text-center text-sm text-slate-500">Todavía no hay actividad de certificaciones.</div>}
          </section>
        </div>

        <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <SectionHeading
            icon={<BookOpenText className="h-4 w-4 text-violet-600 dark:text-violet-400" />}
            title="Base de conocimiento"
            description="Contexto documental que acompaña la operación QA."
            action={<Link to="/spaces/new" className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-700 dark:text-blue-400"><Plus className="h-3.5 w-3.5" /> Nuevo espacio</Link>}
          />
          <div className="grid gap-px bg-slate-200 sm:grid-cols-[180px_180px_1fr] dark:bg-slate-800">
            <div className="bg-white px-5 py-5 dark:bg-slate-900">
              <div className="flex items-center gap-3"><Folder className="h-5 w-5 text-blue-500" /><div><p className="text-2xl font-bold text-slate-950 dark:text-white">{wikiLoading ? "—" : wikiStats?.total_spaces ?? 0}</p><p className="text-xs text-slate-500">Espacios</p></div></div>
            </div>
            <div className="bg-white px-5 py-5 dark:bg-slate-900">
              <div className="flex items-center gap-3"><FileText className="h-5 w-5 text-violet-500" /><div><p className="text-2xl font-bold text-slate-950 dark:text-white">{wikiLoading ? "—" : wikiStats?.total_pages ?? 0}</p><p className="text-xs text-slate-500">Páginas</p></div></div>
            </div>
            <div className="bg-white px-5 py-4 dark:bg-slate-900">
              {spaces.length > 0 ? (
                <div className="flex h-full flex-wrap items-center gap-2">
                  {spaces.slice(0, 5).map((space) => <Link key={space.id} to={`/spaces/${space.id}`} className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 hover:border-blue-300 hover:text-blue-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"><span>{space.icon || "📁"}</span>{space.name}<ArrowUpRight className="h-3 w-3" /></Link>)}
                </div>
              ) : <p className="flex h-full items-center text-sm text-slate-500">No hay espacios creados todavía.</p>}
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
