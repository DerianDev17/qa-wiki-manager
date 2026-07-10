import { CheckCircle2, AlertTriangle } from "lucide-react";
import { useGtiStore } from "@/store/gtiStore";
import { useAuth } from "@/context/AuthContext";
import type { GtiCertification } from "@/types";

interface DocumentationTabProps {
  cert: GtiCertification;
  certId: number;
}

export function DocumentationTab({ cert, certId }: DocumentationTabProps) {
  const updateDocItem = useGtiStore((s) => s.updateDocItem);
  const { user } = useAuth();

  const docCompletados = cert.documentacion.filter((d) => d.completed).length;
  const docTotal = cert.documentacion.length;
  const canExecute = cert.documentacion.filter((d) => !d.optional && !d.completed).length === 0;

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-semibold text-gray-900 dark:text-white">Checklist de documentación obligatoria</h3>
        <span className="text-sm text-gray-500">{docCompletados}/{docTotal} completados</span>
      </div>
      {!canExecute && cert.estado !== "ejecucion_pruebas" && (
        <div className="flex items-center gap-2 p-3 mb-4 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-lg text-sm text-amber-700 dark:text-amber-300">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          Complete todos los documentos obligatorios para poder avanzar a ejecución de pruebas
        </div>
      )}
      <div className="space-y-2">
        {cert.documentacion.map((item) => (
          <div key={item.id} className="flex items-center gap-3 p-3 rounded-lg border border-gray-100 dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors">
            <button onClick={() => updateDocItem(certId, item.id, { completed: !item.completed, completedBy: !item.completed ? (user?.nombre || "Sistema") : undefined, completedAt: !item.completed ? new Date().toISOString() : undefined })}
              className={`shrink-0 w-5 h-5 rounded border-2 flex items-center justify-center transition-colors ${
                item.completed ? "bg-green-500 border-green-500 text-white" : "border-gray-300 dark:border-gray-600"
              }`}>
              {item.completed && <CheckCircle2 className="w-3.5 h-3.5" />}
            </button>
            <div className="flex-1 min-w-0">
              <p className={`text-sm font-medium ${item.completed ? "text-gray-500 line-through" : "text-gray-900 dark:text-white"}`}>{item.label}</p>
              {item.optional && <span className="text-xs text-gray-400">Opcional</span>}
              {item.completedBy && <span className="text-xs text-gray-400 ml-2">por {item.completedBy}</span>}
            </div>
            {item.completed && (
              <CheckCircle2 className="w-4 h-4 text-green-500 shrink-0" />
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
