import { useMemo, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowUp,
  Bot,
  Bug,
  CheckCircle2,
  ChevronRight,
  Clock3,
  FileText,
  Folder,
  Plus,
  SearchCheck,
  ShieldCheck,
  Sparkles,
  Star,
  Target,
  Users,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useGtiStore } from "@/store/gtiStore";
import { useVisitedItems, type VisitedItem } from "@/hooks/useVisitedItems";
import { useAssignments } from "@/hooks/useAssignments";
import { buildCertificationPortfolio } from "@/utils/certificationAnalytics";
import { buildDashboardInsights } from "@/utils/dashboardInsights";
import { STATUS_COLORS, STATUS_LABELS } from "@/pages/certifications/constants";
import { cn } from "@/utils/cn";
import type { GtiCertification } from "@/types";

type FeedMode = "work" | "visits";

interface AssistantAnswer {
  body: string;
  highlights: { label: string; value: string; tone: string }[];
}

function firstName(name?: string) {
  return name?.trim().split(/\s+/)[0] || "equipo QA";
}

function formatRelative(value: string | number) {
  const timestamp = typeof value === "number" ? value : new Date(value).getTime();
  if (Number.isNaN(timestamp)) return "Sin fecha";
  const hours = Math.max(0, Math.floor((Date.now() - timestamp) / 3600000));
  if (hours < 1) return "Ahora";
  if (hours < 24) return `Hace ${hours} h`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `Hace ${days} días`;
  return new Intl.DateTimeFormat("es-EC", { day: "numeric", month: "short" }).format(new Date(timestamp));
}

function VisitedIcon({ item }: { item: VisitedItem }) {
  if (item.icon) return <span className="text-lg leading-none">{item.icon}</span>;
  if (item.type === "space") return <Folder className="h-4 w-4" />;
  if (item.type === "certification") return <ShieldCheck className="h-4 w-4" />;
  return <FileText className="h-4 w-4" />;
}

function buildAnswer(question: string, activeCount: number, attentionCount: number, execution: number, openDefects: number, documentation: number): AssistantAnswer {
  const normalized = question.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  let body = `Tienes ${activeCount} certificaciones activas. ${attentionCount > 0 ? `${attentionCount} requieren atención prioritaria.` : "No se detectan alertas prioritarias."}`;
  if (normalized.includes("defecto") || normalized.includes("bug")) body = openDefects > 0 ? `Hay ${openDefects} defectos abiertos en el portafolio. Conviene revisar primero los de severidad alta y las certificaciones bloqueadas.` : "No hay defectos abiertos registrados en este momento.";
  if (normalized.includes("document")) body = `La documentación obligatoria está al ${documentation}% en promedio. Prioriza los proyectos por debajo del objetivo antes de solicitar el cierre.`;
  if (normalized.includes("ejec") || normalized.includes("casos")) body = `La ejecución global está al ${execution}%. Revisa los casos fallidos y los proyectos próximos a vencer para proteger el plan.`;
  if (normalized.includes("atencion") || normalized.includes("prioridad") || normalized.includes("hoy")) body = attentionCount > 0 ? `Empieza por las ${attentionCount} certificaciones con alertas. Después revisa defectos abiertos y documentación pendiente.` : "El portafolio no tiene alertas críticas; puedes concentrarte en completar ejecución y documentación.";
  return {
    body,
    highlights: [
      { label: "Activas", value: String(activeCount), tone: "text-blue-700 bg-blue-50 dark:bg-blue-950/40 dark:text-blue-300" },
      { label: "Con alertas", value: String(attentionCount), tone: "text-amber-700 bg-amber-50 dark:bg-amber-950/40 dark:text-amber-300" },
      { label: "Ejecución", value: `${execution}%`, tone: "text-emerald-700 bg-emerald-50 dark:bg-emerald-950/40 dark:text-emerald-300" },
    ],
  };
}

function CertificationActivity({ certification, onOpen }: { certification: GtiCertification; onOpen: () => void }) {
  return (
    <button type="button" onClick={onOpen} className="group grid w-full min-w-0 gap-3 rounded-xl px-3 py-3 text-left transition hover:bg-slate-50 sm:grid-cols-[44px_minmax(0,1fr)_auto] sm:items-center dark:hover:bg-slate-900">
      <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-rose-50 text-rose-500 dark:bg-rose-950/30 dark:text-rose-300"><Bug className="h-4 w-4" /></span>
      <span className="min-w-0"><span className="block truncate text-sm font-semibold text-slate-950 group-hover:text-blue-700 dark:text-white dark:group-hover:text-blue-300">{certification.nombre}</span><span className="mt-1 block truncate text-xs text-slate-500">{certification.codigoRequerimiento} · {STATUS_LABELS[certification.estado]}</span></span>
      <span className="flex items-center justify-between gap-3 pl-[3.25rem] text-xs text-slate-500 sm:pl-0"><span className={cn("rounded-full px-2 py-1 text-[11px] font-medium", STATUS_COLORS[certification.estado])}>{STATUS_LABELS[certification.estado]}</span><span className="whitespace-nowrap">{formatRelative(certification.updatedAt)}</span><ChevronRight className="h-4 w-4" /></span>
    </button>
  );
}

function VisitActivity({ item, onOpen }: { item: VisitedItem; onOpen: () => void }) {
  return (
    <button type="button" onClick={onOpen} className="group grid w-full min-w-0 gap-3 rounded-xl px-3 py-3 text-left transition hover:bg-slate-50 sm:grid-cols-[44px_minmax(0,1fr)_auto] sm:items-center dark:hover:bg-slate-900">
      <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-950/30 dark:text-blue-300"><VisitedIcon item={item} /></span>
      <span className="min-w-0"><span className="block truncate text-sm font-semibold text-slate-950 group-hover:text-blue-700 dark:text-white dark:group-hover:text-blue-300">{item.name}</span><span className="mt-1 block truncate text-xs text-slate-500">{item.parentName || (item.type === "space" ? "Espacio" : item.type === "page" ? "Página" : "Certificación")}</span></span>
      <span className="flex items-center justify-end gap-3 pl-[3.25rem] text-xs text-slate-500 sm:pl-0"><span className="whitespace-nowrap">{formatRelative(item.timestamp)}</span><ChevronRight className="h-4 w-4" /></span>
    </button>
  );
}

export function ForYouPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const certifications = useGtiStore((state) => state.certifications);
  const testCases = useGtiStore((state) => state.testCases);
  const defects = useGtiStore((state) => state.defects);
  const { visitedItems } = useVisitedItems();
  const { assignments } = useAssignments();
  const [feedMode, setFeedMode] = useState<FeedMode>("work");
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState<AssistantAnswer | null>(null);

  const portfolio = useMemo(() => buildCertificationPortfolio(certifications, testCases, defects), [certifications, testCases, defects]);
  const insights = useMemo(() => buildDashboardInsights(portfolio.rows, certifications), [portfolio.rows, certifications]);
  const recentCertifications = useMemo(() => [...certifications].sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()).slice(0, 8), [certifications]);
  const frequentVisits = visitedItems.slice(0, 4);
  const myAssignments = assignments.filter((assignment) => assignment.assignedTo === "Yo" || assignment.assignedTo === "Automático").slice(0, 4);

  const submitQuestion = (event: FormEvent) => {
    event.preventDefault();
    if (!question.trim()) return;
    setAnswer(buildAnswer(question, portfolio.summary.activeCertifications, insights.attentionRows.length, portfolio.summary.executionPercent, portfolio.summary.openDefects, insights.averageDocumentationPercent));
  };

  return (
    <div className="min-h-full bg-white text-slate-950 dark:bg-slate-950 dark:text-white">
      <main className="mx-auto min-w-0 max-w-7xl px-4 py-8 sm:px-6 lg:px-10 lg:py-12">
        <section className="mx-auto max-w-5xl text-center">
          <div className="mx-auto flex h-9 w-9 items-center justify-center rounded-full bg-amber-50 text-amber-500 dark:bg-amber-950/30"><Sparkles className="h-5 w-5" /></div>
          <h1 className="mt-3 text-2xl font-bold tracking-tight sm:text-3xl">Hola, {firstName(user?.nombre || user?.username)}. ¿Qué toca hacer hoy?</h1>
          <p className="mx-auto mt-2 max-w-2xl text-sm text-slate-500 dark:text-slate-400">Consulta el estado real de certificaciones, defectos y documentación sin salir de tu espacio de trabajo.</p>

          <form onSubmit={submitQuestion} className="mt-7 overflow-hidden rounded-2xl border border-slate-200 bg-white text-left shadow-[0_18px_50px_-24px_rgba(15,23,42,0.35)] dark:border-slate-800 dark:bg-slate-900">
            <label className="block p-4 sm:p-5">
              <span className="sr-only">Pregunta lo que quieras sobre el trabajo</span>
              <textarea value={question} onChange={(event) => setQuestion(event.target.value)} rows={2} placeholder="Pregunta lo que quieras sobre el trabajo" className="w-full resize-none bg-transparent text-base text-slate-950 outline-none placeholder:text-slate-400 dark:text-white" />
            </label>
            <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 px-3 py-2.5 dark:border-slate-800 sm:px-4">
              <button type="button" className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800" aria-label="Agregar contexto"><Plus className="h-4 w-4" /></button>
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-blue-50 px-2.5 py-1.5 text-xs font-semibold text-blue-700 dark:bg-blue-950/40 dark:text-blue-300"><ShieldCheck className="h-3.5 w-3.5" /> Certificaciones</span>
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-rose-50 px-2.5 py-1.5 text-xs font-semibold text-rose-700 dark:bg-rose-950/40 dark:text-rose-300"><Bug className="h-3.5 w-3.5" /> Defectos</span>
              <span className="ml-auto inline-flex items-center gap-1.5 text-xs font-medium text-slate-500"><Bot className="h-4 w-4" /> Automático</span>
              <button type="submit" disabled={!question.trim()} className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-600 text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-400 dark:disabled:bg-slate-800" aria-label="Enviar pregunta"><ArrowUp className="h-4 w-4" /></button>
            </div>
          </form>

          {answer && (
            <section aria-live="polite" className="mt-4 rounded-2xl border border-blue-100 bg-blue-50/60 p-4 text-left dark:border-blue-900/50 dark:bg-blue-950/20 sm:p-5">
              <div className="flex items-start gap-3"><span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-white"><Bot className="h-4 w-4" /></span><div className="min-w-0 flex-1"><h2 className="text-sm font-semibold text-slate-950 dark:text-white">Resumen de QA</h2><p className="mt-1 text-sm leading-6 text-slate-600 dark:text-slate-300">{answer.body}</p><div className="mt-3 flex flex-wrap gap-2">{answer.highlights.map((item) => <span key={item.label} className={cn("rounded-lg px-2.5 py-1.5 text-xs font-semibold", item.tone)}>{item.value} {item.label.toLowerCase()}</span>)}</div></div></div>
            </section>
          )}
        </section>

        <section className="mt-10">
          <div className="flex items-center justify-between gap-3"><div><h2 className="text-lg font-bold">Visitados con frecuencia</h2><p className="mt-1 text-sm text-slate-500">Accesos directos a tu contexto más consultado.</p></div><Link to="/recent" className="text-sm font-semibold text-blue-600 hover:text-blue-700 dark:text-blue-400">Ver recientes</Link></div>
          {frequentVisits.length > 0 ? (
            <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{frequentVisits.map((item) => <button key={`${item.type}-${item.id}`} type="button" onClick={() => navigate(item.href)} className="flex min-w-0 items-center gap-3 rounded-xl border border-slate-200 p-3 text-left transition hover:border-blue-200 hover:shadow-sm dark:border-slate-800 dark:bg-slate-900 dark:hover:border-blue-900"><span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-200"><VisitedIcon item={item} /></span><span className="min-w-0"><span className="block truncate text-sm font-semibold">{item.name}</span><span className="mt-0.5 block truncate text-xs text-slate-500">{item.parentName || "QA Wiki"}</span></span></button>)}</div>
          ) : (
            <div className="mt-4 flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-4 text-sm text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300"><CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-500" /><span>Aún no has visitado ningún lugar. Abre certificaciones o espacios para construir tus accesos frecuentes.</span></div>
          )}
        </section>

        <div className="mt-10 grid min-w-0 gap-8 xl:grid-cols-[minmax(0,1fr)_19rem]">
          <section className="min-w-0">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div><h2 className="text-xl font-bold">¿Y ahora qué?</h2><p className="mt-1 text-sm text-slate-500">Retoma el trabajo desde donde lo dejaste.</p></div>
              <div className="inline-flex w-full rounded-xl bg-slate-100 p-1 sm:w-auto dark:bg-slate-900">
                <button type="button" onClick={() => setFeedMode("work")} className={cn("flex-1 rounded-lg px-3 py-1.5 text-sm font-semibold transition sm:flex-none", feedMode === "work" ? "bg-white text-slate-950 shadow-sm dark:bg-slate-800 dark:text-white" : "text-slate-500")}>En lo que he trabajado</button>
                <button type="button" onClick={() => setFeedMode("visits")} className={cn("flex-1 rounded-lg px-3 py-1.5 text-sm font-semibold transition sm:flex-none", feedMode === "visits" ? "bg-white text-slate-950 shadow-sm dark:bg-slate-800 dark:text-white" : "text-slate-500")}>Con visitas</button>
              </div>
            </div>
            <div className="mt-4 divide-y divide-slate-100 rounded-2xl border border-slate-200 bg-white p-1 dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-900">
              {feedMode === "work" ? recentCertifications.map((certification) => <CertificationActivity key={certification.id} certification={certification} onOpen={() => navigate(`/certifications/${certification.id}`)} />) : visitedItems.map((item) => <VisitActivity key={`${item.type}-${item.id}`} item={item} onOpen={() => navigate(item.href)} />)}
              {((feedMode === "work" && recentCertifications.length === 0) || (feedMode === "visits" && visitedItems.length === 0)) && <div className="flex flex-col items-center px-4 py-12 text-center"><SearchCheck className="h-8 w-8 text-slate-300" /><p className="mt-3 text-sm font-semibold">Todavía no hay actividad</p><p className="mt-1 text-xs text-slate-500">Tu trabajo y visitas aparecerán aquí.</p></div>}
            </div>
          </section>

          <aside className="min-w-0">
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center gap-2"><Target className="h-4 w-4 text-blue-600" /><h2 className="text-sm font-semibold">Mi foco</h2><span className="ml-auto rounded-full bg-white px-2 py-0.5 text-xs font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-200">{myAssignments.length}</span></div>
              <div className="mt-3 space-y-2">{myAssignments.length > 0 ? myAssignments.map((assignment) => <button key={assignment.id} type="button" onClick={() => assignment.certificationId && navigate(`/certifications/${assignment.certificationId}`)} className="w-full rounded-xl bg-white p-3 text-left shadow-sm dark:bg-slate-800"><span className="block truncate text-xs font-semibold">{assignment.title}</span><span className="mt-1 flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400"><Clock3 className="h-3 w-3" /> {assignment.status}</span></button>) : <p className="rounded-xl bg-white px-3 py-5 text-center text-xs leading-5 text-slate-500 dark:bg-slate-800">No tienes asignaciones pendientes.</p>}</div>
              <div className="mt-4 grid grid-cols-2 gap-2"><Link to="/dashboard" className="flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2 py-2 text-xs font-semibold hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800"><Users className="h-3.5 w-3.5" /> Equipo</Link><Link to="/favorites" className="flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2 py-2 text-xs font-semibold hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800"><Star className="h-3.5 w-3.5" /> Favoritos</Link></div>
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
}
