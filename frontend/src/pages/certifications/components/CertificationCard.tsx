import { useMemo, memo } from "react";
import { ChevronRight } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { StatusBadge } from "./StatusBadge";
import { formatDate } from "../helpers";
import { useGtiStore } from "@/store/gtiStore";
import type { GtiCertification } from "@/types";
import { getCertificationTesterNames } from "@/utils/testerAssignments";

interface CertificationCardProps {
  cert: GtiCertification;
}

export const CertificationCard = memo(function CertificationCard({ cert }: CertificationCardProps) {
  const navigate = useNavigate();
  const testCases = useGtiStore((s) => s.testCases);
  const testerNames = getCertificationTesterNames(cert);

  const cardStats = useMemo(() => {
    const cases = testCases.filter((tc) => tc.certificationId === cert.id);
    const totalCases = cases.length;
    const completedCases = cases.filter((tc) => tc.estado === "completo" || tc.estado === "no_aplica").length;
    const pct = totalCases > 0 ? Math.round((completedCases / totalCases) * 100) : 0;
    return { totalCases, completedCases, pct };
  }, [testCases, cert.id]);

  return (
    <div
      onClick={() => navigate(`/certifications/${cert.id}`)}
      className="bg-white dark:bg-gray-900 rounded-lg border border-gray-200 dark:border-gray-800 p-4 hover:border-blue-300 dark:hover:border-blue-700 cursor-pointer transition-colors"
    >
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-mono text-gray-500 dark:text-gray-400 bg-gray-100 dark:bg-gray-800 px-2 py-0.5 rounded">
              {cert.codigoRequerimiento}
            </span>
            <StatusBadge status={cert.estado} />
            <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${
              cert.prioridad === "high" ? "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300" :
              cert.prioridad === "medium" ? "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-300" :
              "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300"
            }`}>
              {cert.prioridad}
            </span>
          </div>
          <p className="text-sm font-medium text-gray-900 dark:text-white truncate">{cert.nombre}</p>
          <div className="flex items-center gap-3 mt-1 text-xs text-gray-500 dark:text-gray-400">
            <span>Testers: {testerNames.join(", ") || "Sin asignar"}</span>
            <span>Plan: {formatDate(cert.fechaPlanInicio)} - {formatDate(cert.fechaPlanFin)}</span>
          </div>
        </div>
        <div className="flex items-center gap-4">
          {cardStats.totalCases > 0 && (
            <div className="text-right">
              <div className="flex items-center gap-1 text-sm font-medium text-gray-700 dark:text-gray-300">
                <div className="w-20 h-1.5 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
                  <div className="h-full bg-blue-500 rounded-full transition-all" style={{ width: `${cardStats.pct}%` }} />
                </div>
                <span className="text-xs">{cardStats.totalCases} casos</span>
              </div>
            </div>
          )}
          <ChevronRight className="w-5 h-5 text-gray-400 shrink-0" />
        </div>
      </div>
    </div>
  );
});
