import type { GtiDefect, GtiDefectStatus, GtiTestCase } from "@/types";

export interface DefectProcessAction {
  targetStatus: GtiDefectStatus;
  label: string;
  description: string;
  tone: "primary" | "success" | "warning" | "muted";
}

export const DEFECT_STATUS_LABELS: Record<GtiDefectStatus, string> = {
  nuevo: "Nuevo",
  en_revision: "En revisión",
  pendiente: "Pendiente",
  resuelto: "Resuelto",
  cerrado: "Cerrado",
};

export const DEFECT_STATUS_COLORS: Record<GtiDefectStatus, string> = {
  nuevo: "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300",
  en_revision: "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-300",
  pendiente: "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300",
  resuelto: "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300",
  cerrado: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300",
};

export function canMarkDefectPending(defect: GtiDefect, testCase?: GtiTestCase): boolean {
  return defect.estado === "en_revision" && testCase?.clasificacion === "deseable";
}

export function getDefectProcessActions(defect: GtiDefect, testCase?: GtiTestCase): DefectProcessAction[] {
  if (defect.estado === "nuevo") {
    return [{
      targetStatus: "en_revision",
      label: "Enviar a revisión",
      description: "El defecto fue informado al solicitante y queda en revisión.",
      tone: "primary",
    }];
  }

  if (defect.estado === "en_revision") {
    const actions: DefectProcessAction[] = [{
      targetStatus: "resuelto",
      label: "Registrar solución",
      description: "QA recibió la respuesta del solicitante con el detalle de solución.",
      tone: "success",
    }];

    if (canMarkDefectPending(defect, testCase)) {
      actions.push({
        targetStatus: "pendiente",
        label: "Dejar pendiente",
        description: "Solo para casos deseables que no se atenderán en esta certificación.",
        tone: "muted",
      });
    }

    return actions;
  }

  if (defect.estado === "resuelto") {
    return [
      {
        targetStatus: "cerrado",
        label: "Cerrar por regresión OK",
        description: "QA validó satisfactoriamente la corrección.",
        tone: "success",
      },
      {
        targetStatus: "en_revision",
        label: "Devolver a revisión",
        description: "La regresión falló y requiere una nueva solución.",
        tone: "warning",
      },
    ];
  }

  if (defect.estado === "pendiente") {
    return [{
      targetStatus: "en_revision",
      label: "Reabrir en revisión",
      description: "El defecto vuelve al proceso de revisión para continuar su atención.",
      tone: "primary",
    }];
  }

  return [];
}
