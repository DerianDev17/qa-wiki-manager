import type { GtiCertification, GtiDefect, GtiTestCase } from "@/types";

export type GtiClosureOutcome = "certificada" | "no_certificada" | "cerrada";
export type GtiClosureRecommendation = "certificada" | "no_certificada" | "pendiente";

export interface GtiClosureReadiness {
  ready: boolean;
  blockers: string[];
  warnings: string[];
  recommendedOutcome: GtiClosureRecommendation;
  progress: number;
}

const CLOSABLE_CERT_STATUSES = new Set([
  "validando_ambiente_qa",
  "pendiente_cierre",
  "informe_elaboracion",
  "informe_revision",
  "certificada",
  "no_certificada",
  "cerrada",
]);

const COMPLETED_CASE_STATUSES = new Set(["completo", "no_aplica", "cerrado_con_observacion"]);
const IN_PROGRESS_CASE_STATUSES = new Set(["nuevo", "en_proceso", "fallido", "re_testing"]);
const OPEN_DEFECT_STATUSES = new Set(["nuevo", "en_revision", "resuelto"]);

export function isClosurePhase(status: GtiCertification["estado"]): boolean {
  return CLOSABLE_CERT_STATUSES.has(status);
}

function completionPercent(completed: number, total: number, emptyValue: number): number {
  if (total === 0) return emptyValue;
  return Math.round((completed / total) * 100);
}

export function evaluateCertificationClosure(
  cert: GtiCertification,
  testCases: GtiTestCase[],
  defects: GtiDefect[],
): GtiClosureReadiness {
  const blockers: string[] = [];
  const warnings: string[] = [];
  const requiredDocs = (cert.documentacion || []).filter((doc) => !doc.optional);
  const incompleteDocs = requiredDocs.filter((doc) => !doc.completed);
  const casesById = new Map(testCases.map((testCase) => [testCase.id, testCase]));

  if (cert.estado === "suspendida") {
    blockers.push("La certificacion esta suspendida y debe reanudarse antes del cierre.");
  }

  if (!CLOSABLE_CERT_STATUSES.has(cert.estado)) {
    blockers.push("La certificacion no esta en una fase compatible con cierre.");
  }

  if (incompleteDocs.length > 0) {
    blockers.push(`Hay ${incompleteDocs.length} documento(s) de documentacion obligatoria pendiente.`);
  }

  if (testCases.length === 0) {
    blockers.push("Debe existir al menos un caso de prueba antes del cierre.");
  }

  const requiredCasesPending = testCases.filter(
    (testCase) => testCase.clasificacion === "obligatorio" && !COMPLETED_CASE_STATUSES.has(testCase.estado),
  );
  if (requiredCasesPending.length > 0) {
    blockers.push(`Hay ${requiredCasesPending.length} caso(s) obligatorio(s) sin completar.`);
  }

  const inProgressCases = testCases.filter((testCase) => IN_PROGRESS_CASE_STATUSES.has(testCase.estado));
  if (inProgressCases.length > 0) {
    blockers.push(`Hay ${inProgressCases.length} caso(s) en estado no final.`);
  }

  const openDefects = defects.filter((defect) => OPEN_DEFECT_STATUSES.has(defect.estado));
  if (openDefects.length > 0) {
    blockers.push(`Hay ${openDefects.length} defecto abierto(s) sin cerrar.`);
  }

  const pendingDefects = defects.filter((defect) => defect.estado === "pendiente");
  const pendingDesirable = pendingDefects.filter((defect) => {
    const relatedCase = defect.testCaseId ? casesById.get(defect.testCaseId) : undefined;
    return relatedCase?.clasificacion === "deseable";
  });
  const pendingRequired = pendingDefects.filter((defect) => !pendingDesirable.includes(defect));

  if (pendingRequired.length > 0) {
    blockers.push(
      `Hay ${pendingRequired.length} defecto(s) Pendiente asociado(s) a casos obligatorios o sin caso deseable.`,
    );
  }

  if (pendingDesirable.length > 0) {
    warnings.push(`Hay ${pendingDesirable.length} defecto(s) Pendiente asociado(s) a casos deseables.`);
  }

  const docsProgress = completionPercent(requiredDocs.length - incompleteDocs.length, requiredDocs.length, 100);
  const casesProgress = completionPercent(
    testCases.filter((testCase) => COMPLETED_CASE_STATUSES.has(testCase.estado)).length,
    testCases.length,
    0,
  );
  const defectsProgress = completionPercent(
    defects.filter((defect) => defect.estado === "cerrado" || pendingDesirable.includes(defect)).length,
    defects.length,
    100,
  );
  const progress = Math.round((docsProgress + casesProgress + defectsProgress) / 3);
  const ready = blockers.length === 0;

  return {
    ready,
    blockers,
    warnings,
    recommendedOutcome: ready ? "certificada" : "pendiente",
    progress,
  };
}
