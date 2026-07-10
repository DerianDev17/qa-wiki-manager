import { Settings2, Eye } from "lucide-react";
import { EXPECTED_FIELDS } from "@/utils/excelParser";
import type { ParseResult, ColumnMapping } from "@/utils/excelParser";

interface MapColumnsStepProps {
  parseResult: ParseResult;
  mapping: ColumnMapping;
  onMappingChange: (mapping: ColumnMapping) => void;
  showManualMap: boolean;
  onShowManualMap: (show: boolean) => void;
  allHeaders: string[];
  onBack: () => void;
  onPreview: () => void;
}

export function MapColumnsStep({
  parseResult, mapping, onMappingChange, showManualMap, onShowManualMap, allHeaders, onBack, onPreview,
}: MapColumnsStepProps) {
  return (
    <div className="space-y-4">
      <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Mapeo de columnas</h2>
          {!showManualMap && (
            <button onClick={() => onShowManualMap(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 text-sm text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded-lg">
              <Settings2 className="w-4 h-4" /> Editar mapeo
            </button>
          )}
        </div>

        <div className="mb-4 space-y-1 text-sm text-gray-600 dark:text-gray-400">
          {parseResult.sheets.length > 0 && (
            <p>
              Hojas con casos: <span className="font-medium text-gray-900 dark:text-white">{parseResult.sheets.map(s => s.sheetName).join(", ")}</span>
            </p>
          )}
          {parseResult.ignoredSheets.length > 0 && (
            <p>
              Hojas ignoradas: <span className="text-gray-400">{parseResult.ignoredSheets.join(", ")}</span>
            </p>
          )}
        </div>

        {showManualMap ? (
          <>
            <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">Asocie las columnas del archivo con los campos del sistema:</p>
            <div className="space-y-3 max-h-96 overflow-y-auto">
              {allHeaders.map((h) => (
                <div key={h} className="flex items-center gap-3">
                  <span className="w-48 text-sm font-medium text-gray-700 dark:text-gray-300 truncate shrink-0" title={h}>{h}</span>
                  <span className="text-gray-400 shrink-0">→</span>
                  <select value={mapping[h] || ""} onChange={(e) => onMappingChange({ ...mapping, [h]: e.target.value })}
                    className="flex-1 px-3 py-1.5 border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white text-sm">
                    <option value="">— No importar —</option>
                    {EXPECTED_FIELDS.map((f) => (
                      <option key={f} value={f}>{f}</option>
                    ))}
                  </select>
                </div>
              ))}
            </div>
          </>
        ) : (
          <div className="p-4 bg-blue-50 dark:bg-blue-900/10 rounded-lg">
            <p className="text-sm text-blue-700 dark:text-blue-300">
              Se detectaron las columnas correctamente. Puede continuar a la vista previa o editar el mapeo manualmente.
            </p>
          </div>
        )}
      </div>

      <div className="flex justify-end gap-2">
        <button onClick={onBack}
          className="px-4 py-2 text-sm text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg">Atrás</button>
        <button onClick={onPreview}
          className="px-6 py-2 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 flex items-center gap-2">
          <Eye className="w-4 h-4" /> Ver vista previa
        </button>
      </div>
    </div>
  );
}
