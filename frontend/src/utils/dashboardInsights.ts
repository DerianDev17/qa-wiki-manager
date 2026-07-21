import type { GtiCertification, GtiCertificationStatus } from "@/types";
import type { CertificationReportRow } from "@/utils/certificationAnalytics";

export interface TesterWorkload {
  tester: string;
  activeCertifications: number;
  atRiskCertifications: number;
  completedCases: number;
  totalCases: number;
  progressPercent: number;
  openDefects: number;
}

export interface DashboardInsights {
  activeRows: CertificationReportRow[];
  attentionRows: CertificationReportRow[];
  testerWorkload: TesterWorkload[];
  recentCertifications: GtiCertification[];
  averageDocumentationPercent: number;
  dueSoonCertifications: number;
}

const CLOSED_STATUSES = new Set<GtiCertificationStatus>(["certificada", "no_certificada", "cerrada"]);
const PRIORITY_WEIGHT = { high: 3, medium: 2, low: 1 } as const;

export function buildDashboardInsights(
  rows: CertificationReportRow[],
  certifications: GtiCertification[],
): DashboardInsights {
  const activeRows = rows.filter((row) => !CLOSED_STATUSES.has(row.status));
  const attentionRows = activeRows
    .filter((row) => row.riskReasons.length > 0)
    .sort((a, b) => {
      if (a.riskReasons.length !== b.riskReasons.length) return b.riskReasons.length - a.riskReasons.length;
      if (a.highDefects !== b.highDefects) return b.highDefects - a.highDefects;
      return PRIORITY_WEIGHT[b.priority] - PRIORITY_WEIGHT[a.priority];
    });

  const workloadByTester = new Map<string, TesterWorkload>();
  for (const row of activeRows) {
    if (row.tester === "Sin asignar") continue;
    const workload = workloadByTester.get(row.tester) ?? {
      tester: row.tester,
      activeCertifications: 0,
      atRiskCertifications: 0,
      completedCases: 0,
      totalCases: 0,
      progressPercent: 0,
      openDefects: 0,
    };
    workload.activeCertifications += 1;
    workload.atRiskCertifications += row.riskReasons.length > 0 ? 1 : 0;
    workload.completedCases += row.completedCases;
    workload.totalCases += row.totalCases;
    workload.openDefects += row.openDefects;
    workloadByTester.set(row.tester, workload);
  }

  const testerWorkload = Array.from(workloadByTester.values())
    .map((workload) => ({
      ...workload,
      progressPercent: workload.totalCases > 0
        ? Math.round((workload.completedCases / workload.totalCases) * 100)
        : 0,
    }))
    .sort((a, b) => b.atRiskCertifications - a.atRiskCertifications || b.activeCertifications - a.activeCertifications || a.tester.localeCompare(b.tester));

  const documentationTotal = activeRows.reduce((sum, row) => sum + row.documentationPercent, 0);

  return {
    activeRows,
    attentionRows,
    testerWorkload,
    recentCertifications: [...certifications]
      .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
      .slice(0, 5),
    averageDocumentationPercent: activeRows.length > 0 ? Math.round(documentationTotal / activeRows.length) : 0,
    dueSoonCertifications: activeRows.filter((row) => row.scheduleStatus === "due_soon").length,
  };
}
