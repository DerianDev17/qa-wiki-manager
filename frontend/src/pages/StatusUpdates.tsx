import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Activity,
  Search,
  ArrowRight,
  Shield,
  CheckCircle2,
  Clock,
  AlertTriangle,
} from "lucide-react";
import { useGtiStore } from "@/store/gtiStore";
import { STATUS_LABELS, STATUS_COLORS } from "@/pages/certifications/constants";
import { cn } from "@/utils/cn";
import type { GtiStatusChange } from "@/types";

type FilterGroup = "all" | "recent" | "certifications" | "defects";

function formatTimestamp(ts: string) {
  const date = new Date(ts);
  const now = new Date();
  const diff = now.getTime() - date.getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "Ahora";
  if (mins < 60) return `Hace ${mins} min`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `Hace ${hours}h`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `Hace ${days}d`;
  return new Intl.DateTimeFormat("es-EC", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

function formatDate(ts: string) {
  return new Intl.DateTimeFormat("es-EC", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(ts));
}

interface StatusUpdate {
  id: string;
  entityType: "certification" | "test-case" | "defect";
  entityId: number;
  entityName: string;
  fromStatus: string;
  toStatus: string;
  toStatusLabel: string;
  toStatusColor: string;
  changedAt: string;
  changedBy: string;
  reason?: string;
  href: string;
}

function getStatusLabel(status: string): string {
  if (STATUS_LABELS[status as keyof typeof STATUS_LABELS]) {
    return STATUS_LABELS[status as keyof typeof STATUS_LABELS];
  }
  const caseLabels: Record<string, string> = {
    nuevo: "Nuevo",
    en_proceso: "En proceso",
    pendiente: "Pendiente",
    fallido: "Fallido",
    completo: "Completo",
    no_aplica: "No aplica",
    re_testing: "Re-testing",
    cerrado_con_observacion: "Cerrado con observacion",
    en_revision: "En revision",
    resuelto: "Resuelto",
    cerrado: "Cerrado",
  };
  const defectLabels: Record<string, string> = {
    nuevo: "Nuevo",
    en_revision: "En revision",
    pendiente: "Pendiente",
    resuelto: "Resuelto",
    cerrado: "Cerrado",
  };
  return caseLabels[status] || defectLabels[status] || status;
}

function getStatusColor(status: string): string {
  if (STATUS_COLORS[status as keyof typeof STATUS_COLORS]) {
    return STATUS_COLORS[status as keyof typeof STATUS_COLORS];
  }
  const caseColors: Record<string, string> = {
    nuevo: "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300",
    en_proceso: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300",
    pendiente: "bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-300",
    fallido: "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300",
    completo: "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300",
    no_aplica: "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400",
    re_testing: "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300",
    cerrado_con_observacion: "bg-gray-200 text-gray-600 dark:bg-gray-700 dark:text-gray-400",
    en_revision: "bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-300",
    resuelto: "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300",
    cerrado: "bg-gray-200 text-gray-600 dark:bg-gray-700 dark:text-gray-400",
  };
  return caseColors[status] || "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400";
}

const FILTER_TABS: { id: FilterGroup; label: string }[] = [
  { id: "all", label: "Todas" },
  { id: "recent", label: "Recientes" },
  { id: "certifications", label: "Certificaciones" },
];

export function StatusUpdatesPage() {
  const navigate = useNavigate();
  const { certifications, testCases, defects } = useGtiStore();
  const [filter, setFilter] = useState<FilterGroup>("all");
  const [query, setQuery] = useState("");

  const statusUpdates = useMemo(() => {
    const all: StatusUpdate[] = [];

    for (const cert of certifications) {
      const history = cert.historialEstado || [];
      for (const change of history) {
        all.push({
          id: `cert-${cert.id}-${change.id}`,
          entityType: "certification",
          entityId: cert.id,
          entityName: cert.nombre,
          fromStatus: change.fromStatus,
          toStatus: change.toStatus,
          toStatusLabel: getStatusLabel(change.toStatus),
          toStatusColor: getStatusColor(change.toStatus),
          changedAt: change.changedAt,
          changedBy: change.changedBy,
          reason: change.reason,
          href: `/certifications/${cert.id}`,
        });
      }
    }

    for (const tc of testCases) {
      const cert = certifications.find((c) => c.id === tc.certificationId);
      if (tc.estado !== "nuevo") {
        all.push({
          id: `case-active-${tc.id}`,
          entityType: "test-case",
          entityId: tc.id,
          entityName: tc.nombre,
          fromStatus: "nuevo",
          toStatus: tc.estado,
          toStatusLabel: getStatusLabel(tc.estado),
          toStatusColor: getStatusColor(tc.estado),
          changedAt: tc.updatedAt || tc.createdAt,
          changedBy: "",
          href: `/test-cases/${tc.id}`,
        });
      }
    }

    all.sort(
      (a, b) =>
        new Date(b.changedAt).getTime() - new Date(a.changedAt).getTime()
    );

    return all;
  }, [certifications, testCases, defects]);

  const filtered = useMemo(() => {
    let items = statusUpdates;
    if (filter === "recent") {
      const weekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
      items = items.filter((u) => new Date(u.changedAt).getTime() > weekAgo);
    }
    if (filter === "certifications") {
      items = items.filter((u) => u.entityType === "certification");
    }
    if (query.trim()) {
      const q = query.toLowerCase();
      items = items.filter(
        (u) =>
          u.entityName.toLowerCase().includes(q) ||
          u.toStatusLabel.toLowerCase().includes(q) ||
          u.fromStatus.toLowerCase().includes(q)
      );
    }
    return items;
  }, [statusUpdates, filter, query]);

  const grouped = useMemo(() => {
    const groups: Record<string, StatusUpdate[]> = {};
    for (const item of filtered) {
      const date = new Date(item.changedAt);
      const key = new Intl.DateTimeFormat("es-EC", {
        day: "numeric",
        month: "long",
        year: "numeric",
      }).format(date);
      if (!groups[key]) groups[key] = [];
      groups[key].push(item);
    }
    return groups;
  }, [filtered]);

  return (
    <div className="min-h-full bg-white dark:bg-gray-950">
      <div className="px-8 pt-8 pb-0 border-b border-gray-200 dark:border-gray-800">
        <div className="max-w-5xl">
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
            Actualizaciones de estado
          </h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
            Historial de cambios de estado en certificaciones y casos de prueba
          </p>
        </div>

        <div className="flex items-center gap-6 mt-6">
          {FILTER_TABS.map((tab) => {
            const count =
              tab.id === "all"
                ? statusUpdates.length
                : tab.id === "recent"
                  ? statusUpdates.filter(
                      (u) =>
                        new Date(u.changedAt).getTime() >
                        Date.now() - 7 * 24 * 60 * 60 * 1000
                    ).length
                  : statusUpdates.filter(
                      (u) => u.entityType === "certification"
                    ).length;
            if (tab.id !== "all" && count === 0) return null;
            return (
              <button
                key={tab.id}
                onClick={() => setFilter(tab.id)}
                className={cn(
                  "pb-2 text-sm font-medium border-b-2 transition-colors",
                  filter === tab.id
                    ? "border-blue-600 text-blue-600"
                    : "border-transparent text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-gray-200"
                )}
              >
                {tab.label}
                {count > 0 && (
                  <span className="ml-1.5 text-xs text-gray-400">{count}</span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      <div className="max-w-5xl px-8 py-6">
        <label className="relative block w-full max-w-xs">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar por nombre o estado"
            className="w-full h-10 pl-9 pr-3 rounded border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 text-sm text-gray-900 dark:text-white placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </label>

        <div className="mt-6">
          {filtered.length > 0 ? (
            <div className="space-y-8">
              {Object.entries(grouped).map(([date, items]) => (
                <div key={date}>
                  <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">
                    {date}
                  </h3>
                  <div className="relative pl-6 border-l-2 border-gray-200 dark:border-gray-800 space-y-3">
                    {items.map((update) => (
                      <button
                        key={update.id}
                        onClick={() => navigate(update.href)}
                        className="relative w-full text-left group -ml-6 pl-6 pr-4 py-3 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-900/70 transition-colors"
                      >
                        <div className="absolute left-0 top-4 w-3 h-3 rounded-full border-2 border-white dark:border-gray-950 bg-blue-500 group-hover:bg-blue-600" />
                        <div className="flex items-start gap-3">
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2">
                              <p className="text-sm font-medium text-gray-900 dark:text-white truncate">
                                {update.entityName}
                              </p>
                              <span className="text-xs text-gray-400 dark:text-gray-500">
                                {update.entityType === "certification"
                                  ? "Certificacion"
                                  : "Caso de prueba"}
                              </span>
                            </div>
                            <div className="flex items-center gap-2 mt-1 flex-wrap">
                              {update.fromStatus && (
                                <>
                                  <span
                                    className={cn(
                                      "inline-flex items-center px-2 py-0.5 rounded text-xs font-medium",
                                      getStatusColor(update.fromStatus)
                                    )}
                                  >
                                    {getStatusLabel(update.fromStatus)}
                                  </span>
                                  <ArrowRight className="w-3 h-3 text-gray-400 shrink-0" />
                                </>
                              )}
                              <span
                                className={cn(
                                  "inline-flex items-center px-2 py-0.5 rounded text-xs font-medium",
                                  update.toStatusColor
                                )}
                              >
                                {update.toStatusLabel}
                              </span>
                            </div>
                            {update.reason && (
                              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                                {update.reason}
                              </p>
                            )}
                          </div>
                          <span className="text-xs text-gray-400 dark:text-gray-500 whitespace-nowrap shrink-0 pt-0.5">
                            {formatTimestamp(update.changedAt)}
                          </span>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="max-w-lg py-14 text-center border border-dashed border-gray-300 dark:border-gray-800 rounded-lg">
              <Activity className="w-10 h-10 mx-auto text-gray-300 dark:text-gray-600 mb-3" />
              <p className="text-sm font-medium text-gray-900 dark:text-white">
                {statusUpdates.length === 0
                  ? "No hay actualizaciones de estado"
                  : "Sin resultados"}
              </p>
              <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                {statusUpdates.length === 0
                  ? "Los cambios de estado de certificaciones y casos de prueba apareceran aqui."
                  : "Intenta con otro filtro o busqueda."}
              </p>
              {statusUpdates.length === 0 && (
                <button
                  onClick={() => navigate("/certifications")}
                  className="inline-flex items-center gap-2 mt-4 px-3 py-2 rounded bg-blue-600 text-white text-sm font-medium hover:bg-blue-700"
                >
                  <Shield className="w-4 h-4" />
                  Ver certificaciones
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}