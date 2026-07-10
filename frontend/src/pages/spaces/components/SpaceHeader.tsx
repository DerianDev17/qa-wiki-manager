import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Settings, Trash2, Shield, Users, AlertCircle, CheckCircle, Archive, Eye, Clock, Calendar, User, Tag, Star } from "lucide-react";
import { TimeTrackerWidget } from "@/components/ui/TimeTrackerWidget";
import { api } from "@/services/api";
import { useGtiStore } from "@/store/gtiStore";
import { useAppStore } from "@/store/appStore";
import type { Space, SpaceStatus } from "@/types";
import { useMemo } from "react";

const STATUS_CONFIG: Record<SpaceStatus, { label: string; className: string }> = {
  active: { label: "Activo", className: "bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400" },
  archived: { label: "Archivado", className: "bg-gray-100 dark:bg-gray-900/30 text-gray-500 dark:text-gray-400" },
  in_review: { label: "En revisión", className: "bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400" },
};

const STATUS_ICON: Record<SpaceStatus, typeof Archive> = {
  active: CheckCircle,
  archived: Archive,
  in_review: Eye,
};

function formatDateRange(start: string | null, end: string | null): string {
  if (!start && !end) return "";
  const fmt = (d: string) => {
    const [y, m] = d.split("-");
    const months = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"];
    return `${months[parseInt(m || "1") - 1] || m} ${y || ""}`;
  };
  if (start && end) return `${fmt(start)} — ${fmt(end)}`;
  if (start) return `Desde ${fmt(start)}`;
  return `Hasta ${fmt(end!)}`;
}

function SpaceHeader({
  space,
  onBack,
  onEdit,
  onDelete,
}: {
  space: Space | undefined;
  onBack: () => void;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const certifications = useGtiStore((s) => s.certifications);
  const testCases = useGtiStore((s) => s.testCases);
  const defects = useGtiStore((s) => s.defects);
  const toggleFavoriteSpace = useAppStore((s) => s.toggleFavoriteSpace);
  const isFavorite = useAppStore((s) => space ? s.favoriteSpaces.has(space.id) : false);

  const { data: derived = [] } = useQuery({
    queryKey: ["space-derived-members", space?.id],
    queryFn: () => api.spaces.getDerivedMembers(space!.id),
    enabled: !!space?.id,
  });

  const spaceCerts = useMemo(() => certifications.filter((c) => c.space_id === space?.id), [certifications, space?.id]);
  const spaceCases = useMemo(() => testCases.filter((tc) => spaceCerts.some((c) => c.id === tc.certificationId)), [testCases, spaceCerts]);
  const openDefects = useMemo(() => defects.filter((d) => spaceCerts.some((c) => c.id === d.certificationId) && d.estado !== "cerrado" && d.estado !== "resuelto"), [defects, spaceCerts]);
  const completedCases = useMemo(() => spaceCases.filter((tc) => tc.estado === "completo" || tc.estado === "no_aplica" || tc.estado === "cerrado_con_observacion"), [spaceCases]);
  const todayComplete = useMemo(() => spaceCases.filter((tc) => { const f = tc.fechaEjecucion?.split("T")[0]; return f === new Date().toISOString().split("T")[0] && (tc.estado === "completo" || tc.estado === "no_aplica"); }).length, [spaceCases]);

  const allMembers = useMemo(() => {
    const map = new Map<string, string>();
    for (const m of derived) map.set(m.user_name, m.user_role);
    for (const cert of spaceCerts) {
      if (cert.administradorQA) map.set(cert.administradorQA, "administrador_qa");
      if (cert.testerQA) map.set(cert.testerQA, "tester_qa");
      for (const t of cert.testerQaList || []) if (t) map.set(t, "tester_qa");
    }
    return Array.from(map.entries()).map(([user_name, user_role]) => ({ user_name, user_role }));
  }, [derived, spaceCerts]);

  const isArchived = space?.status === "archived";
  const statusCfg = space?.status ? STATUS_CONFIG[space.status] : STATUS_CONFIG.active;
  const StatusIcon = space?.status ? STATUS_ICON[space.status] : CheckCircle;
  const dateRange = formatDateRange(space?.start_date || null, space?.end_date || null);

  return (
    <div className="mb-6">
      <button onClick={onBack}
        className="flex items-center gap-2 text-muted-foreground hover:text-foreground mb-4 group transition-colors">
        <ArrowLeft className="w-4 h-4 group-hover:-translate-x-0.5 transition-transform" />
        <span className="text-sm">Volver al inicio</span>
      </button>

      {isArchived && (
        <div className="mb-4 flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-700 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-300">
          <Archive className="h-4 w-4 shrink-0" />
          Este espacio está archivado — Solo lectura. No se pueden crear ni modificar elementos.
        </div>
      )}

      {/* Bento header card */}
      <div className="bg-card rounded-2xl border border-border overflow-hidden">
        {space?.banner_url && (
          <div className="h-40 w-full bg-muted overflow-hidden">
            <img
              src={space.banner_url}
              alt={space.name}
              className="h-full w-full object-cover"
            />
          </div>
        )}
        <div className="p-6">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-start gap-5 min-w-0">
              <div className="w-16 h-16 rounded-2xl flex items-center justify-center text-3xl shrink-0 bg-primary/5 border border-primary/10"
                style={{ backgroundColor: space?.color ? `${space.color}15` : undefined, borderColor: space?.color ? `${space.color}30` : undefined }}>
                {space?.icon || "📁"}
              </div>
              <div className="min-w-0 pt-0.5">
                <div className="flex items-center gap-3 mb-1 flex-wrap">
                  <span className="text-[11px] font-mono font-semibold text-muted-foreground uppercase tracking-[0.08em]">{space?.key}</span>
                  <span className={`inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-medium rounded-full ${statusCfg.className}`}>
                    <StatusIcon className="h-3 w-3" />
                    {statusCfg.label}
                  </span>
                  {space?.is_public ? (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-medium rounded-full bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400">Público</span>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-medium rounded-full bg-muted text-muted-foreground">Privado</span>
                  )}
                  {space?.owner_name && (
                    <div className="flex items-center gap-1 px-2 py-0.5 text-[10px] font-medium rounded-full bg-primary/5 text-primary">
                      <User className="h-3 w-3" />
                      {space.owner_name}
                    </div>
                  )}
                </div>
                <h1 className="text-2xl font-bold tracking-tight text-foreground truncate flex items-center gap-2">
                  {space?.name}
                  <button
                    type="button"
                    onClick={() => space && toggleFavoriteSpace(space.id)}
                    className="shrink-0"
                    title={isFavorite ? "Quitar de favoritos" : "Agregar a favoritos"}
                  >
                    <Star
                      className={`h-5 w-5 transition-colors ${
                        isFavorite ? "fill-amber-400 text-amber-400" : "text-muted-foreground hover:text-amber-400"
                      }`}
                    />
                  </button>
                </h1>
                {space?.description && (
                  <p className="text-sm text-muted-foreground mt-1.5 leading-relaxed max-w-xl">{space.description}</p>
                )}
                <div className="flex flex-wrap items-center gap-3 mt-3">
                  {dateRange && (
                    <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                      <Calendar className="h-3.5 w-3.5" />
                      {dateRange}
                    </div>
                  )}
                  {(space?.tags || []).length > 0 && (
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <Tag className="h-3.5 w-3.5 text-muted-foreground" />
                      {space!.tags!.map((tag) => (
                        <span key={tag} className="px-2 py-0.5 text-[10px] font-medium rounded-full bg-primary/5 text-primary border border-primary/10">
                          {tag}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0 pt-1">
              <TimeTrackerWidget compact />
              {!isArchived && (
                <button onClick={onDelete}
                  className="flex items-center gap-2 px-3 py-2 text-sm text-destructive hover:bg-destructive/10 rounded-xl transition-colors">
                  <Trash2 className="w-4 h-4" />
                  <span className="hidden sm:inline">Eliminar</span>
                </button>
              )}
              <button onClick={onEdit}
                className="flex items-center gap-2 px-3 py-2 text-sm text-muted-foreground hover:bg-muted rounded-xl transition-colors">
                <Settings className="w-4 h-4" />
                <span className="hidden sm:inline">Configurar</span>
              </button>
            </div>
          </div>

          {allMembers.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 mt-5 pt-4 border-t border-border">
              <Users className="w-4 h-4 text-muted-foreground shrink-0" />
              {allMembers.map((m) => (
                <div key={m.user_name}
                  className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs bg-muted/50 border border-border">
                  <span className="w-5 h-5 rounded-full bg-primary/10 flex items-center justify-center text-[10px] font-semibold text-primary">
                    {m.user_name.charAt(0).toUpperCase()}
                  </span>
                  <span className="text-foreground/80">{m.user_name}</span>
                  {m.user_role === "administrador_qa" && <Shield className="w-3 h-3 text-amber-500" />}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Live metrics */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-4">
        <div className="bg-card rounded-xl border border-border border-l-[3px] border-l-primary/40 p-4 flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
            <Shield className="w-4 h-4 text-primary" />
          </div>
          <div className="min-w-0">
            <p className="text-lg font-bold font-mono text-foreground">{spaceCerts.length}</p>
            <p className="text-[11px] text-muted-foreground">Certificaciones</p>
          </div>
        </div>
        <div className="bg-card rounded-xl border border-border border-l-[3px] border-l-emerald-500/40 p-4 flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-emerald-100 dark:bg-emerald-900/30 flex items-center justify-center shrink-0">
            <CheckCircle className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          </div>
          <div className="min-w-0">
            <p className="text-lg font-bold font-mono text-foreground">
              {spaceCases.length > 0 ? `${Math.round(completedCases.length / spaceCases.length * 100)}%` : "—"}
            </p>
            <p className="text-[11px] text-muted-foreground">Completado</p>
          </div>
        </div>
        <div className="bg-card rounded-xl border border-border border-l-[3px] border-l-orange-500/40 p-4 flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-orange-100 dark:bg-orange-900/30 flex items-center justify-center shrink-0">
            <AlertCircle className="w-4 h-4 text-orange-600 dark:text-orange-400" />
          </div>
          <div className="min-w-0">
            <p className="text-lg font-bold font-mono text-foreground">{openDefects.length}</p>
            <p className="text-[11px] text-muted-foreground">Defectos abiertos</p>
          </div>
        </div>
        <div className="bg-card rounded-xl border border-border border-l-[3px] border-l-cyan-500/40 p-4 flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-cyan-100 dark:bg-cyan-900/30 flex items-center justify-center shrink-0">
            <CheckCircle className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
          </div>
          <div className="min-w-0">
            <p className="text-lg font-bold font-mono text-foreground">{todayComplete}</p>
            <p className="text-[11px] text-muted-foreground">Completados hoy</p>
          </div>
        </div>
      </div>
    </div>
  );
}

export { SpaceHeader };
