import { Bug } from "lucide-react";
import type { GtiTestCase } from "@/types";

interface DefectFormState {
  descripcion: string;
  pasosReproducir: string;
  clasificacion: "alto" | "medio" | "bajo";
  versionProducto: string;
  responsableSolucion: string;
}

interface CreateDefectModalProps {
  tc: GtiTestCase;
  defectsCount: number;
  defectForm: DefectFormState;
  onDefectFormChange: (form: DefectFormState) => void;
  onClose: () => void;
  onCreate: () => void;
  isCreating?: boolean;
}

export function CreateDefectModal({ tc, defectsCount, defectForm, onDefectFormChange, onClose, onCreate, isCreating = false }: CreateDefectModalProps) {
  return (
    <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="create-defect-title"
        aria-describedby="create-defect-case"
        className="bg-white dark:bg-gray-900 rounded-xl shadow-2xl border border-gray-200 dark:border-gray-800 w-full max-w-lg"
      >
        <div className="p-4 border-b border-gray-200 dark:border-gray-800">
          <h3 id="create-defect-title" className="font-semibold text-gray-900 dark:text-white">Crear defecto desde caso fallido</h3>
          <p id="create-defect-case" className="text-sm text-gray-500">Caso: {tc.identificador} - {tc.nombre}</p>
        </div>
        <div className="p-4 space-y-4">
          <div>
            <label htmlFor="defect-description" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Descripción del defecto *</label>
            <textarea id="defect-description" rows={2} value={defectForm.descripcion} onChange={(e) => onDefectFormChange({ ...defectForm, descripcion: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-sm" />
          </div>
          <div>
            <label htmlFor="defect-steps" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Pasos para reproducir</label>
            <textarea id="defect-steps" rows={2} value={defectForm.pasosReproducir} onChange={(e) => onDefectFormChange({ ...defectForm, pasosReproducir: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-sm" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label htmlFor="defect-classification" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Clasificación</label>
              <select id="defect-classification" value={defectForm.clasificacion} onChange={(e) => onDefectFormChange({ ...defectForm, clasificacion: e.target.value as DefectFormState["clasificacion"] })}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-sm">
                <option value="alto">Alto</option>
                <option value="medio">Medio</option>
                <option value="bajo">Bajo</option>
              </select>
            </div>
            <div>
              <label htmlFor="defect-version" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Versión</label>
              <input id="defect-version" type="text" value={defectForm.versionProducto} onChange={(e) => onDefectFormChange({ ...defectForm, versionProducto: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-sm" />
            </div>
          </div>
          <div>
            <label htmlFor="defect-owner" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Responsable de solución</label>
            <input id="defect-owner" type="text" value={defectForm.responsableSolucion} onChange={(e) => onDefectFormChange({ ...defectForm, responsableSolucion: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-sm" />
          </div>
        </div>
        <div className="p-4 border-t border-gray-200 dark:border-gray-800 flex justify-end gap-2">
          <button onClick={onClose} disabled={isCreating}
            className="px-4 py-2 text-sm text-gray-600 hover:bg-gray-100 rounded-lg disabled:cursor-wait disabled:opacity-60">Cancelar</button>
          <button onClick={onCreate} disabled={isCreating}
            className="px-4 py-2 text-sm font-medium text-white bg-orange-600 rounded-lg hover:bg-orange-700 disabled:cursor-wait disabled:opacity-60">
            <Bug className="w-4 h-4 inline mr-1" /> {isCreating ? "Creando..." : "Crear defecto"}
          </button>
        </div>
      </div>
    </div>
  );
}
