import { useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { useGtiStore } from "@/store/gtiStore";

const STATE_COLORS: Record<string, string> = {
  certificada: "bg-green-500",
  no_certificada: "bg-red-500",
  suspendida: "bg-yellow-500",
  ejecucion_pruebas: "bg-blue-500",
  con_defectos: "bg-orange-500",
  en_re_testing: "bg-purple-500",
};

function getProgressColor(estado: string): string {
  return STATE_COLORS[estado] || "bg-gray-300 dark:bg-gray-600";
}

function getProgressWidth(estado: string): number {
  if (estado === "certificada" || estado === "cerrada") return 100;
  if (estado === "no_certificada") return 100;
  if (estado === "ejecucion_pruebas" || estado === "con_defectos" || estado === "en_re_testing") return 65;
  if (estado === "informe_elaboracion" || estado === "informe_revision" || estado === "pendiente_cierre") return 85;
  if (estado === "plan_pruebas_aprobado" || estado === "guion_pruebas_aprobado" || estado === "autorizado_para_qa") return 40;
  if (estado === "tester_qa_asignado" || estado === "plan_pruebas_elaboracion" || estado === "plan_pruebas_revision") return 25;
  if (estado === "validando_ambiente_qa" || estado === "validando_documentacion") return 10;
  return 5;
}

export function SpaceTimeline({ spaceId }: { spaceId: number }) {
  const navigate = useNavigate();
  const certifications = useGtiStore((s) => s.certifications);

  const certs = useMemo(
    () => certifications.filter((c) => c.space_id === spaceId && c.estado !== "cerrada"),
    [certifications, spaceId]
  );

  const sorted = useMemo(
    () => [...certs].sort((a, b) => a.fechaPlanInicio.localeCompare(b.fechaPlanInicio)),
    [certs]
  );

  if (sorted.length === 0) return null;

  return (
    <div className="bg-card rounded-xl border border-border p-4">
      <h3 className="text-sm font-semibold text-foreground/80 mb-4">Línea de tiempo</h3>
      <div className="space-y-2">
        {sorted.map((cert) => {
          const tester = [cert.testerQA, ...(cert.testerQaList || [])].filter(Boolean).join(", ");
          return (
            <button
              key={cert.id}
              onClick={() => navigate(`/certifications/${cert.id}`)}
              className="w-full text-left p-3 rounded-xl border border-border hover:bg-muted/30 transition-colors group"
            >
              <div className="flex items-start justify-between gap-2 mb-2">
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-foreground truncate">
                    {cert.codigoRequerimiento}
                  </p>
                  <p className="text-xs text-muted-foreground truncate mt-0.5">{cert.nombre}</p>
                </div>
                <span className="text-[10px] text-muted-foreground/60 shrink-0 mt-0.5 font-mono">
                  {cert.fechaPlanInicio || "—"}&rarr;{cert.fechaPlanFin || "—"}
                </span>
              </div>
              <div className="h-1.5 bg-muted rounded-full overflow-hidden mb-1.5">
                <div
                  className={`h-full rounded-full transition-all ${getProgressColor(cert.estado)}`}
                  style={{ width: `${getProgressWidth(cert.estado)}%` }}
                />
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[10px] text-muted-foreground truncate max-w-[60%]">
                  {tester || "Sin tester"}
                </span>
                <span className="text-[10px] text-muted-foreground capitalize">{cert.estado.replace(/_/g, " ")}</span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
