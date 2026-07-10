import { useNavigate } from "react-router-dom";
import {
  FileText,
  CheckCircle2,
  Clock,
  TrendingUp,
  ChevronRight,
} from "lucide-react";
import type { CertificationSummary } from "@/types";

interface CertificationsSummaryProps {
  certifications: CertificationSummary[];
  totalCertifications: number;
  totalTestCases: number;
  approvalRate: number;
  approvedCases: number;
  pendingCases: number;
  spaceName?: string;
}

export function CertificationsSummary({
  certifications,
  totalCertifications,
  totalTestCases,
  approvalRate,
  approvedCases,
  pendingCases,
  spaceName,
}: CertificationsSummaryProps) {
  const navigate = useNavigate();

  return (
    <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 overflow-hidden">
      <div className="flex items-center justify-between p-4 border-b border-gray-200 dark:border-gray-800">
        <div>
          <h2 className="font-semibold text-gray-900 dark:text-white">
            Certificaciones ({totalCertifications})
          </h2>
          <p className="text-xs text-gray-500 mt-0.5">Planes de prueba, casos de prueba y avance de aprobación</p>
          <div className="flex items-center gap-4 mt-1 text-xs text-gray-500 dark:text-gray-400">
            <span className="flex items-center gap-1">
              <FileText className="w-3.5 h-3.5" />
              {totalTestCases} casos
            </span>
            <span className="flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5 text-green-500" />
              {approvedCases} aprobados
            </span>
            <span className="flex items-center gap-1">
              <Clock className="w-3.5 h-3.5 text-yellow-500" />
              {pendingCases} pendientes
            </span>
            {totalTestCases > 0 && (
              <span className="flex items-center gap-1">
                <TrendingUp className="w-3.5 h-3.5 text-blue-500" />
                {approvalRate}% aprobación
              </span>
            )}
          </div>
        </div>
        <button
          onClick={() => navigate("/certifications/new")}
          className="flex items-center gap-1 px-3 py-1.5 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700"
        >
          <FileText className="w-4 h-4" />
          Nueva
        </button>
      </div>

      {certifications.length > 0 ? (
        <div className="divide-y divide-gray-100 dark:divide-gray-800">
          {certifications.map((cert) => (
            <div
              key={cert.id}
              onClick={() => navigate(`/certifications`)}
              className="flex items-center gap-4 p-4 hover:bg-gray-50 dark:hover:bg-gray-800/50 cursor-pointer transition-colors"
            >
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-medium text-gray-900 dark:text-white truncate">
                    {cert.name}
                  </span>
                  <span className="px-1.5 py-0.5 text-xs bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400 rounded shrink-0">
                    {cert.environment}
                  </span>
                </div>
                <div className="flex items-center gap-3 mt-1 text-xs text-gray-500 dark:text-gray-400">
                  <span>v{cert.version}</span>
                  <span>{cert.total_cases} casos</span>
                  {cert.total_cases > 0 && (
                    <>
                      <span className="text-green-600 dark:text-green-400">
                        {cert.approved_cases} OK
                      </span>
                      <span className="text-yellow-600 dark:text-yellow-400">
                        {cert.pending_cases} pend.
                      </span>
                    </>
                  )}
                </div>
                {cert.total_cases > 0 && (
                  <div className="mt-2 h-1.5 bg-gray-100 dark:bg-gray-800 rounded-full overflow-hidden flex">
                    {cert.approved_cases > 0 && (
                      <div
                        className="h-full bg-green-500 rounded-l-full"
                        style={{ width: `${(cert.approved_cases / cert.total_cases) * 100}%` }}
                      />
                    )}
                    {cert.in_progress_cases > 0 && (
                      <div
                        className="h-full bg-blue-500"
                        style={{ width: `${(cert.in_progress_cases / cert.total_cases) * 100}%` }}
                      />
                    )}
                  </div>
                )}
              </div>
              <ChevronRight className="w-4 h-4 text-gray-400 shrink-0" />
            </div>
          ))}
        </div>
      ) : (
        <div className="p-8 text-center">
          <FileText className="w-10 h-10 mx-auto text-gray-300 dark:text-gray-600 mb-2" />
          <p className="text-gray-900 dark:text-white font-medium mb-1">Este espacio no tiene certificaciones</p>
          <p className="text-sm text-gray-500 dark:text-gray-400 mb-4 max-w-sm mx-auto">
            Las certificaciones contienen los planes de prueba y casos para validar el sistema
            {spaceName ? ` en ${spaceName}` : ""}. Crea tu primera certificación para empezar.
          </p>
          <button
            onClick={() => navigate("/certifications/new")}
            className="inline-flex items-center gap-1 px-4 py-2 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            <FileText className="w-4 h-4" />
            Crear certificación
          </button>
        </div>
      )}
    </div>
  );
}
