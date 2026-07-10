import type { GtiCertificationStatus } from "@/types";
import { STATUS_FLOW } from "./constants";

export function getNextStatuses(current: GtiCertificationStatus): GtiCertificationStatus[] {
  const idx = STATUS_FLOW.indexOf(current);
  if (idx === -1 || idx >= STATUS_FLOW.length - 1) return [];
  return STATUS_FLOW.slice(idx + 1, idx + 5);
}

export function getReopenStatuses(current: GtiCertificationStatus): GtiCertificationStatus[] {
  if (current === "certificada" || current === "no_certificada" || current === "cerrada") {
    return ["pendiente_cierre", "informe_elaboracion", "informe_revision"];
  }

  return [];
}

export function formatDate(d: string) {
  try {
    return new Date(d).toLocaleDateString("es-PE", { year: "numeric", month: "short", day: "numeric" });
  } catch {
    return d;
  }
}
