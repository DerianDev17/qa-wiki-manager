import { FileSpreadsheet } from "lucide-react";

interface UploadStepProps {
  onFileUpload: (file: File) => Promise<void>;
  loading: boolean;
}

export function UploadStep({ onFileUpload, loading }: UploadStepProps) {
  return (
    <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 p-8 text-center">
      <FileSpreadsheet className="w-16 h-16 text-green-500 mx-auto mb-4" />
      <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">Subir archivo Excel</h2>
      <p className="text-sm text-gray-500 dark:text-gray-400 mb-6">Seleccione un archivo con los casos de prueba. Detectaremos las columnas automáticamente.</p>
      <input
        type="file"
        accept=".xlsx,.xls"
        disabled={loading}
        onChange={async (e) => {
          const file = e.target.files?.[0];
          if (!file) return;
          await onFileUpload(file);
          e.target.value = "";
        }}
        className="block mx-auto text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-medium file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100 disabled:opacity-50" />
      {loading && (
        <div className="flex items-center justify-center gap-2 mt-4 text-sm text-gray-500">
          <div className="w-4 h-4 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
          Leyendo archivo...
        </div>
      )}
      <p className="text-xs text-gray-400 mt-4">Formatos soportados: .xlsx, .xls. El importador detecta los encabezados del formato FOR-2.</p>
    </div>
  );
}
