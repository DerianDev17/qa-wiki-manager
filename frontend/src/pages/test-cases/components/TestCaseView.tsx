import { Image as ImageIcon } from "lucide-react";
import type { GtiTestCase } from "@/types";
import { sanitizeEvidenceImage } from "@/utils/sanitize";

interface TestCaseViewProps {
  tc: GtiTestCase;
  onEdit: () => void;
}

export function TestCaseView({ tc, onEdit }: TestCaseViewProps) {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-4 text-sm">
        <div><span className="text-gray-500">ID:</span> <span className="text-gray-900 dark:text-white font-mono">{tc.identificador}</span></div>
        <div><span className="text-gray-500">Tipo:</span> <span className="text-gray-900 dark:text-white">{tc.tipoPrueba}</span></div>
        <div><span className="text-gray-500">Clasificación:</span> <span className={`font-medium ${tc.clasificacion === "obligatorio" ? "text-red-500" : "text-gray-400"}`}>{tc.clasificacion}</span></div>
        <div><span className="text-gray-500">Origen:</span> <span className="text-gray-900 dark:text-white">{tc.origenTransaccion || "—"}</span></div>
        <div><span className="text-gray-500">IP origen:</span> <span className="font-mono text-gray-900 dark:text-white">{tc.ipOrigen || "—"}</span></div>
        <div><span className="text-gray-500">IP destino:</span> <span className="font-mono text-gray-900 dark:text-white">{tc.ipDestino || "—"}</span></div>
        <div><span className="text-gray-500">Puerto:</span> <span className="font-mono text-gray-900 dark:text-white">{tc.puerto || "—"}</span></div>
      </div>
      {tc.descripcion && <div><h3 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Descripción</h3><p className="text-sm text-gray-600 dark:text-gray-400">{tc.descripcion}</p></div>}
      {tc.resultadoEsperado && <div><h3 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Resultado esperado</h3><p className="text-sm text-gray-600 dark:text-gray-400">{tc.resultadoEsperado}</p></div>}
      {tc.preRequisitos && <div><h3 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Pre-requisitos</h3><p className="text-sm text-gray-600 dark:text-gray-400">{tc.preRequisitos}</p></div>}
      <div className="border-t border-gray-200 dark:border-gray-800 pt-4">
        <h3 className="text-sm font-semibold text-gray-900 dark:text-white mb-3 flex items-center gap-2"><ImageIcon className="w-4 h-4" /> Ejecución y evidencia</h3>
        <div className="space-y-3">
          <div>
            <h4 className="text-sm font-medium text-blue-600 dark:text-blue-300 mb-1">Request (REQ)</h4>
            <pre className="min-h-20 whitespace-pre-wrap rounded-lg border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-950 p-3 text-xs text-gray-700 dark:text-gray-300">{tc.request || ""}</pre>
          </div>
          <div>
            <h4 className="text-sm font-medium text-blue-600 dark:text-blue-300 mb-1">Response (RESP)</h4>
            <pre className="min-h-20 whitespace-pre-wrap rounded-lg border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-950 p-3 text-xs text-gray-700 dark:text-gray-300">{tc.response || ""}</pre>
          </div>
          <div>
            <h4 className="text-sm font-medium text-blue-600 dark:text-blue-300 mb-1">Observaciones</h4>
            <p className="min-h-16 rounded-lg border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-950 p-3 text-sm text-gray-700 dark:text-gray-300 whitespace-pre-wrap">{tc.observaciones || ""}</p>
          </div>
          {(tc.evidenciaImagenes || []).length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {(tc.evidenciaImagenes || []).map((image, i) => (
                <img key={`${image}-${i}`} src={sanitizeEvidenceImage(image)} alt={`Evidencia ${i + 1}`} className="w-full max-h-80 object-contain rounded-lg border border-gray-200 dark:border-gray-800 bg-white" />
              ))}
            </div>
          ) : (
            <div className="rounded-lg border border-dashed border-gray-300 dark:border-gray-700 bg-gray-50 dark:bg-gray-950 p-6 text-center text-sm text-gray-500">Sin imágenes</div>
          )}
        </div>
      </div>
      {tc.evidencias.length > 0 && (
        <div><h3 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Evidencias</h3>
          <div className="flex flex-wrap gap-2">{tc.evidencias.map((ev, i) => (
            <span key={i} className="px-2 py-1 bg-gray-100 dark:bg-gray-800 rounded text-xs text-gray-700 dark:text-gray-300">{ev}</span>
          ))}</div>
        </div>
      )}
      <button onClick={onEdit} className="text-sm text-blue-600 hover:underline">Editar</button>
    </div>
  );
}
