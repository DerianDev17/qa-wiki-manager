import { useNavigate } from "react-router-dom";
import { Plus, FileSpreadsheet, TestTube } from "lucide-react";
import type { GtiTestCase } from "@/types";

interface TestCasesTabProps {
  testCases: GtiTestCase[];
  certId: number;
  totalCasos: number;
}

export function TestCasesTab({ testCases, certId, totalCasos }: TestCasesTabProps) {
  const navigate = useNavigate();

  const getEstadoColor = (estado: string) => {
    switch (estado) {
      case "completo": return "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300";
      case "fallido": return "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300";
      case "nuevo": return "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300";
      case "en_proceso": return "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-300";
      case "pendiente": return "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300";
      case "no_aplica": return "bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300";
      case "re_testing": return "bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-300";
      default: return "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300";
    }
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-semibold text-gray-900 dark:text-white">Casos de prueba ({totalCasos})</h3>
        <div className="flex items-center gap-2">
          <button onClick={() => navigate(`/certifications/${certId}/casos/nuevo`)}
            className="flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-blue-600 bg-blue-50 dark:bg-blue-900/20 rounded-lg hover:bg-blue-100 dark:hover:bg-blue-900/30 transition-colors">
            <Plus className="w-4 h-4" /> Nuevo caso
          </button>
          <button onClick={() => navigate(`/certifications/${certId}/casos/importar`)}
            className="flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-green-600 bg-green-50 dark:bg-green-900/20 rounded-lg hover:bg-green-100 dark:hover:bg-green-900/30 transition-colors">
            <FileSpreadsheet className="w-4 h-4" /> Importar Excel
          </button>
        </div>
      </div>
      {testCases.length === 0 ? (
        <div className="text-center py-8 text-gray-500 dark:text-gray-400">
          <TestTube className="w-8 h-8 mx-auto mb-2 opacity-40" />
          <p className="text-sm">No hay casos de prueba. Crea uno manualmente o impórtalos desde Excel.</p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-200 dark:border-gray-700">
                <th className="text-left py-2 px-3 font-medium text-gray-500 dark:text-gray-400">ID</th>
                <th className="text-left py-2 px-3 font-medium text-gray-500 dark:text-gray-400">Nombre</th>
                <th className="text-left py-2 px-3 font-medium text-gray-500 dark:text-gray-400">Tipo</th>
                <th className="text-left py-2 px-3 font-medium text-gray-500 dark:text-gray-400">Estado</th>
                <th className="text-left py-2 px-3 font-medium text-gray-500 dark:text-gray-400">Clasificación</th>
              </tr>
            </thead>
            <tbody>
              {testCases.map((tc) => (
                <tr key={tc.id} className="border-b border-gray-100 dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-gray-800/50 cursor-pointer"
                  onClick={() => navigate(`/test-cases/${tc.id}`)}>
                  <td className="py-2 px-3 font-mono text-xs text-gray-900 dark:text-white">{tc.identificador}</td>
                  <td className="py-2 px-3 text-gray-900 dark:text-white max-w-[200px] truncate">{tc.nombre}</td>
                  <td className="py-2 px-3 text-gray-500">{tc.tipoPrueba}</td>
                  <td className="py-2 px-3">
                    <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${getEstadoColor(tc.estado)}`}>
                      {tc.estado.replace(/_/g, " ")}
                    </span>
                  </td>
                  <td className="py-2 px-3">
                    <span className={`text-xs font-medium ${
                      tc.clasificacion === "obligatorio" ? "text-red-500" : "text-gray-400"
                    }`}>{tc.clasificacion}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
