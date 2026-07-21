import { describe, expect, it } from "vitest";
import type { GtiTestCase, GtiTestCaseStatus } from "@/types";
import { getTestCaseSequence } from "./testCaseSequence";

function makeCase(id: number, certificationId: number, estado: GtiTestCaseStatus): GtiTestCase {
  return {
    id,
    certificationId,
    identificador: `CP-${id}`,
    tipoPrueba: "Funcional",
    origenTransaccion: "",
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
    createdAt: "2026-07-20T00:00:00",
    updatedAt: "2026-07-20T00:00:00",
  };
}

describe("test case execution sequence", () => {
  it("preserves certification order and exposes adjacent cases", () => {
    const cases = [
      makeCase(9, 2, "nuevo"),
      makeCase(4, 1, "nuevo"),
      makeCase(7, 1, "en_proceso"),
      makeCase(8, 1, "nuevo"),
    ];

    const sequence = getTestCaseSequence(cases, 1, 7);

    expect(sequence.total).toBe(3);
    expect(sequence.position).toBe(2);
    expect(sequence.previousCase?.id).toBe(4);
    expect(sequence.nextCase?.id).toBe(8);
  });

  it("skips finalized cases when advancing the execution", () => {
    const cases = [
      makeCase(1, 1, "nuevo"),
      makeCase(2, 1, "completo"),
      makeCase(3, 1, "no_aplica"),
      makeCase(4, 1, "cerrado_con_observacion"),
      makeCase(5, 1, "re_testing"),
    ];

    const sequence = getTestCaseSequence(cases, 1, 1);

    expect(sequence.nextExecutableCase?.id).toBe(5);
    expect(sequence.finished).toBe(3);
    expect(sequence.progressPercent).toBe(60);
  });

  it("reports completion when no executable case remains ahead", () => {
    const cases = [
      makeCase(1, 1, "completo"),
      makeCase(2, 1, "nuevo"),
      makeCase(3, 1, "completo"),
    ];

    const sequence = getTestCaseSequence(cases, 1, 2);

    expect(sequence.nextCase?.id).toBe(3);
    expect(sequence.nextExecutableCase).toBeUndefined();
  });
});
