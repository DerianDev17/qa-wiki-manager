import { describe, expect, it } from "vitest";
import type { GtiCertification, GtiDefect, GtiTestCase, TimeEntry } from "@/types";
import {
  buildCertificationPortfolio,
  certificationRowsToCsv,
} from "@/utils/certificationAnalytics";

function certification(overrides: Partial<GtiCertification> = {}): GtiCertification {
  return {
    id: 1,
    codigoRequerimiento: "REQ-001",
    nombre: "Pagos QR",
    tipo: "requerimiento_interno",
    solicitante: "Producto",
    responsableFuncional: "Ana",
    administradorQA: "Mario",
    testerQA: "Lucia",
    estado: "ejecucion_pruebas",
    prioridad: "high",
    fechaSolicitud: "2026-07-01",
    fechaPlanInicio: "2026-07-02",
    fechaPlanFin: "2026-07-18",
    descripcion: "",
    documentacion: [
      { id: "requerimiento_funcional", label: "Requerimiento", completed: true, optional: false, justificacion: "" },
      { id: "diseno_tecnico", label: "Diseño", completed: false, optional: false, justificacion: "" },
      { id: "ambiente_qa_disponible", label: "Ambiente", completed: false, optional: true, justificacion: "" },
    ],
    suspensiones: [],
    leccionesAprendidas: [],
    historialEstado: [],
    etiquetas: [],
    createdAt: "2026-07-01T10:00:00",
    updatedAt: "2026-07-17T10:00:00",
    ...overrides,
  };
}

function testCase(id: number, estado: GtiTestCase["estado"]): GtiTestCase {
  return {
    id,
    certificationId: 1,
    identificador: `CP-${id}`,
    tipoPrueba: "Funcional",
    origenTransaccion: "Web",
    preRequisitos: "",
    nombre: `Caso ${id}`,
    descripcion: "",
    resultadoEsperado: "",
    tipoLectura: "",
    restriccionResultado: "",
    clasificacion: "obligatorio",
    estado,
    evidencias: [],
    ipOrigen: "",
    ipDestino: "",
    puerto: "",
    etiquetas: [],
    createdAt: "2026-07-01T10:00:00",
    updatedAt: "2026-07-01T10:00:00",
  };
}

function defect(id: number, estado: GtiDefect["estado"], clasificacion: GtiDefect["clasificacion"]): GtiDefect {
  return {
    id,
    certificationId: 1,
    identificador: `BUG-${id}`,
    fechaIdentificacion: "2026-07-10",
    descripcion: "",
    pasosReproducir: "",
    estado,
    clasificacion,
    evidencias: [],
    versionProducto: "1.0",
    responsableSolucion: "Dev",
    etiquetas: [],
    createdAt: "2026-07-10T10:00:00",
    updatedAt: "2026-07-10T10:00:00",
  };
}

function timeEntry(id: number, seconds: number): TimeEntry {
  return {
    id,
    gti_certification_id: 1,
    description: "Ejecución",
    start_time: "2026-07-15T09:00:00",
    end_time: "2026-07-15T10:00:00",
    duration_seconds: seconds,
    is_running: false,
    user: "lucia",
    created_at: "2026-07-15T09:00:00",
    updated_at: "2026-07-15T10:00:00",
    gti_certification_name: "Pagos QR",
  };
}

describe("buildCertificationPortfolio", () => {
  it("combines certification health, test execution, defects, documentation and effort", () => {
    const result = buildCertificationPortfolio(
      [certification()],
      [testCase(1, "completo"), testCase(2, "no_aplica"), testCase(3, "fallido"), testCase(4, "nuevo")],
      [defect(1, "nuevo", "alto"), defect(2, "cerrado", "medio")],
      [timeEntry(1, 3600), timeEntry(2, 1800)],
      new Date("2026-07-20T12:00:00"),
    );

    expect(result.rows[0]).toMatchObject({
      completedCases: 2,
      failedCases: 1,
      pendingCases: 1,
      progressPercent: 50,
      openDefects: 1,
      highDefects: 1,
      documentationPercent: 50,
      totalSeconds: 5400,
      scheduleStatus: "overdue",
    });
    expect(result.rows[0].riskReasons).toEqual(expect.arrayContaining(["Plazo vencido", "Defecto alto abierto"]));
    expect(result.summary).toMatchObject({
      totalCertifications: 1,
      activeCertifications: 1,
      atRiskCertifications: 1,
      totalCases: 4,
      completedCases: 2,
      executionPercent: 50,
      openDefects: 1,
    });
  });

  it("does not classify closed certifications as overdue or active", () => {
    const result = buildCertificationPortfolio(
      [certification({ estado: "certificada", fechaPlanFin: "2026-07-01" })],
      [],
      [],
      [],
      new Date("2026-07-20T12:00:00"),
      new Map([[1, 7200]]),
    );

    expect(result.rows[0].scheduleStatus).toBe("closed");
    expect(result.rows[0].totalSeconds).toBe(7200);
    expect(result.rows[0].riskReasons).toEqual([]);
    expect(result.summary.activeCertifications).toBe(0);
    expect(result.summary.completedCertifications).toBe(1);
  });
});

describe("certificationRowsToCsv", () => {
  it("creates an Excel-friendly certification report and escapes cells", () => {
    const { rows } = buildCertificationPortfolio(
      [certification({ nombre: "Pagos, QR" })],
      [],
      [],
      [],
      new Date("2026-07-10T12:00:00"),
    );

    const csv = certificationRowsToCsv(rows, (status) => status);

    expect(csv.startsWith("\uFEFF")).toBe(true);
    expect(csv).toContain("Código,Certificación,Estado");
    expect(csv).toContain('REQ-001,"Pagos, QR",ejecucion_pruebas');
  });
});
