import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Bug } from "lucide-react";
import { useGtiStore } from "@/store/gtiStore";
import type { GtiDefect, GtiDefectStatus } from "@/types";
import {
  DEFECT_STATUS_COLORS,
  DEFECT_STATUS_LABELS,
  getDefectProcessActions,
} from "@/utils/defectProcess";

interface DefectsTabProps {
  defects: GtiDefect[];
  certId: number;
}

export function DefectsTab({ defects, certId }: DefectsTabProps) {
  const navigate = useNavigate();
  const testCases = useGtiStore((s) => s.testCases.filter((tc) => tc.certificationId === certId));
  const updateDefect = useGtiStore((s) => s.updateDefect);
  const reviewDefects = defects.filter((d) => d.estado === "en_revision");
  const [showResponseModal, setShowResponseModal] = useState(false);
  const [updatingDefectId, setUpdatingDefectId] = useState<number | null>(null);
  const [isSavingResponse, setIsSavingResponse] = useState(false);
  const [resolution, setResolution] = useState<Record<number, "resuelto" | "pendiente" | "sin_cambio">>({});
  const [solutionDate, setSolutionDate] = useState(new Date().toISOString().split("T")[0]);
  const [solutionDetail, setSolutionDetail] = useState("");
  const [docs, setDocs] = useState({
    archivos: false,
    manuales: false,
    rollback: false,
    informeTest: false,
  });
  const [error, setError] = useState("");

  const getClasificacionColor = (clasificacion: string) => {
    switch (clasificacion) {
      case "alto": return "bg-red-100 text-red-700";
      case "medio": return "bg-yellow-100 text-yellow-700";
      default: return "bg-green-100 text-green-700";
    }
  };

  const getCase = (defect: GtiDefect) => testCases.find((tc) => tc.id === defect.testCaseId);
  const canSetPending = (defect: GtiDefect) => getCase(defect)?.clasificacion === "deseable";

  const openResponseModal = (selectedDefectId?: number) => {
    setResolution(Object.fromEntries(reviewDefects.map((d) => [
      d.id,
      d.id === selectedDefectId ? "resuelto" : "sin_cambio",
    ])));
    setSolutionDate(new Date().toISOString().split("T")[0]);
    setSolutionDetail("");
    setDocs({ archivos: false, manuales: false, rollback: false, informeTest: false });
    setError("");
    setShowResponseModal(true);
  };

  const runDefectAction = async (defect: GtiDefect, status: GtiDefectStatus) => {
    if (status === "resuelto") {
      openResponseModal(defect.id);
      return;
    }

    setError("");
    setUpdatingDefectId(defect.id);
    try {
      await updateDefect(defect.id, { estado: status });
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo actualizar el estado del defecto.");
    } finally {
      setUpdatingDefectId(null);
    }
  };

  const saveSolicitantResponse = async () => {
    const selected = reviewDefects.filter((d) => resolution[d.id] && resolution[d.id] !== "sin_cambio");
    if (selected.length === 0) {
      setError("Selecciona al menos un defecto de la respuesta del solicitante.");
      return;
    }
    if (!docs.archivos || !docs.manuales || !docs.rollback || !docs.informeTest) {
      setError("La respuesta debe incluir archivos, manuales, rollback e informe TEST.");
      return;
    }
    if (selected.some((d) => resolution[d.id] === "resuelto") && (!solutionDate || !solutionDetail.trim())) {
      setError("Los defectos resueltos requieren fecha y detalle de solucion.");
      return;
    }

    setIsSavingResponse(true);
    setError("");
    try {
      for (const defect of selected) {
        const nextStatus = resolution[defect.id];
        if (nextStatus === "pendiente") {
          await updateDefect(defect.id, { estado: "pendiente" });
        }
        if (nextStatus === "resuelto") {
          await updateDefect(defect.id, {
            estado: "resuelto",
            fechaSolucion: solutionDate,
            detalleSolucion: solutionDetail.trim(),
          });
        }
      }
      setShowResponseModal(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo guardar la respuesta del solicitante.");
    } finally {
      setIsSavingResponse(false);
    }
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-semibold text-gray-900 dark:text-white">Defectos ({defects.length})</h3>
        <div className="flex items-center gap-2">
          {reviewDefects.length > 0 && (
            <button onClick={() => openResponseModal()}
              className="flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-blue-600 bg-blue-50 dark:bg-blue-900/20 rounded-lg hover:bg-blue-100 dark:hover:bg-blue-900/30 transition-colors">
              Registrar respuesta
            </button>
          )}
          <button onClick={() => navigate(`/certifications/${certId}/defectos/nuevo`)}
            className="flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-orange-600 bg-orange-50 dark:bg-orange-900/20 rounded-lg hover:bg-orange-100 dark:hover:bg-orange-900/30 transition-colors">
            <Bug className="w-4 h-4" /> Reportar defecto
          </button>
        </div>
      </div>
      {defects.length === 0 ? (
        <div className="text-center py-8 text-gray-500 dark:text-gray-400">
          <Bug className="w-8 h-8 mx-auto mb-2 opacity-40" />
          <p className="text-sm">No hay defectos reportados</p>
        </div>
      ) : (
        <div className="space-y-2">
          {defects.map((d) => (
            <div
              key={d.id}
              data-testid={`defect-row-${d.id}`}
              className="flex flex-col items-start gap-3 p-3 rounded-lg border border-gray-100 dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-gray-800/50 sm:flex-row sm:items-center sm:gap-4"
            >
              <span className="font-mono text-xs text-orange-600 bg-orange-50 dark:bg-orange-900/20 px-2 py-0.5 rounded">{d.identificador}</span>
              <p className="w-full min-w-0 flex-1 text-sm text-gray-900 dark:text-white sm:truncate">{d.descripcion}</p>
              <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${getClasificacionColor(d.clasificacion)}`}>{d.clasificacion}</span>
              <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${DEFECT_STATUS_COLORS[d.estado]}`}>{DEFECT_STATUS_LABELS[d.estado]}</span>
              <div className="flex flex-wrap gap-1.5 sm:justify-end">
                {getDefectProcessActions(d, getCase(d)).map((action) => (
                  <button
                    key={`${d.id}-${action.targetStatus}`}
                    type="button"
                    title={action.description}
                    disabled={updatingDefectId === d.id}
                    onClick={() => runDefectAction(d, action.targetStatus)}
                    className={`rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors disabled:cursor-wait disabled:opacity-60 ${
                      action.tone === "success" ? "bg-green-50 text-green-700 hover:bg-green-100 dark:bg-green-900/20 dark:text-green-300" :
                      action.tone === "warning" ? "bg-yellow-50 text-yellow-700 hover:bg-yellow-100 dark:bg-yellow-900/20 dark:text-yellow-300" :
                      action.tone === "muted" ? "bg-gray-100 text-gray-700 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-300" :
                      "bg-blue-50 text-blue-700 hover:bg-blue-100 dark:bg-blue-900/20 dark:text-blue-300"
                    }`}
                  >
                    {updatingDefectId === d.id ? "Actualizando…" : action.label}
                  </button>
                ))}
                {getDefectProcessActions(d, getCase(d)).length === 0 && (
                  <span className="text-xs text-gray-400">Sin acciones pendientes</span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
      {error && !showResponseModal && (
        <div role="alert" className="mt-3 rounded-lg border border-red-200 bg-red-50 p-2 text-sm text-red-700 dark:border-red-800 dark:bg-red-900/10 dark:text-red-300">
          {error}
        </div>
      )}
      {showResponseModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-3xl rounded-lg bg-white p-5 shadow-xl dark:bg-gray-900">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Respuesta unica del solicitante</h2>
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">Registra en una sola accion la respuesta para los defectos que estan en revision.</p>
            <div className="mt-4 grid gap-2 sm:grid-cols-2">
              {[
                ["archivos", "Archivos corregidos"],
                ["manuales", "Manual tecnico / instalacion"],
                ["rollback", "Procedimiento rollback"],
                ["informeTest", "Informe de pruebas TEST"],
              ].map(([id, label]) => (
                <label key={id} className="flex items-center gap-2 rounded-lg border border-gray-200 p-2 text-sm dark:border-gray-800">
                  <input
                    type="checkbox"
                    checked={docs[id as keyof typeof docs]}
                    onChange={(e) => setDocs({ ...docs, [id]: e.target.checked })}
                  />
                  {label}
                </label>
              ))}
            </div>
            <div className="mt-4 max-h-64 overflow-auto rounded-lg border border-gray-200 dark:border-gray-800">
              {reviewDefects.map((defect) => (
                <div key={defect.id} className="grid gap-3 border-b border-gray-100 p-3 text-sm last:border-b-0 dark:border-gray-800 sm:grid-cols-[1fr_220px]">
                  <div>
                    <span className="font-mono text-xs text-orange-600">{defect.identificador}</span>
                    <p className="mt-1 text-gray-900 dark:text-white">{defect.descripcion}</p>
                    {getCase(defect) && <p className="mt-1 text-xs text-gray-500">Caso {getCase(defect)?.identificador} - {getCase(defect)?.clasificacion}</p>}
                  </div>
                  <select
                    value={resolution[defect.id] || "sin_cambio"}
                    onChange={(e) => setResolution({ ...resolution, [defect.id]: e.target.value as "resuelto" | "pendiente" | "sin_cambio" })}
                    className="h-9 rounded-lg border border-gray-300 bg-white px-2 text-sm dark:border-gray-700 dark:bg-gray-800"
                  >
                    <option value="sin_cambio">Sin cambio</option>
                    <option value="resuelto">Solucionado</option>
                    <option value="pendiente" disabled={!canSetPending(defect)}>Pendiente (solo deseable)</option>
                  </select>
                </div>
              ))}
            </div>
            <div className="mt-4 grid gap-3 sm:grid-cols-[180px_1fr]">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Fecha solucion</label>
                <input type="date" value={solutionDate} onChange={(e) => setSolutionDate(e.target.value)}
                  className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm dark:border-gray-700 dark:bg-gray-800" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Detalle solucion</label>
                <input type="text" value={solutionDetail} onChange={(e) => setSolutionDetail(e.target.value)}
                  className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm dark:border-gray-700 dark:bg-gray-800" />
              </div>
            </div>
            {error && <div className="mt-3 rounded-lg border border-red-200 bg-red-50 p-2 text-sm text-red-700 dark:border-red-800 dark:bg-red-900/10 dark:text-red-300">{error}</div>}
            <div className="mt-5 flex justify-end gap-2">
              <button type="button" onClick={() => setShowResponseModal(false)}
                className="rounded-lg px-4 py-2 text-sm text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-800">Cancelar</button>
              <button type="button" onClick={saveSolicitantResponse} disabled={isSavingResponse}
                className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:cursor-wait disabled:opacity-60">
                {isSavingResponse ? "Guardando…" : "Guardar respuesta"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
