import type { GtiTestCase, GtiTestCaseStatus } from "@/types";

const FINISHED_STATUSES = new Set<GtiTestCaseStatus>([
  "completo",
  "no_aplica",
  "cerrado_con_observacion",
]);

export interface TestCaseSequence {
  cases: GtiTestCase[];
  position: number;
  total: number;
  finished: number;
  progressPercent: number;
  previousCase?: GtiTestCase;
  nextCase?: GtiTestCase;
  nextExecutableCase?: GtiTestCase;
}

export function isFinishedTestCase(status: GtiTestCaseStatus): boolean {
  return FINISHED_STATUSES.has(status);
}

export function getTestCaseSequence(
  testCases: GtiTestCase[],
  certificationId: number,
  currentCaseId: number,
): TestCaseSequence {
  // The store is loaded in backend/import order, which is also the workbook execution order.
  const cases = testCases.filter((testCase) => testCase.certificationId === certificationId);
  const currentIndex = cases.findIndex((testCase) => testCase.id === currentCaseId);
  const finished = cases.filter((testCase) => isFinishedTestCase(testCase.estado)).length;

  return {
    cases,
    position: currentIndex >= 0 ? currentIndex + 1 : 0,
    total: cases.length,
    finished,
    progressPercent: cases.length > 0 ? Math.round((finished / cases.length) * 100) : 0,
    previousCase: currentIndex > 0 ? cases[currentIndex - 1] : undefined,
    nextCase: currentIndex >= 0 ? cases[currentIndex + 1] : undefined,
    nextExecutableCase: currentIndex >= 0
      ? cases.slice(currentIndex + 1).find((testCase) => !isFinishedTestCase(testCase.estado))
      : undefined,
  };
}
