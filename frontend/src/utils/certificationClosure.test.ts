import { describe, expect, it } from "vitest";
import type { GtiCertification, GtiDefect, GtiTestCase } from "@/types";
import { evaluateCertificationClosure } from "./certificationClosure";

const baseCert: GtiCertification = {
  id: 10,
  codigoRequerimiento: "REQ-CLOSE-001",
  nombre: "Certificacion de cierre",
  tipo: "requerimiento_interno",
  solicitante: "Solicitante",
  responsableFuncional: "Funcional",
  administradorQA: "Admin QA",
  testerQA: "Tester QA",
  estado: "pendiente_cierre",
  prioridad: "medium",
  fechaSolicitud: "2026-05-24",
  fechaPlanInicio: "",
  fechaPlanFin: "",
  descripcion: "",
  documentacion: [
    {
      id: "requerimiento_funcional",
      label: "Requerimiento funcional",
      completed: true,
      optional: false,
      justificacion: "",
    },
  ],
  suspensiones: [],
  leccionesAprendidas: [],
  historialEstado: [],
  etiquetas: [],
  createdAt: "2026-05-24T00:00:00",
  updatedAt: "2026-05-24T00:00:00",
};

const baseCase: GtiTestCase = {
  id: 20,
  certificationId: 10,
  identificador: "CP-CLOSE-001",
  tipoPrueba: "Funcional",
  origenTransaccion: "",
  preRequisitos: "",
  nombre: "Caso cierre",
  descripcion: "",
  resultadoEsperado: "",
  tipoLectura: "",
  restriccionResultado: "",
  clasificacion: "obligatorio",
  estado: "completo",
  evidencias: [],
  ipOrigen: "",
  ipDestino: "",
  puerto: "",
  etiquetas: [],
  createdAt: "2026-05-24T00:00:00",
  updatedAt: "2026-05-24T00:00:00",
};

const baseDefect: GtiDefect = {
  id: 30,
  certificationId: 10,
  testCaseId: 20,
  identificador: "BUG-CLOSE-001",
  fechaIdentificacion: "2026-05-24",
  descripcion: "Defecto cierre",
  pasosReproducir: "",
  estado: "cerrado",
  clasificacion: "medio",
  evidencias: [],
  versionProducto: "",
  responsableSolucion: "",
  etiquetas: [],
  createdAt: "2026-05-24T00:00:00",
  updatedAt: "2026-05-24T00:00:00",
};

describe("evaluateCertificationClosure", () => {
  it("marks certifications without test cases as not ready", () => {
    const result = evaluateCertificationClosure(baseCert, [], []);

    expect(result.ready).toBe(false);
    expect(result.recommendedOutcome).toBe("pendiente");
    expect(result.blockers.some((b) => b.includes("caso de prueba"))).toBe(true);
  });

  it("blocks incomplete required documentation", () => {
    const result = evaluateCertificationClosure(
      { ...baseCert, documentacion: [{ ...baseCert.documentacion[0], completed: false }] },
      [baseCase],
      [],
    );

    expect(result.ready).toBe(false);
    expect(result.blockers.some((b) => b.includes("documentacion obligatoria"))).toBe(true);
  });

  it("blocks failed required cases", () => {
    const result = evaluateCertificationClosure(baseCert, [{ ...baseCase, estado: "fallido" }], []);

    expect(result.ready).toBe(false);
    expect(result.blockers.some((b) => b.includes("obligatorio"))).toBe(true);
  });

  it("blocks open defects", () => {
    const result = evaluateCertificationClosure(baseCert, [baseCase], [{ ...baseDefect, estado: "nuevo" }]);

    expect(result.ready).toBe(false);
    expect(result.blockers.some((b) => b.includes("defecto abierto"))).toBe(true);
  });

  it("blocks pending defects tied to required cases", () => {
    const result = evaluateCertificationClosure(baseCert, [baseCase], [{ ...baseDefect, estado: "pendiente" }]);

    expect(result.ready).toBe(false);
    expect(result.blockers.some((b) => b.includes("Pendiente") && b.includes("obligatorio"))).toBe(true);
  });

  it("allows pending defects tied to desirable cases with warning", () => {
    const desirableCase: GtiTestCase = { ...baseCase, clasificacion: "deseable" };
    const result = evaluateCertificationClosure(baseCert, [desirableCase], [{ ...baseDefect, estado: "pendiente" }]);

    expect(result.ready).toBe(true);
    expect(result.recommendedOutcome).toBe("certificada");
    expect(result.warnings.some((w) => w.includes("deseable"))).toBe(true);
  });

  it("is ready when cases are complete and defects are closed", () => {
    const result = evaluateCertificationClosure(baseCert, [baseCase], [baseDefect]);

    expect(result.ready).toBe(true);
    expect(result.blockers).toEqual([]);
    expect(result.recommendedOutcome).toBe("certificada");
  });

  it("is ready from QA environment validation when required work is complete", () => {
    const result = evaluateCertificationClosure(
      { ...baseCert, estado: "validando_ambiente_qa" },
      [baseCase],
      [],
    );

    expect(result.ready).toBe(true);
    expect(result.blockers).toEqual([]);
  });
});
