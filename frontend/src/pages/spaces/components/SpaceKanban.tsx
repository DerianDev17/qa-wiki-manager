import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useGtiStore } from "@/store/gtiStore";
import { Shield, ChevronRight, LayoutGrid, List, ArrowUpDown } from "lucide-react";
import { StatusBadge } from "@/pages/certifications/components/StatusBadge";
import type { GtiCertification, GtiCertificationStatus } from "@/types";

const KANBAN_COLUMNS: { id: string; label: string; states: GtiCertificationStatus[] }[] = [
  { id: "pendientes", label: "Pendientes", states: ["nueva_solicitud", "validando_ambiente_qa", "ambiente_no_disponible", "validando_documentacion", "documentacion_incompleta", "pendiente_asignacion_qa", "tester_qa_asignado"] },
  { id: "planificacion", label: "Planificación", states: ["plan_pruebas_elaboracion", "plan_pruebas_revision", "plan_pruebas_aprobado", "guion_pruebas_elaboracion", "guion_pruebas_validacion_funcional", "guion_pruebas_aprobado"] },
  { id: "ejecucion", label: "Ejecución", states: ["pendiente_autorizacion_paso_ambiente", "autorizado_para_qa", "despliegue_en_qa", "validacion_seguridad", "ejecucion_pruebas", "suspendida", "con_defectos", "en_re_testing"] },
  { id: "cierre", label: "Cierre", states: ["pendiente_cierre", "informe_elaboracion", "informe_revision", "certificada", "no_certificada", "cerrada"] },
];

const PRIORITY_COLORS: Record<string, string> = {
  alta: "border-l-red-500",
  media: "border-l-yellow-500",
  baja: "border-l-green-500",
};
const PRIORITY_DOT_COLORS: Record<string, string> = {
  alta: "bg-red-500",
  media: "bg-yellow-500",
  baja: "bg-green-500",
};

type SortField = "codigo" | "nombre" | "estado" | "prioridad" | "tester";
type SortDir = "asc" | "desc";

export function SpaceKanban({ spaceId }: { spaceId: number }) {
  const navigate = useNavigate();
  const certifications = useGtiStore((s) => s.certifications);
  const [viewMode, setViewMode] = useState<"kanban" | "table">("kanban");
  const [sortField, setSortField] = useState<SortField>("codigo");
  const [sortDir, setSortDir] = useState<SortDir>("asc");

  const spaceCerts = useMemo(
    () => certifications.filter((c) => c.space_id === spaceId),
    [certifications, spaceId]
  );

  const columns = useMemo(() =>
    KANBAN_COLUMNS.map((col) => ({
      ...col,
      certs: spaceCerts.filter((c) => col.states.includes(c.estado as GtiCertificationStatus)),
    })),
    [spaceCerts]
  );

  const sortedCerts = useMemo(() => {
    const sorted = [...spaceCerts];
    sorted.sort((a, b) => {
      let va: string, vb: string;
      switch (sortField) {
        case "codigo": va = a.codigoRequerimiento || ""; vb = b.codigoRequerimiento || ""; break;
        case "nombre": va = a.nombre || ""; vb = b.nombre || ""; break;
        case "estado": va = a.estado || ""; vb = b.estado || ""; break;
        case "prioridad": va = a.prioridad || ""; vb = b.prioridad || ""; break;
        case "tester": va = a.testerQA || ""; vb = b.testerQA || ""; break;
        default: return 0;
      }
      return sortDir === "asc" ? va.localeCompare(vb) : vb.localeCompare(va);
    });
    return sorted;
  }, [spaceCerts, sortField, sortDir]);

  const toggleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortField(field);
      setSortDir("asc");
    }
  };

  if (spaceCerts.length === 0) return null;

  return (
    <div className="bg-card rounded-xl border border-border p-4">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-semibold text-foreground/80">
          Certificaciones ({spaceCerts.length})
        </h3>
        <div className="flex items-center gap-1 bg-muted rounded-lg p-0.5">
          <button
            onClick={() => setViewMode("kanban")}
            className={`p-1.5 rounded-md transition-colors ${viewMode === "kanban" ? "bg-card shadow-sm text-foreground" : "text-muted-foreground hover:text-foreground"}`}
            title="Vista kanban"
          >
            <LayoutGrid className="h-3.5 w-3.5" />
          </button>
          <button
            onClick={() => setViewMode("table")}
            className={`p-1.5 rounded-md transition-colors ${viewMode === "table" ? "bg-card shadow-sm text-foreground" : "text-muted-foreground hover:text-foreground"}`}
            title="Vista tabla"
          >
            <List className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {viewMode === "kanban" ? (
        <div className="space-y-3">
          {columns.map((col) => (
            <div key={col.id}>
              <div className="flex items-center justify-between mb-2 px-0.5">
                <span className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">
                  {col.label}
                </span>
                <span className="text-[10px] text-muted-foreground bg-muted px-1.5 py-0.5 rounded-full font-mono">
                  {col.certs.length}
                </span>
              </div>
              <div className="space-y-1.5">
                {col.certs.map((cert) => {
                  const testers = [cert.testerQA, ...(cert.testerQaList || [])].filter(Boolean);
                  return (
                    <button
                      key={cert.id}
                      onClick={() => navigate(`/certifications/${cert.id}`)}
                      className={`w-full text-left p-2.5 rounded-xl border border-border border-l-[3px] hover:bg-muted/30 transition-colors ${PRIORITY_COLORS[cert.prioridad] || "border-l-border"}`}
                    >
                      <p className="text-xs font-semibold text-foreground truncate">
                        {cert.codigoRequerimiento}
                      </p>
                      <p className="text-[10px] text-muted-foreground truncate mt-0.5">{cert.nombre}</p>
                      {testers.length > 0 && (
                        <p className="text-[9px] text-muted-foreground/60 truncate mt-1">
                          {testers.join(", ")}
                        </p>
                      )}
                      <div className="flex items-center justify-between mt-1.5">
                        <span className="text-[9px] text-muted-foreground capitalize">
                          {cert.estado.replace(/_/g, " ")}
                        </span>
                        <ChevronRight className="w-3 h-3 text-muted-foreground/30" />
                      </div>
                    </button>
                  );
                })}
                {col.certs.length === 0 && (
                  <p className="text-[10px] text-muted-foreground/40 text-center py-3">Vacío</p>
                )}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-border">
                {(["codigo", "nombre", "estado", "prioridad", "tester"] as SortField[]).map((field) => (
                  <th key={field} className="py-2 px-2 text-left font-semibold text-muted-foreground">
                    <button onClick={() => toggleSort(field)} className="flex items-center gap-1 hover:text-foreground uppercase tracking-wider text-[10px]">
                      {field === "codigo" ? "Código" : field === "nombre" ? "Nombre" : field === "estado" ? "Estado" : field === "prioridad" ? "Prioridad" : "Tester"}
                      {sortField === field && (
                        <span className="text-[8px]">{sortDir === "asc" ? "▲" : "▼"}</span>
                      )}
                    </button>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {sortedCerts.map((cert) => (
                <tr
                  key={cert.id}
                  onClick={() => navigate(`/certifications/${cert.id}`)}
                  className="hover:bg-muted/30 cursor-pointer transition-colors"
                >
                  <td className="py-2 px-2 font-mono text-foreground">{cert.codigoRequerimiento}</td>
                  <td className="py-2 px-2 text-foreground max-w-[180px] truncate">{cert.nombre}</td>
                  <td className="py-2 px-2"><StatusBadge status={cert.estado} size="sm" /></td>
                  <td className="py-2 px-2">
                    <span className={`inline-block w-2 h-2 rounded-full mr-1.5 ${PRIORITY_DOT_COLORS[String(cert.prioridad)] || "bg-gray-400"}`} />
                    {cert.prioridad || "—"}
                  </td>
                  <td className="py-2 px-2 text-muted-foreground">{cert.testerQA || "—"}</td>
                </tr>
              ))}
              {sortedCerts.length === 0 && (
                <tr><td colSpan={5} className="py-6 text-center text-muted-foreground">Sin certificaciones</td></tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
