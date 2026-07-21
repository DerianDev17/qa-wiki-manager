import { STATUS_FLOW, STATUS_COLORS, STATUS_LABELS, CERT_TYPES } from "../constants";
import { formatDate } from "../helpers";
import type { GtiCertification } from "@/types";
import { getCertificationTesterNames } from "@/utils/testerAssignments";

interface SummaryTabProps {
  cert: GtiCertification;
}

export function SummaryTab({ cert }: SummaryTabProps) {
  const testerNames = getCertificationTesterNames(cert);
  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-sm font-semibold text-gray-900 dark:text-white mb-2">Información general</h3>
        <div className="grid grid-cols-2 gap-4 text-sm">
          <div><span className="text-gray-500">Código:</span> <span className="text-gray-900 dark:text-white font-mono">{cert.codigoRequerimiento}</span></div>
          <div><span className="text-gray-500">Tipo:</span> <span className="text-gray-900 dark:text-white">{CERT_TYPES.find((t) => t.value === cert.tipo)?.label}</span></div>
          <div><span className="text-gray-500">Admin QA:</span> <span className="text-gray-900 dark:text-white">{cert.administradorQA}</span></div>
          <div><span className="text-gray-500">Testers QA:</span> <span className="text-gray-900 dark:text-white">{testerNames.join(", ") || "Sin asignar"}</span></div>
          <div><span className="text-gray-500">Solicitante:</span> <span className="text-gray-900 dark:text-white">{cert.solicitante}</span></div>
          <div><span className="text-gray-500">Resp. funcional:</span> <span className="text-gray-900 dark:text-white">{cert.responsableFuncional}</span></div>
          <div><span className="text-gray-500">Fecha solicitud:</span> <span className="text-gray-900 dark:text-white">{formatDate(cert.fechaSolicitud)}</span></div>
          <div><span className="text-gray-500">Plan inicio - fin:</span> <span className="text-gray-900 dark:text-white">{formatDate(cert.fechaPlanInicio)} - {formatDate(cert.fechaPlanFin)}</span></div>
        </div>
      </div>
      {cert.descripcion && (
        <div>
          <h3 className="text-sm font-semibold text-gray-900 dark:text-white mb-2">Descripción</h3>
          <p className="text-sm text-gray-600 dark:text-gray-400 whitespace-pre-wrap">{cert.descripcion}</p>
        </div>
      )}
      <div>
        <h3 className="text-sm font-semibold text-gray-900 dark:text-white mb-3">Historial de estados</h3>
        <div className="flex flex-wrap gap-1.5">
          {STATUS_FLOW.slice(0, STATUS_FLOW.indexOf(cert.estado) + 1).map((s) => (
            <span key={s} className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${STATUS_COLORS[s]}`}>
              {STATUS_LABELS[s]}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
