import type { GtiTestCaseStatus } from "@/types";

export const TEST_TYPES = [
  "Funcional", "Regresión", "Integración", "Humo", "Sanidad",
  "Carga", "Estrés", "Seguridad", "Usabilidad", "Aceptación",
];

export const CASE_STATUSES: { value: GtiTestCaseStatus; label: string }[] = [
  { value: "nuevo", label: "Nuevo" },
  { value: "en_proceso", label: "En proceso" },
  { value: "pendiente", label: "Pendiente" },
  { value: "fallido", label: "Fallido" },
  { value: "completo", label: "Completo" },
  { value: "no_aplica", label: "No aplica" },
  { value: "re_testing", label: "Re-testing" },
  { value: "cerrado_con_observacion", label: "Cerrado con observación" },
];

let caseCounter = 1;

const COUNTER_KEY = "gti-case-counter";

function loadCounter(): number {
  try {
    const raw = localStorage.getItem(COUNTER_KEY);
    return raw ? JSON.parse(raw) : 1;
  } catch {
    return 1;
  }
}

function saveCounter(value: number) {
  try {
    localStorage.setItem(COUNTER_KEY, JSON.stringify(value));
  } catch {
    // localStorage not available
  }
}

export function nextCaseId(): string {
  if (caseCounter === 1) {
    caseCounter = loadCounter();
  }
  const num = String(caseCounter++).padStart(6, "0");
  saveCounter(caseCounter);
  return `CP${num}-${Math.floor(Math.random() * 90) + 10}`;
}
