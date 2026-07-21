import { CheckCircle2 } from "lucide-react";
import type { ParseResult, PreviewStats } from "@/utils/excelParser";

interface DoneStepProps {
  previewStats: PreviewStats;
  parseResult: ParseResult | null;
  certId: string | undefined;
  onNavigate: () => void;
}

export function DoneStep({ previewStats, parseResult, onNavigate }: DoneStepProps) {
  return (
    <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 p-8 text-center">
      <CheckCircle2 className="w-16 h-16 text-green-500 mx-auto mb-4" />
      <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">Importación completada</h2>
      <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">
        Se importaron <strong className="text-gray-900 dark:text-white">{previewStats.valid}</strong> casos de prueba correctamente.
        {previewStats.errors > 0 && (
          <span className="block mt-1">{previewStats.errors} filas con errores fueron omitidas.</span>
        )}
        {previewStats.duplicates > 0 && (
          <span className="block mt-1">{previewStats.duplicates} duplicados reales no fueron creados.</span>
        )}
      </p>
      {parseResult && parseResult.sheets.length > 1 && (
        <p className="text-xs text-gray-400 mb-4">
          Hojas importadas: {parseResult.sheets.map((s) => s.sheetName).join(", ")}
        </p>
      )}
      <button onClick={onNavigate}
        className="px-6 py-2 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700">Ver certificación</button>
    </div>
  );
}
