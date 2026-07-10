import { useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { FileText, ChevronRight, Plus, Shield } from "lucide-react";
import { useGtiStore } from "@/store/gtiStore";
import { StatusBadge } from "@/pages/certifications/components/StatusBadge";
import { formatDate } from "@/pages/certifications/helpers";

interface GtiSpaceCertificationsProps {
  spaceId: number;
  spaceName?: string;
}

export function GtiSpaceCertifications({ spaceId, spaceName }: GtiSpaceCertificationsProps) {
  const navigate = useNavigate();
  const certs = useGtiStore((s) => s.getCertsBySpace(spaceId));
  const allTestCases = useGtiStore((s) => s.testCases);
  const defects = useGtiStore((s) => s.defects);

  const certsConDatos = useMemo(() => certs.map((cert) => {
    const cases = allTestCases.filter((tc) => tc.certificationId === cert.id);
    const completados = cases.filter((tc) => tc.estado === "completo" || tc.estado === "no_aplica").length;
    const certDefects = defects.filter((d) => d.certificationId === cert.id);
    return { cert, totalCases: cases.length, completados, defectCount: certDefects.length };
  }), [certs, allTestCases, defects]);

  return (
    <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 overflow-hidden">
      <div className="flex items-center justify-between p-4 border-b border-gray-100/60 dark:border-gray-800">
        <div>
          <h2 className="font-semibold text-gray-900 dark:text-white">
            Certificaciones GTI ({certs.length})
          </h2>
          <p className="text-xs text-gray-500 mt-0.5">Certificaciones GTI-CPP-PRO asignadas a este espacio</p>
        </div>
        <button
          onClick={() => navigate(`/certifications/new${spaceId ? `?space_id=${spaceId}` : ""}`)}
          className="flex items-center gap-1 px-3 py-1.5 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
        >
          <Plus className="w-4 h-4" />
          Nueva
        </button>
      </div>

      {certs.length > 0 ? (
        <div className="divide-y divide-gray-100 dark:divide-gray-800">
          {certsConDatos.map(({ cert, totalCases, completados, defectCount }) => (
            <div
              key={cert.id}
              onClick={() => navigate(`/certifications/${cert.id}`)}
              className="flex items-center gap-4 p-4 hover:bg-gray-50 dark:hover:bg-gray-800/50 cursor-pointer transition-colors"
            >
              <div className="w-9 h-9 rounded-lg bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center shrink-0">
                <Shield className="w-4 h-4 text-blue-600 dark:text-blue-400" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-0.5">
                  <span className="font-medium text-sm text-gray-900 dark:text-white truncate">
                    {cert.nombre}
                  </span>
                  <StatusBadge status={cert.estado} />
                </div>
                <div className="flex items-center gap-3 text-xs text-gray-500 dark:text-gray-400">
                  <span className="font-mono">{cert.codigoRequerimiento}</span>
                  <span>Tester: {cert.testerQA || "Sin asignar"}</span>
                  <span>{formatDate(cert.fechaPlanInicio)} - {formatDate(cert.fechaPlanFin)}</span>
                </div>
                {totalCases > 0 && (
                  <div className="flex items-center gap-3 mt-1.5">
                    <div className="flex items-center gap-1.5">
                      <div className="w-16 h-1.5 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-green-500 rounded-full transition-all"
                          style={{ width: `${totalCases > 0 ? Math.round((completados / totalCases) * 100) : 0}%` }}
                        />
                      </div>
                      <span className="text-xs text-gray-500">
                        {completados}/{totalCases} casos
                      </span>
                    </div>
                    {defectCount > 0 && (
                      <span className="text-xs text-orange-500">{defectCount} defectos</span>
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
          <Shield className="w-10 h-10 mx-auto text-gray-300 dark:text-gray-600 mb-2" />
          <p className="text-gray-900 dark:text-white font-medium mb-1">
            Sin certificaciones GTI en este espacio
          </p>
          <p className="text-sm text-gray-500 dark:text-gray-400 mb-4 max-w-sm mx-auto">
            Crea una certificación GTI-CPP-PRO para{spaceName ? ` ${spaceName}` : " este espacio"} y gestionala con casos de prueba, defectos y documentación.
          </p>
          <button
            onClick={() => navigate(`/certifications/new${spaceId ? `?space_id=${spaceId}` : ""}`)}
            className="inline-flex items-center gap-1 px-4 py-2 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            <Plus className="w-4 h-4" />
            Crear certificación
          </button>
        </div>
      )}
    </div>
  );
}
