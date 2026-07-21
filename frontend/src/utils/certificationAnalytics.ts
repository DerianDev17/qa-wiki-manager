import type {
  GtiCertification,
  GtiCertificationStatus,
  GtiDefect,
  GtiTestCase,
  TimeEntry,
} from "@/types";
import { secondsForEntry } from "@/utils/timeAnalytics";

export type CertificationScheduleStatus = "closed" | "overdue" | "due_soon" | "on_track" | "no_date";

export interface CertificationReportRow {
  id: number;
  code: string;
  name: string;
  status: GtiCertificationStatus;
  tester: string;
  priority: GtiCertification["prioridad"];
  plannedEnd: string;
  totalCases: number;
  completedCases: number;
  failedCases: number;
  pendingCases: number;
  progressPercent: number;
  openDefects: number;
  highDefects: number;
  documentationPercent: number;
  totalSeconds: number;
  scheduleStatus: CertificationScheduleStatus;
  riskReasons: string[];
}

export interface CertificationPortfolioSummary {
  totalCertifications: number;
  activeCertifications: number;
  completedCertifications: number;
  atRiskCertifications: number;
  unassignedCertifications: number;
  totalCases: number;
  completedCases: number;
  executionPercent: number;
  openDefects: number;
  highDefects: number;
  totalSeconds: number;
}

export interface CertificationPortfolio {
  rows: CertificationReportRow[];
  summary: CertificationPortfolioSummary;
  statusDistribution: { status: GtiCertificationStatus; count: number }[];
}

const CLOSED_STATUSES = new Set<GtiCertificationStatus>(["certificada", "no_certificada", "cerrada"]);
const COMPLETED_CASE_STATUSES = new Set<GtiTestCase["estado"]>(["completo", "no_aplica", "cerrado_con_observacion"]);
const BLOCKING_STATUS_REASONS: Partial<Record<GtiCertificationStatus, string>> = {
  ambiente_no_disponible: "Ambiente no disponible",
  documentacion_incompleta: "Documentación incompleta",
  suspendida: "Certificación suspendida",
  con_defectos: "Certificación con defectos",
};
const DAY_MS = 24 * 60 * 60 * 1000;

function dateAtStartOfDay(value: string | Date): Date | null {
  const date = value instanceof Date ? new Date(value) : new Date(`${value.slice(0, 10)}T00:00:00`);
  if (Number.isNaN(date.getTime())) return null;
  date.setHours(0, 0, 0, 0);
  return date;
}

function getScheduleStatus(certification: GtiCertification, today: Date): CertificationScheduleStatus {
  if (CLOSED_STATUSES.has(certification.estado)) return "closed";
  if (!certification.fechaPlanFin) return "no_date";

  const plannedEnd = dateAtStartOfDay(certification.fechaPlanFin);
  const currentDay = dateAtStartOfDay(today);
  if (!plannedEnd || !currentDay) return "no_date";

  const daysRemaining = Math.round((plannedEnd.getTime() - currentDay.getTime()) / DAY_MS);
  if (daysRemaining < 0) return "overdue";
  if (daysRemaining <= 3) return "due_soon";
  return "on_track";
}

function documentationPercent(certification: GtiCertification): number {
  const requiredItems = certification.documentacion.filter((item) => !item.optional);
  if (requiredItems.length === 0) return 0;
  const completed = requiredItems.filter((item) => item.completed).length;
  return Math.round((completed / requiredItems.length) * 100);
}

function escapeCsvCell(value: string | number): string {
  const cell = String(value);
  return /[",\n\r]/.test(cell) ? `"${cell.replace(/"/g, '""')}"` : cell;
}

export function buildCertificationPortfolio(
  certifications: GtiCertification[],
  testCases: GtiTestCase[],
  defects: GtiDefect[],
  timeEntries: TimeEntry[] = [],
  today = new Date(),
  effortSecondsByCertification: ReadonlyMap<number, number> = new Map(),
): CertificationPortfolio {
  const casesByCertification = new Map<number, GtiTestCase[]>();
  const defectsByCertification = new Map<number, GtiDefect[]>();
  const secondsByCertification = new Map<number, number>(effortSecondsByCertification);

  for (const testCase of testCases) {
    const cases = casesByCertification.get(testCase.certificationId) ?? [];
    cases.push(testCase);
    casesByCertification.set(testCase.certificationId, cases);
  }

  for (const defect of defects) {
    const certificationDefects = defectsByCertification.get(defect.certificationId) ?? [];
    certificationDefects.push(defect);
    defectsByCertification.set(defect.certificationId, certificationDefects);
  }

  for (const entry of timeEntries) {
    if (!entry.gti_certification_id) continue;
    secondsByCertification.set(
      entry.gti_certification_id,
      (secondsByCertification.get(entry.gti_certification_id) ?? 0) + secondsForEntry(entry, today),
    );
  }

  const rows = certifications.map((certification): CertificationReportRow => {
    const certificationCases = casesByCertification.get(certification.id) ?? [];
    const certificationDefects = defectsByCertification.get(certification.id) ?? [];
    const completedCases = certificationCases.filter((testCase) => COMPLETED_CASE_STATUSES.has(testCase.estado)).length;
    const failedCases = certificationCases.filter((testCase) => testCase.estado === "fallido").length;
    const pendingCases = certificationCases.filter((testCase) => testCase.estado === "nuevo" || testCase.estado === "pendiente").length;
    const openDefects = certificationDefects.filter((defect) => defect.estado !== "cerrado" && defect.estado !== "resuelto");
    const highDefects = openDefects.filter((defect) => defect.clasificacion === "alto").length;
    const scheduleStatus = getScheduleStatus(certification, today);
    const riskReasons: string[] = [];

    if (!CLOSED_STATUSES.has(certification.estado)) {
      if (scheduleStatus === "overdue") riskReasons.push("Plazo vencido");
      const statusReason = BLOCKING_STATUS_REASONS[certification.estado];
      if (statusReason) riskReasons.push(statusReason);
      if (highDefects > 0) riskReasons.push("Defecto alto abierto");
      if (certification.estado === "pendiente_asignacion_qa" && !certification.testerQA) {
        riskReasons.push("Sin tester asignado");
      }
    }

    return {
      id: certification.id,
      code: certification.codigoRequerimiento,
      name: certification.nombre,
      status: certification.estado,
      tester: certification.testerQA || "Sin asignar",
      priority: certification.prioridad,
      plannedEnd: certification.fechaPlanFin,
      totalCases: certificationCases.length,
      completedCases,
      failedCases,
      pendingCases,
      progressPercent: certificationCases.length > 0 ? Math.round((completedCases / certificationCases.length) * 100) : 0,
      openDefects: openDefects.length,
      highDefects,
      documentationPercent: documentationPercent(certification),
      totalSeconds: secondsByCertification.get(certification.id) ?? 0,
      scheduleStatus,
      riskReasons,
    };
  });

  const totalCases = rows.reduce((sum, row) => sum + row.totalCases, 0);
  const completedCases = rows.reduce((sum, row) => sum + row.completedCases, 0);
  const statusCounts = new Map<GtiCertificationStatus, number>();
  for (const row of rows) statusCounts.set(row.status, (statusCounts.get(row.status) ?? 0) + 1);

  return {
    rows,
    summary: {
      totalCertifications: rows.length,
      activeCertifications: rows.filter((row) => !CLOSED_STATUSES.has(row.status)).length,
      completedCertifications: rows.filter((row) => CLOSED_STATUSES.has(row.status)).length,
      atRiskCertifications: rows.filter((row) => row.riskReasons.length > 0).length,
      unassignedCertifications: rows.filter((row) => !CLOSED_STATUSES.has(row.status) && row.tester === "Sin asignar").length,
      totalCases,
      completedCases,
      executionPercent: totalCases > 0 ? Math.round((completedCases / totalCases) * 100) : 0,
      openDefects: rows.reduce((sum, row) => sum + row.openDefects, 0),
      highDefects: rows.reduce((sum, row) => sum + row.highDefects, 0),
      totalSeconds: rows.reduce((sum, row) => sum + row.totalSeconds, 0),
    },
    statusDistribution: Array.from(statusCounts.entries())
      .map(([status, count]) => ({ status, count }))
      .sort((a, b) => b.count - a.count),
  };
}

export function certificationRowsToCsv(
  rows: CertificationReportRow[],
  statusLabel: (status: GtiCertificationStatus) => string,
): string {
  const headers = [
    "Código",
    "Certificación",
    "Estado",
    "Tester QA",
    "Prioridad",
    "Fin planificado",
    "Avance casos",
    "Casos completados",
    "Casos totales",
    "Casos fallidos",
    "Defectos abiertos",
    "Defectos altos",
    "Documentación",
    "Horas registradas",
    "Riesgos",
  ];
  const lines = rows.map((row) => [
    row.code,
    row.name,
    statusLabel(row.status),
    row.tester,
    row.priority,
    row.plannedEnd,
    `${row.progressPercent}%`,
    row.completedCases,
    row.totalCases,
    row.failedCases,
    row.openDefects,
    row.highDefects,
    `${row.documentationPercent}%`,
    (row.totalSeconds / 3600).toFixed(2),
    row.riskReasons.join(" · "),
  ]);

  return `\uFEFF${[headers, ...lines].map((line) => line.map(escapeCsvCell).join(",")).join("\r\n")}`;
}
