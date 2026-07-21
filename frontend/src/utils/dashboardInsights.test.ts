import { describe, expect, it } from "vitest";
import type { GtiCertification } from "@/types";
import type { CertificationReportRow } from "@/utils/certificationAnalytics";
import { buildDashboardInsights } from "@/utils/dashboardInsights";

function row(overrides: Partial<CertificationReportRow>): CertificationReportRow {
  return {
    id: 1,
    code: "REQ-001",
    name: "Pagos QR",
    status: "ejecucion_pruebas",
    tester: "Lucía",
    priority: "medium",
    plannedEnd: "2026-07-25",
    totalCases: 10,
    completedCases: 5,
    failedCases: 0,
    pendingCases: 5,
    progressPercent: 50,
    openDefects: 0,
    highDefects: 0,
    documentationPercent: 80,
    totalSeconds: 0,
    scheduleStatus: "on_track",
    riskReasons: [],
    ...overrides,
  };
}

function certification(id: number, updatedAt: string): GtiCertification {
  return {
    id,
    codigoRequerimiento: `REQ-${id}`,
    nombre: `Certificación ${id}`,
    tipo: "requerimiento_interno",
    solicitante: "Producto",
    responsableFuncional: "Ana",
    administradorQA: "Mario",
    testerQA: "Lucía",
    estado: "ejecucion_pruebas",
    prioridad: "medium",
    fechaSolicitud: "2026-07-01",
    fechaPlanInicio: "2026-07-02",
    fechaPlanFin: "2026-07-25",
    descripcion: "",
    documentacion: [],
    suspensiones: [],
    leccionesAprendidas: [],
    historialEstado: [],
    etiquetas: [],
    createdAt: "2026-07-01T10:00:00",
    updatedAt,
  };
}

describe("buildDashboardInsights", () => {
  it("prioritizes risky work and aggregates active tester workload", () => {
    const insights = buildDashboardInsights(
      [
        row({ id: 1, priority: "high", riskReasons: ["Plazo vencido", "Defecto alto abierto"], highDefects: 1 }),
        row({ id: 2, tester: "Lucía", totalCases: 20, completedCases: 15, progressPercent: 75, documentationPercent: 60 }),
        row({ id: 3, tester: "Diego", status: "certificada", totalCases: 8, completedCases: 8, progressPercent: 100 }),
        row({ id: 4, tester: "Sin asignar", status: "pendiente_asignacion_qa", riskReasons: ["Sin tester asignado"] }),
      ],
      [certification(1, "2026-07-19T10:00:00"), certification(2, "2026-07-20T10:00:00")],
    );

    expect(insights.attentionRows.map((item) => item.id)).toEqual([1, 4]);
    expect(insights.averageDocumentationPercent).toBe(73);
    expect(insights.testerWorkload).toEqual([
      expect.objectContaining({
        tester: "Lucía",
        activeCertifications: 2,
        completedCases: 20,
        totalCases: 30,
        atRiskCertifications: 1,
      }),
    ]);
    expect(insights.recentCertifications.map((item) => item.id)).toEqual([2, 1]);
  });

  it("counts certifications due soon without treating closed work as active", () => {
    const insights = buildDashboardInsights(
      [
        row({ id: 1, scheduleStatus: "due_soon" }),
        row({ id: 2, status: "cerrada", scheduleStatus: "closed" }),
      ],
      [],
    );

    expect(insights.activeRows).toHaveLength(1);
    expect(insights.dueSoonCertifications).toBe(1);
  });
});
