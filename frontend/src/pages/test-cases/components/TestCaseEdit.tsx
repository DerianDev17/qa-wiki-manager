import { Upload, Clipboard, Trash2, X } from "lucide-react";
import type { GtiTestCase } from "@/types";
import { TEST_TYPES } from "../constants";
import { sanitizeEvidenceImage } from "@/utils/sanitize";

interface TestCaseEditProps {
  form: GtiTestCase;
  onFormChange: (form: GtiTestCase) => void;
  evidenceImageInput: string;
  onEvidenceImageInputChange: (value: string) => void;
  onEvidenceFiles: (files: FileList | null) => Promise<void>;
  onPasteEvidence: (event?: React.ClipboardEvent<HTMLDivElement>) => Promise<void>;
  onAddEvidenceImageUrl: () => void;
  onRemoveEvidenceImage: (index: number) => void;
  onCancel: () => void;
  onSave: () => void;
}

export function TestCaseEdit({
  form, onFormChange, evidenceImageInput, onEvidenceImageInputChange,
  onEvidenceFiles, onPasteEvidence, onAddEvidenceImageUrl, onRemoveEvidenceImage,
  onCancel, onSave,
}: TestCaseEditProps) {
  const updateField = <K extends keyof GtiTestCase>(field: K, value: GtiTestCase[K]) => {
    onFormChange({ ...form, [field]: value });
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="md:col-span-2">
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Nombre</label>
          <input type="text" value={form.nombre} onChange={(e) => updateField("nombre", e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-sm" />
        </div>
        <div className="md:col-span-2">
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Descripción</label>
          <textarea rows={3} value={form.descripcion} onChange={(e) => updateField("descripcion", e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-sm" />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Tipo de prueba</label>
          <select value={form.tipoPrueba} onChange={(e) => updateField("tipoPrueba", e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-sm">
            {TEST_TYPES.map((t) => (<option key={t} value={t}>{t}</option>))}
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Clasificación</label>
          <select value={form.clasificacion} onChange={(e) => updateField("clasificacion", e.target.value as any)}
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-sm">
            <option value="obligatorio">Obligatorio</option>
            <option value="deseable">Deseable</option>
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">IP origen</label>
          <input type="text" value={form.ipOrigen} onChange={(e) => updateField("ipOrigen", e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-sm" />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">IP destino</label>
          <input type="text" value={form.ipDestino} onChange={(e) => updateField("ipDestino", e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-sm" />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Puerto</label>
          <input type="text" value={form.puerto} onChange={(e) => updateField("puerto", e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-sm" />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Resultado esperado</label>
          <textarea rows={2} value={form.resultadoEsperado} onChange={(e) => updateField("resultadoEsperado", e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-sm" />
        </div>
        <div className="md:col-span-2">
          <label className="block text-sm font-medium text-blue-600 dark:text-blue-300 mb-1">Request (REQ)</label>
          <textarea rows={4} value={form.request || ""} onChange={(e) => updateField("request", e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-sm font-mono" />
        </div>
        <div className="md:col-span-2">
          <label className="block text-sm font-medium text-blue-600 dark:text-blue-300 mb-1">Response (RESP)</label>
          <textarea rows={4} value={form.response || ""} onChange={(e) => updateField("response", e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-sm font-mono" />
        </div>
        <div className="md:col-span-2">
          <label className="block text-sm font-medium text-blue-600 dark:text-blue-300 mb-1">Observaciones</label>
          <textarea rows={3} value={form.observaciones || ""} onChange={(e) => updateField("observaciones", e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-sm" />
        </div>
        <div className="md:col-span-2" onPaste={onPasteEvidence}>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Imágenes de evidencia</label>
          <div className="flex flex-wrap items-center gap-2 mb-3">
            <label className="inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-blue-600 bg-blue-50 dark:bg-blue-900/20 rounded-lg hover:bg-blue-100 cursor-pointer">
              <Upload className="w-4 h-4" /> Subir
              <input type="file" accept="image/*" multiple className="hidden" onChange={(e) => void onEvidenceFiles(e.target.files)} />
            </label>
            <button type="button" onClick={() => void onPasteEvidence()}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 bg-gray-100 dark:bg-gray-800 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-700">
              <Clipboard className="w-4 h-4" /> Pegar
            </button>
            <button type="button" onClick={() => updateField("evidenciaImagenes", [])}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-red-600 bg-red-50 dark:bg-red-900/20 rounded-lg hover:bg-red-100">
              <Trash2 className="w-4 h-4" /> Limpiar
            </button>
          </div>
          <div className="flex items-center gap-2 mb-3">
            <input type="text" value={evidenceImageInput} onChange={(e) => onEvidenceImageInputChange(e.target.value)}
              placeholder="URL o ruta de imagen"
              className="flex-1 px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-sm" />
            <button type="button" onClick={onAddEvidenceImageUrl}
              className="px-3 py-2 text-sm bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-700">Agregar</button>
          </div>
          {(form.evidenciaImagenes || []).length > 0 && (
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
              {(form.evidenciaImagenes || []).map((image, i) => (
                <div key={`${image}-${i}`} className="relative border border-gray-200 dark:border-gray-800 rounded-lg overflow-hidden bg-gray-50 dark:bg-gray-950">
                  <img src={sanitizeEvidenceImage(image)} alt={`Evidencia ${i + 1}`} className="w-full h-28 object-contain bg-white" />
                  <button type="button" onClick={() => onRemoveEvidenceImage(i)}
                    className="absolute top-1 right-1 p-1 rounded bg-white/90 text-red-600 shadow-sm hover:bg-red-50">
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
      <div className="flex justify-end gap-2 pt-4 border-t border-gray-200 dark:border-gray-800">
        <button onClick={onCancel} className="px-4 py-2 text-sm text-gray-600 hover:bg-gray-100 rounded-lg">Cancelar</button>
        <button onClick={onSave} className="px-4 py-2 text-sm text-white bg-blue-600 rounded-lg hover:bg-blue-700">Guardar</button>
      </div>
    </div>
  );
}
