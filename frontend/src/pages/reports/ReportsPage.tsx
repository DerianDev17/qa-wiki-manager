import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import {
  AlertTriangle,
  BarChart3,
  Bug,
  CheckCircle2,
  ChevronRight,
  GaugeCircle,
  ClipboardCheck,
  Clock3,
  Download,
  FileSpreadsheet,
  Loader2,
  Search,
  ShieldCheck,
  UsersRound,
} from "lucide-react";
import { STATUS_COLORS, STATUS_FLOW, STATUS_LABELS } from "@/pages/certifications/constants";
import { api } from "@/services/api";
import { useGtiStore } from "@/store/gtiStore";
import {
  buildCertificationPortfolio,
  certificationRowsToCsv,
  type CertificationReportRow,
} from "@/utils/certificationAnalytics";
import { formatDuration, formatDurationShort } from "@/utils/formatDuration";
import {
  buildProjectSummaries,
  buildTeamSummaries,
  filterEntriesByDateRange,
  getWeekDays,
  totalSeconds,
} from "@/utils/timeAnalytics";

type ReportView = "certifications" | "time";

const PRIORITY_LABELS = { high: "Alta", medium: "Media", low: "Baja" } as const;
const PRIORITY_STYLES = {
  high: "bg-rose-50 text-rose-700 ring-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:ring-rose-900",
  medium: "bg-amber-50 text-amber-700 ring-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:ring-amber-900",
  low: "bg-slate-50 text-slate-600 ring-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-700",
} as const;

function dateInputValue(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function formatPlanDate(value: string): string {
  if (!value) return "Sin fecha";
  return new Date(`${value.slice(0, 10)}T00:00:00`).toLocaleDateString("es-EC", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function downloadCertificationCsv(rows: CertificationReportRow[]) {
  const csv = certificationRowsToCsv(rows, (status) => STATUS_LABELS[status]);
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `reporte_certificaciones_${dateInputValue(new Date())}.csv`;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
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
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-slate-500 dark:text-slate-400">{label}</p>
          <p className="mt-2 text-3xl font-bold tracking-tight text-slate-950 dark:text-white">{value}</p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{detail}</p>
        </div>
        <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${tones[tone]}`}>{icon}</span>
      </div>
    </div>
  );
}

function ProgressMeter({ value, compact = false }: { value: number; compact?: boolean }) {
  const barTone = value >= 80 ? "bg-emerald-500" : value >= 40 ? "bg-blue-500" : "bg-amber-500";
  return (
    <div className="flex items-center gap-2">
      <div className={`${compact ? "w-20" : "flex-1"} h-1.5 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700`}>
        <div className={`h-full rounded-full ${barTone}`} style={{ width: `${Math.min(100, value)}%` }} />
      </div>
      <span className="w-9 text-right text-xs font-semibold tabular-nums text-slate-700 dark:text-slate-200">{value}%</span>
    </div>
  );
}

function CertificationReportsView() {
  const navigate = useNavigate();
  const certifications = useGtiStore((state) => state.certifications);
  const testCases = useGtiStore((state) => state.testCases);
  const defects = useGtiStore((state) => state.defects);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [tester, setTester] = useState("");
  const [attention, setAttention] = useState("");

  const { data: effortReport } = useQuery({
    queryKey: ["certification-report-effort"],
    queryFn: () => api.timeEntries.getReport(),
  });
  const effortByCertification = useMemo(
    () => new Map((effortReport?.by_certification ?? []).map((bucket) => [bucket.id, bucket.total_seconds])),
    [effortReport],
  );

  const portfolio = useMemo(
    () => buildCertificationPortfolio(certifications, testCases, defects, [], new Date(), effortByCertification),
    [certifications, testCases, defects, effortByCertification],
  );
  const testers = useMemo(
    () => Array.from(new Set(certifications.map((certification) => certification.testerQA).filter(Boolean))).sort(),
    [certifications],
  );
  const filteredRows = useMemo(() => {
    const query = search.trim().toLowerCase();
    return portfolio.rows
      .filter((row) => !query || `${row.code} ${row.name} ${row.tester}`.toLowerCase().includes(query))
      .filter((row) => !status || row.status === status)
      .filter((row) => !tester || row.tester === tester)
      .filter((row) => {
        if (attention === "risk") return row.riskReasons.length > 0;
        if (attention === "defects") return row.openDefects > 0;
        if (attention === "overdue") return row.scheduleStatus === "overdue";
        if (attention === "unassigned") return row.tester === "Sin asignar";
        return true;
      })
      .sort((a, b) => {
        if (a.riskReasons.length !== b.riskReasons.length) return b.riskReasons.length - a.riskReasons.length;
        if (a.priority !== b.priority) return a.priority === "high" ? -1 : b.priority === "high" ? 1 : 0;
        return a.name.localeCompare(b.name);
      });
  }, [portfolio.rows, search, status, tester, attention]);
  const maxStatusCount = Math.max(...portfolio.statusDistribution.map((item) => item.count), 1);
  const attentionRows = portfolio.rows
    .filter((row) => row.riskReasons.length > 0)
    .sort((a, b) => b.riskReasons.length - a.riskReasons.length || b.highDefects - a.highDefects)
    .slice(0, 4);

  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          icon={<ShieldCheck className="h-5 w-5" />}
          label="Certificaciones activas"
          value={portfolio.summary.activeCertifications}
          detail={`${portfolio.summary.completedCertifications} finalizadas de ${portfolio.summary.totalCertifications}`}
          tone="blue"
        />
        <MetricCard
          icon={<GaugeCircle className="h-5 w-5" />}
          label="Ejecución de casos"
          value={`${portfolio.summary.executionPercent}%`}
          detail={`${portfolio.summary.completedCases} de ${portfolio.summary.totalCases} casos completados`}
          tone="emerald"
        />
        <MetricCard
          icon={<AlertTriangle className="h-5 w-5" />}
          label="Certificaciones en riesgo"
          value={portfolio.summary.atRiskCertifications}
          detail={`${portfolio.summary.unassignedCertifications} activas sin tester`}
          tone="amber"
        />
        <MetricCard
          icon={<Bug className="h-5 w-5" />}
          label="Defectos abiertos"
          value={portfolio.summary.openDefects}
          detail={`${portfolio.summary.highDefects} de severidad alta`}
          tone="rose"
        />
      </div>

      <div className="grid gap-5 xl:grid-cols-[1.15fr_0.85fr]">
        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-5 flex items-start justify-between gap-4">
            <div>
              <h2 className="font-semibold text-slate-950 dark:text-white">Distribución del portafolio</h2>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Certificaciones agrupadas por estado del flujo QA.</p>
            </div>
            <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
              {portfolio.summary.totalCertifications} total
            </span>
          </div>
          {portfolio.statusDistribution.length > 0 ? (
            <div className="space-y-3">
              {portfolio.statusDistribution.slice(0, 7).map((item) => (
                <button
                  key={item.status}
                  type="button"
                  onClick={() => setStatus(item.status)}
                  className="grid w-full grid-cols-[minmax(130px,0.8fr)_minmax(100px,1fr)_32px] items-center gap-3 text-left"
                >
                  <span className="truncate text-xs font-medium text-slate-600 dark:text-slate-300">{STATUS_LABELS[item.status]}</span>
                  <span className="h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                    <span className="block h-full rounded-full bg-blue-500" style={{ width: `${(item.count / maxStatusCount) * 100}%` }} />
                  </span>
                  <span className="text-right text-xs font-bold tabular-nums text-slate-700 dark:text-slate-200">{item.count}</span>
                </button>
              ))}
            </div>
          ) : (
            <p className="py-10 text-center text-sm text-slate-400">Todavía no hay certificaciones para analizar.</p>
          )}
        </section>

        <section className="overflow-hidden rounded-xl border border-slate-200 bg-slate-950 text-white shadow-sm dark:border-slate-800">
          <div className="border-b border-white/10 px-5 py-4">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-amber-400" />
              <h2 className="font-semibold">Focos de atención</h2>
            </div>
            <p className="mt-1 text-xs text-slate-400">Plazos, bloqueos y defectos que requieren seguimiento.</p>
          </div>
          {attentionRows.length > 0 ? (
            <div className="divide-y divide-white/10">
              {attentionRows.map((row) => (
                <button
                  key={row.id}
                  type="button"
                  onClick={() => navigate(`/certifications/${row.id}`)}
                  className="flex w-full items-center gap-3 px-5 py-3 text-left transition-colors hover:bg-white/5"
                >
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-amber-400/10 text-xs font-bold text-amber-300">
                    {row.riskReasons.length}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium">{row.name}</span>
                    <span className="mt-0.5 block truncate text-xs text-slate-400">{row.riskReasons.join(" · ")}</span>
                  </span>
                  <ChevronRight className="h-4 w-4 text-slate-500" />
                </button>
              ))}
            </div>
          ) : (
            <div className="flex flex-col items-center px-5 py-10 text-center">
              <CheckCircle2 className="h-8 w-8 text-emerald-400" />
              <p className="mt-3 text-sm font-medium">Sin alertas operativas</p>
              <p className="mt-1 text-xs text-slate-400">No se detectaron riesgos en el portafolio activo.</p>
            </div>
          )}
        </section>
      </div>

      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="border-b border-slate-200 p-4 dark:border-slate-800">
          <div className="flex flex-col gap-3 xl:flex-row xl:items-end xl:justify-between">
            <div>
              <h2 className="font-semibold text-slate-950 dark:text-white">Detalle de certificaciones</h2>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Compara avance, calidad, documentación y cumplimiento del plan.</p>
            </div>
            <button
              type="button"
              onClick={() => downloadCertificationCsv(filteredRows)}
              disabled={filteredRows.length === 0}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-slate-900 px-3.5 text-sm font-semibold text-white transition-colors hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40 dark:bg-white dark:text-slate-900 dark:hover:bg-slate-200"
            >
              <Download className="h-4 w-4" /> Exportar certificaciones
            </button>
          </div>
          <div className="mt-4 grid gap-2 md:grid-cols-2 xl:grid-cols-[minmax(220px,1.4fr)_minmax(170px,0.8fr)_minmax(160px,0.8fr)_minmax(180px,0.9fr)]">
            <label className="relative">
              <span className="sr-only">Buscar certificación</span>
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Buscar por código, nombre o tester"
                className="h-10 w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 dark:border-slate-700 dark:bg-slate-950 dark:text-white dark:focus:ring-blue-950"
              />
            </label>
            <select value={status} onChange={(event) => setStatus(event.target.value)} className="h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-700 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200">
              <option value="">Todos los estados</option>
              {STATUS_FLOW.map((value) => <option key={value} value={value}>{STATUS_LABELS[value]}</option>)}
            </select>
            <select value={tester} onChange={(event) => setTester(event.target.value)} className="h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-700 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200">
              <option value="">Todos los testers</option>
              {testers.map((value) => <option key={value} value={value}>{value}</option>)}
            </select>
            <select value={attention} onChange={(event) => setAttention(event.target.value)} className="h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-700 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200">
              <option value="">Cualquier condición</option>
              <option value="risk">Con riesgo</option>
              <option value="defects">Con defectos abiertos</option>
              <option value="overdue">Fuera de plazo</option>
              <option value="unassigned">Sin tester</option>
            </select>
          </div>
        </div>

        <div data-testid="certification-report-detail" className="divide-y divide-slate-100 dark:divide-slate-800">
          {filteredRows.map((row) => (
            <article
              key={row.id}
              className="grid min-w-0 gap-5 p-4 transition-colors hover:bg-blue-50/40 sm:p-5 md:grid-cols-2 xl:grid-cols-[minmax(0,1.2fr)_minmax(0,0.85fr)_minmax(0,1fr)_minmax(0,1.25fr)] dark:hover:bg-blue-950/10"
            >
              <div className="min-w-0">
                <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-400">Certificación</p>
                <div className="mt-2 flex min-w-0 items-start gap-2">
                  <button type="button" onClick={() => navigate(`/certifications/${row.id}`)} className="min-w-0 flex-1 text-left">
                    <span className="block font-mono text-[11px] font-semibold text-blue-600 dark:text-blue-400">{row.code}</span>
                    <span className="mt-0.5 block break-words font-semibold leading-snug text-slate-900 hover:text-blue-700 dark:text-white dark:hover:text-blue-300">{row.name}</span>
                  </button>
                  <button type="button" onClick={() => navigate(`/certifications/${row.id}`)} className="shrink-0 rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-blue-600 dark:hover:bg-slate-800" aria-label={`Abrir ${row.name}`}>
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
                <span className={`mt-2 inline-flex rounded-full px-2 py-0.5 text-[10px] font-semibold ring-1 ring-inset ${PRIORITY_STYLES[row.priority]}`}>
                  Prioridad {PRIORITY_LABELS[row.priority]}
                </span>
              </div>

              <div className="min-w-0">
                <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-400">Estado y responsable</p>
                <span className={`mt-2 inline-flex max-w-full rounded-full px-2.5 py-1 text-xs font-medium ${STATUS_COLORS[row.status]}`}>
                  {STATUS_LABELS[row.status]}
                </span>
                <p className="mt-2 break-words text-sm font-medium text-slate-700 dark:text-slate-200">{row.tester}</p>
              </div>

              <div className="min-w-0">
                <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-400">Ejecución de casos</p>
                <div className="mt-2">
                  <ProgressMeter value={row.progressPercent} compact />
                </div>
                <p className="mt-1.5 break-words text-xs text-slate-500">
                  {row.completedCases}/{row.totalCases} completos{row.failedCases > 0 ? ` · ${row.failedCases} fallidos` : ""}
                </p>
              </div>

              <div className="min-w-0">
                <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-400">Calidad y cumplimiento</p>
                <div className="mt-2 grid min-w-0 grid-cols-2 gap-x-4 gap-y-3">
                  <div className="min-w-0">
                    <p className="text-[10px] font-medium uppercase tracking-wide text-slate-400">Defectos</p>
                    {row.openDefects > 0 ? (
                      <div className="mt-1.5">
                        <span className="inline-flex max-w-full items-center gap-1 rounded-full bg-rose-50 px-2 py-1 text-xs font-semibold text-rose-700 dark:bg-rose-950/40 dark:text-rose-300">
                          <Bug className="h-3 w-3 shrink-0" /> {row.openDefects} abiertos
                        </span>
                        {row.highDefects > 0 && <p className="mt-1 text-xs font-medium text-rose-600 dark:text-rose-400">{row.highDefects} altos</p>}
                      </div>
                    ) : <span className="mt-1.5 block text-xs text-slate-400">Sin abiertos</span>}
                  </div>
                  <div className="min-w-0">
                    <p className="text-[10px] font-medium uppercase tracking-wide text-slate-400">Documentación</p>
                    <div className="mt-1.5">
                      <ProgressMeter value={row.documentationPercent} compact />
                    </div>
                  </div>
                  <div className="col-span-2 min-w-0 border-t border-slate-100 pt-3 dark:border-slate-800">
                    <p className="text-[10px] font-medium uppercase tracking-wide text-slate-400">Plan / riesgo</p>
                    <p className="mt-1 text-xs font-medium text-slate-700 dark:text-slate-200">{formatPlanDate(row.plannedEnd)}</p>
                    {row.riskReasons.length > 0 ? (
                      <p className="mt-1.5 break-words text-xs font-medium text-amber-700 dark:text-amber-300">{row.riskReasons.join(" · ")}</p>
                    ) : (
                      <p className="mt-1.5 inline-flex items-center gap-1 text-xs text-emerald-600 dark:text-emerald-400"><CheckCircle2 className="h-3 w-3" /> Sin alertas</p>
                    )}
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
        {filteredRows.length === 0 && (
          <div className="flex flex-col items-center px-5 py-14 text-center">
            <ClipboardCheck className="h-10 w-10 text-slate-300 dark:text-slate-700" />
            <p className="mt-3 font-semibold text-slate-700 dark:text-slate-200">No hay certificaciones con estos filtros</p>
            <p className="mt-1 text-sm text-slate-500">Ajusta el estado, tester o condición de atención.</p>
          </div>
        )}
        <div className="border-t border-slate-200 bg-slate-50 px-5 py-3 text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-400">
          Mostrando {filteredRows.length} de {portfolio.rows.length} certificaciones · El CSV incluye el esfuerzo acumulado por certificación.
        </div>
      </section>
    </div>
  );
}

function TimeBar({ label, seconds, max }: { label: string; seconds: number; max: number }) {
  return (
    <div className="grid grid-cols-[minmax(110px,0.8fr)_minmax(120px,1.5fr)_74px] items-center gap-3">
      <span className="truncate text-sm font-medium text-slate-600 dark:text-slate-300">{label}</span>
      <span className="h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
        <span className="block h-full rounded-full bg-blue-500" style={{ width: `${max > 0 ? (seconds / max) * 100 : 0}%` }} />
      </span>
      <span className="text-right font-mono text-xs font-semibold text-slate-700 dark:text-slate-200">{formatDurationShort(seconds)}</span>
    </div>
  );
}

function TimeReportsView() {
  const today = dateInputValue(new Date());
  const weekStart = getWeekDays(new Date())[0].key;
  const certifications = useGtiStore((state) => state.certifications);
  const [filters, setFilters] = useState({ from_date: weekStart, to_date: today, gti_certification_id: "" });
  const { data: entries = [], isLoading } = useQuery({
    queryKey: ["time-entries-report-list", filters],
    queryFn: () => api.timeEntries.getList({
      from_date: `${filters.from_date}T00:00:00`,
      to_date: `${filters.to_date}T23:59:59`,
      gti_certification_id: filters.gti_certification_id || undefined,
      limit: 500,
    }),
  });
  const filteredEntries = useMemo(
    () => filterEntriesByDateRange(entries, filters.from_date, filters.to_date),
    [entries, filters.from_date, filters.to_date],
  );
  const projects = useMemo(
    () => buildProjectSummaries(certifications, filteredEntries).filter((project) => project.totalSeconds > 0),
    [certifications, filteredEntries],
  );
  const team = useMemo(() => buildTeamSummaries(filteredEntries), [filteredEntries]);
  const total = totalSeconds(filteredEntries);
  const maxProject = Math.max(...projects.map((project) => project.totalSeconds), 0);
  const maxUser = Math.max(...team.map((member) => member.totalSeconds), 0);

  return (
    <div className="space-y-5">
      <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
          <div className="grid gap-3 sm:grid-cols-3">
            <label className="text-xs font-semibold uppercase tracking-wide text-slate-500">Desde
              <input type="date" value={filters.from_date} onChange={(event) => setFilters({ ...filters, from_date: event.target.value })} className="mt-1.5 block h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm font-normal text-slate-800 dark:border-slate-700 dark:bg-slate-950 dark:text-white" />
            </label>
            <label className="text-xs font-semibold uppercase tracking-wide text-slate-500">Hasta
              <input type="date" value={filters.to_date} onChange={(event) => setFilters({ ...filters, to_date: event.target.value })} className="mt-1.5 block h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm font-normal text-slate-800 dark:border-slate-700 dark:bg-slate-950 dark:text-white" />
            </label>
            <label className="text-xs font-semibold uppercase tracking-wide text-slate-500">Certificación
              <select value={filters.gti_certification_id} onChange={(event) => setFilters({ ...filters, gti_certification_id: event.target.value })} className="mt-1.5 block h-10 min-w-[220px] rounded-lg border border-slate-300 bg-white px-3 text-sm font-normal text-slate-800 dark:border-slate-700 dark:bg-slate-950 dark:text-white">
                <option value="">Todas las certificaciones</option>
                {[...certifications].sort((a, b) => a.nombre.localeCompare(b.nombre)).map((certification) => <option key={certification.id} value={certification.id}>{certification.nombre}</option>)}
              </select>
            </label>
          </div>
          <div className="flex gap-2">
            <a href={api.timeEntries.getExportCsvUrl({ from_date: `${filters.from_date}T00:00:00`, to_date: `${filters.to_date}T23:59:59`, gti_certification_id: filters.gti_certification_id || undefined })} className="inline-flex h-10 items-center gap-2 rounded-lg bg-slate-800 px-3.5 text-sm font-semibold text-white hover:bg-slate-700">
              <Download className="h-4 w-4" /> CSV
            </a>
            <a href={api.timeEntries.getExportExcelUrl({ from_date: `${filters.from_date}T00:00:00`, to_date: `${filters.to_date}T23:59:59`, gti_certification_id: filters.gti_certification_id || undefined })} className="inline-flex h-10 items-center gap-2 rounded-lg bg-emerald-600 px-3.5 text-sm font-semibold text-white hover:bg-emerald-700">
              <FileSpreadsheet className="h-4 w-4" /> Excel
            </a>
          </div>
        </div>
      </section>

      {isLoading ? (
        <div className="py-20 text-center"><Loader2 className="mx-auto h-7 w-7 animate-spin text-slate-400" /></div>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <MetricCard icon={<Clock3 className="h-5 w-5" />} label="Tiempo total" value={formatDuration(total)} detail="En el período seleccionado" tone="blue" />
            <MetricCard icon={<ClipboardCheck className="h-5 w-5" />} label="Registros" value={filteredEntries.length} detail="Entradas de tiempo encontradas" tone="emerald" />
            <MetricCard icon={<BarChart3 className="h-5 w-5" />} label="Certificaciones" value={projects.length} detail="Con actividad registrada" tone="amber" />
            <MetricCard icon={<UsersRound className="h-5 w-5" />} label="Usuarios" value={team.length} detail="Con participación en el período" tone="rose" />
          </div>
          <div className="grid gap-5 xl:grid-cols-2">
            <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <h2 className="font-semibold text-slate-950 dark:text-white">Esfuerzo por certificación</h2>
              <p className="mb-5 mt-1 text-xs text-slate-500">Distribución del tiempo en el portafolio seleccionado.</p>
              <div className="space-y-4">
                {projects.map((project) => <TimeBar key={project.id ?? "none"} label={project.name} seconds={project.totalSeconds} max={maxProject} />)}
                {projects.length === 0 && <p className="py-10 text-center text-sm text-slate-400">No hay tiempo registrado para estos filtros.</p>}
              </div>
            </section>
            <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <h2 className="font-semibold text-slate-950 dark:text-white">Esfuerzo por usuario</h2>
              <p className="mb-5 mt-1 text-xs text-slate-500">Participación del equipo en el período.</p>
              <div className="space-y-4">
                {team.map((member) => <TimeBar key={`${member.name}-${member.email}`} label={member.name} seconds={member.totalSeconds} max={maxUser} />)}
                {team.length === 0 && <p className="py-10 text-center text-sm text-slate-400">No hay usuarios con tiempo registrado.</p>}
              </div>
            </section>
          </div>
        </>
      )}
    </div>
  );
}

export function ReportsPage() {
  const [view, setView] = useState<ReportView>("certifications");

  return (
    <div className="min-h-full bg-slate-100/80 dark:bg-slate-950">
      <header className="border-b border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <div className="px-5 py-5 lg:px-6">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-blue-600 dark:text-blue-400">
                <GaugeCircle className="h-4 w-4" /> Inteligencia operativa QA
              </div>
              <h1 className="text-2xl font-bold tracking-tight text-slate-950 dark:text-white">Centro de reportes</h1>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Analiza la salud de las certificaciones y el esfuerzo registrado desde un solo lugar.</p>
            </div>
            <div className="inline-flex w-fit rounded-lg bg-slate-100 p-1 dark:bg-slate-800" role="tablist" aria-label="Tipo de reporte">
              <button
                type="button"
                role="tab"
                aria-selected={view === "certifications"}
                onClick={() => setView("certifications")}
                className={`inline-flex h-9 items-center gap-2 rounded-md px-3.5 text-sm font-semibold transition-all ${view === "certifications" ? "bg-white text-slate-950 shadow-sm dark:bg-slate-700 dark:text-white" : "text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white"}`}
              >
                <ClipboardCheck className="h-4 w-4" /> Certificaciones
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={view === "time"}
                onClick={() => setView("time")}
                className={`inline-flex h-9 items-center gap-2 rounded-md px-3.5 text-sm font-semibold transition-all ${view === "time" ? "bg-white text-slate-950 shadow-sm dark:bg-slate-700 dark:text-white" : "text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white"}`}
              >
                <Clock3 className="h-4 w-4" /> Horas registradas
              </button>
            </div>
          </div>
        </div>
      </header>
      <main className="p-5 lg:p-6">{view === "certifications" ? <CertificationReportsView /> : <TimeReportsView />}</main>
    </div>
  );
}
