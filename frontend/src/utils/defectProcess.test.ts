import { describe, expect, it } from "vitest";
import type { GtiDefect, GtiTestCase } from "@/types";
import { getDefectProcessActions, canMarkDefectPending } from "./defectProcess";

const baseDefect: GtiDefect = {
  id: 1,
  certificationId: 10,
  testCaseId: 20,
  identificador: "BUG-VCAS-001",
  fechaIdentificacion: "2026-05-24",
  descripcion: "Falla en autorizacion",
  pasosReproducir: "",
  estado: "nuevo",
  clasificacion: "medio",
  evidencias: [],
  versionProducto: "",
  responsableSolucion: "",
  etiquetas: [],
  createdAt: "2026-05-24T00:00:00",
  updatedAt: "2026-05-24T00:00:00",
};

const baseCase: GtiTestCase = {
  id: 20,
  certificationId: 10,
  identificador: "CPVCAS-1",
  tipoPrueba: "Funcional",
  origenTransaccion: "",
  preRequisitos: "",
  nombre: "Caso",
  descripcion: "",
  resultadoEsperado: "",
  tipoLectura: "",
  restriccionResultado: "",
  clasificacion: "obligatorio",
  estado: "fallido",
  evidencias: [],
  ipOrigen: "",
  ipDestino: "",
  puerto: "",
  etiquetas: [],
  createdAt: "2026-05-24T00:00:00",
  updatedAt: "2026-05-24T00:00:00",
};

describe("defect process", () => {
  it("shows only send-to-review for a new defect", () => {
    expect(getDefectProcessActions(baseDefect, baseCase).map((a) => a.targetStatus)).toEqual(["en_revision"]);
  });

  it("allows pending only for desirable test cases", () => {
    const defectInReview: GtiDefect = { ...baseDefect, estado: "en_revision" };

    expect(canMarkDefectPending(defectInReview, baseCase)).toBe(false);
    expect(canMarkDefectPending(defectInReview, { ...baseCase, clasificacion: "deseable" })).toBe(true);
  });

  it("shows resolved and pending actions when a desirable defect is in review", () => {
    const actions = getDefectProcessActions(
      { ...baseDefect, estado: "en_revision" },
      { ...baseCase, clasificacion: "deseable" },
    );

    expect(actions.map((a) => a.targetStatus)).toEqual(["resuelto", "pendiente"]);
  });

  it("requires regression result after a defect is resolved", () => {
    const actions = getDefectProcessActions({ ...baseDefect, estado: "resuelto" }, baseCase);

    expect(actions.map((a) => a.targetStatus)).toEqual(["cerrado", "en_revision"]);
  });

  it("allows a pending defect to return to review", () => {
    const actions = getDefectProcessActions({ ...baseDefect, estado: "pendiente" }, baseCase);

    expect(actions.map((a) => a.targetStatus)).toEqual(["en_revision"]);
  });

  it("does not expose actions for a closed defect", () => {
    expect(getDefectProcessActions({ ...baseDefect, estado: "cerrado" }, baseCase)).toEqual([]);
  });
});
