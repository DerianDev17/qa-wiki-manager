import { CheckCircle2, AlertTriangle, Layers3, Upload } from "lucide-react";
import type { ParseResult, PreviewStats } from "@/utils/excelParser";
import type { GtiExcelImportRow } from "@/types";

interface PreviewStepProps {
  parseResult: ParseResult;
  filteredRows: GtiExcelImportRow[];
  filteredStats: PreviewStats;
  sheetFilter: string;
  onSheetFilterChange: (value: string) => void;
  sheetNames: string[];
  onBack: () => void;
  onImport: () => void;
}

export function PreviewStep({
  parseResult, filteredRows, filteredStats, sheetFilter, onSheetFilterChange, sheetNames, onBack, onImport,
}: PreviewStepProps) {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-8 gap-3">
        <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 p-3 text-center">
          <div className="text-lg font-bold text-gray-900 dark:text-white">{parseResult.sheets.length}</div>
          <div className="text-[10px] text-gray-500">Hojas importables</div>
        </div>
        <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 p-3 text-center">
          <div className="text-lg font-bold text-gray-400">{parseResult.ignoredSheets.length}</div>
          <div className="text-[10px] text-gray-500">Hojas ignoradas</div>
        </div>
        <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 p-3 text-center">
          <div className="text-lg font-bold text-gray-900 dark:text-white">{filteredStats.totalRows}</div>
          <div className="text-[10px] text-gray-500">Total filas leídas</div>
        </div>
        <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 p-3 text-center">
          <div className="text-lg font-bold text-blue-600">{filteredStats.detected}</div>
          <div className="text-[10px] text-gray-500">Casos detectados</div>
        </div>
        <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 p-3 text-center">
          <div className="text-lg font-bold text-green-600">{filteredStats.valid}</div>
          <div className="text-[10px] text-gray-500">Casos válidos</div>
        </div>
        <div className="rounded-xl border border-indigo-200 bg-indigo-50/70 p-3 text-center dark:border-indigo-900/70 dark:bg-indigo-950/30">
          <div className="text-lg font-bold text-indigo-600 dark:text-indigo-400">{filteredStats.sharedIdentifiers}</div>
          <div className="text-[10px] text-indigo-700/70 dark:text-indigo-300/70">IDs entre hojas</div>
        </div>
        <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 p-3 text-center">
          <div className="text-lg font-bold text-red-600">{filteredStats.errors}</div>
          <div className="text-[10px] text-gray-500">Casos con errores</div>
        </div>
        <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 p-3 text-center">
          <div className="text-lg font-bold text-orange-600">{filteredStats.duplicates}</div>
          <div className="text-[10px] text-gray-500">Duplicados reales</div>
        </div>
      </div>

      <div className="flex items-start gap-3 rounded-xl border border-indigo-200 bg-indigo-50/70 px-4 py-3 text-sm text-indigo-950 dark:border-indigo-900/70 dark:bg-indigo-950/30 dark:text-indigo-100">
        <Layers3 className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
        <p>
          <span className="font-semibold">La validación se realiza por hoja.</span>{" "}
          El mismo identificador se acepta en flujos diferentes; solo se bloquea cuando se repite dentro de la misma hoja
          o cuando esa combinación ya existe en la certificación.
          {filteredStats.sharedIdentifiers > 0 && (
            <span className="ml-1 font-semibold">
              {filteredStats.sharedIdentifiers} ID(s) compartidos fueron aceptados.
            </span>
          )}
        </p>
      </div>

      <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 overflow-hidden">
        <div className="p-4 border-b border-gray-200 dark:border-gray-800 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Previsualización de casos</h2>
          <div className="flex items-center gap-3">
            {sheetNames.length > 1 && (
              <select
                value={sheetFilter}
                onChange={(e) => onSheetFilterChange(e.target.value)}
                className="px-2 py-1.5 text-xs border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white">
                <option value="">Todas las hojas</option>
                {sheetNames.map((sn) => (
                  <option key={sn} value={sn}>{sn}</option>
                ))}
              </select>
            )}
            <div className="flex items-center gap-2 text-sm">
              <span className="flex items-center gap-1 text-green-600">
                <CheckCircle2 className="w-3.5 h-3.5" /> {filteredStats.valid} válidos
              </span>
              <span className="flex items-center gap-1 text-red-600">
                <AlertTriangle className="w-3.5 h-3.5" /> {filteredStats.errors} errores
              </span>
            </div>
          </div>
        </div>
        <div className="overflow-x-auto max-h-[600px] overflow-y-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 dark:bg-gray-800/50 sticky top-0">
              <tr>
                <th className="text-left px-3 py-2 text-[10px] font-medium text-gray-500 uppercase">Hoja</th>
                <th className="text-left px-3 py-2 text-[10px] font-medium text-gray-500 uppercase">#</th>
                <th className="text-left px-3 py-2 text-[10px] font-medium text-gray-500 uppercase">Identificador</th>
                <th className="text-left px-3 py-2 text-[10px] font-medium text-gray-500 uppercase">Validación</th>
                <th className="text-left px-3 py-2 text-[10px] font-medium text-gray-500 uppercase">Tipo</th>
                <th className="text-left px-3 py-2 text-[10px] font-medium text-gray-500 uppercase">Origen Trx.</th>
                <th className="text-left px-3 py-2 text-[10px] font-medium text-gray-500 uppercase">Nombre</th>
                <th className="text-left px-3 py-2 text-[10px] font-medium text-gray-500 uppercase">Descripción</th>
                <th className="text-left px-3 py-2 text-[10px] font-medium text-gray-500 uppercase">Resultado esperado</th>
                <th className="text-left px-3 py-2 text-[10px] font-medium text-gray-500 uppercase">Lectura</th>
                <th className="text-left px-3 py-2 text-[10px] font-medium text-gray-500 uppercase">Restricción</th>
                <th className="text-left px-3 py-2 text-[10px] font-medium text-gray-500 uppercase">Estado</th>
                <th className="text-left px-3 py-2 text-[10px] font-medium text-gray-500 uppercase">% Avance</th>
                <th className="text-left px-3 py-2 text-[10px] font-medium text-gray-500 uppercase">IP origen</th>
                <th className="text-left px-3 py-2 text-[10px] font-medium text-gray-500 uppercase">IP destino</th>
                <th className="text-left px-3 py-2 text-[10px] font-medium text-gray-500 uppercase">Puerto</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
              {filteredRows.map((r) => (
                <tr key={`${r.hoja}-${r.rowIndex}`} className={`${!r.valid ? "bg-red-50 dark:bg-red-900/5" : "hover:bg-gray-50 dark:hover:bg-gray-800/30"}`}>
                  <td className="px-3 py-2 text-[10px] text-gray-500 font-medium">{r.hoja}</td>
                  <td className="px-3 py-2 text-[10px] text-gray-400">{r.rowIndex}</td>
                  <td className="px-3 py-2 font-mono text-[11px] text-gray-900 dark:text-white whitespace-nowrap">{r.data.identificador || "—"}</td>
                  <td className="px-3 py-2">
                    {r.errors.length > 0 ? (
                      <div className="flex max-w-[240px] flex-col gap-0.5">
                        {r.errors.map((err, i) => (
                          <span key={i} className="text-[10px] leading-tight text-red-600 dark:text-red-400">⚠ {err}</span>
                        ))}
                      </div>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[10px] font-medium text-green-600 dark:text-green-400">
                        <CheckCircle2 className="h-3.5 w-3.5" /> Válido
                      </span>
                    )}
                  </td>
                  <td className="px-3 py-2 text-[11px] text-gray-600 dark:text-gray-400">{r.data.tipoPrueba || "—"}</td>
                  <td className="px-3 py-2 text-[11px] text-gray-600 dark:text-gray-400">{r.data.origenTransaccion || "—"}</td>
                  <td className="px-3 py-2 text-[11px] text-gray-900 dark:text-white max-w-[180px] truncate" title={r.data.nombre}>{r.data.nombre || "—"}</td>
                  <td className="px-3 py-2 text-[11px] text-gray-600 dark:text-gray-400 max-w-[180px] truncate" title={r.data.descripcion}>{r.data.descripcion || "—"}</td>
                  <td className="px-3 py-2 text-[11px] text-gray-600 dark:text-gray-400 max-w-[120px] truncate" title={r.data.resultadoEsperado}>{r.data.resultadoEsperado || "—"}</td>
                  <td className="px-3 py-2 text-[11px] text-gray-600 dark:text-gray-400">{r.data.tipoLectura || "—"}</td>
                  <td className="px-3 py-2 text-[11px] text-gray-600 dark:text-gray-400">{r.data.restriccionResultado || "—"}</td>
                  <td className="px-3 py-2">
                    <span className="text-[11px] text-gray-500">{r.data.estado || "nuevo"}</span>
                  </td>
                  <td className="px-3 py-2 text-[11px] text-gray-600 dark:text-gray-400">{r.data.porcentajeAvance || "—"}</td>
                  <td className="px-3 py-2 text-[11px] font-mono text-gray-600 dark:text-gray-400">{r.data.ipOrigen || "—"}</td>
                  <td className="px-3 py-2 text-[11px] font-mono text-gray-600 dark:text-gray-400">{r.data.ipDestino || "—"}</td>
                  <td className="px-3 py-2 text-[11px] font-mono text-gray-600 dark:text-gray-400">{r.data.puerto || "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="flex justify-between items-center">
        <button onClick={onBack}
          className="px-4 py-2 text-sm text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg">Atrás</button>
        <button onClick={onImport}
          disabled={filteredStats.valid === 0}
          className="px-6 py-2 bg-green-600 text-white text-sm font-medium rounded-lg hover:bg-green-700 flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed">
          <Upload className="w-4 h-4" /> Importar {filteredStats.valid} casos
        </button>
      </div>
    </div>
  );
}
