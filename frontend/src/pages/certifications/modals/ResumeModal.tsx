import { useState } from "react";
import { AlertTriangle, RotateCcw, Wrench } from "lucide-react";

interface ResumeModalProps {
  onResume: (resumeType: "fix_puntual" | "release_completo") => void;
  onClose: () => void;
}

export function ResumeModal({ onResume, onClose }: ResumeModalProps) {
  const [resumeType, setResumeType] = useState<"fix_puntual" | "release_completo">("fix_puntual");

  return (
    <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
      <div className="bg-white dark:bg-gray-900 rounded-xl shadow-2xl border border-gray-200 dark:border-gray-800 w-full max-w-md">
        <div className="p-5 border-b border-gray-200 dark:border-gray-800">
          <h3 className="font-semibold text-gray-900 dark:text-white text-lg">Reanudar certificación</h3>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
            Selecciona cómo quieres reanudar la certificación suspendida
          </p>
        </div>
        <div className="p-5 space-y-3">
          <label className={`flex items-start gap-3 p-4 rounded-lg border-2 cursor-pointer transition-colors ${
            resumeType === "fix_puntual"
              ? "border-green-500 bg-green-50 dark:bg-green-950/20"
              : "border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800"
          }`}>
            <input
              type="radio"
              name="resumeType"
              checked={resumeType === "fix_puntual"}
              onChange={() => setResumeType("fix_puntual")}
              className="mt-0.5 shrink-0"
            />
            <div>
              <div className="flex items-center gap-2">
                <Wrench className="h-4 w-4 text-green-600" />
                <p className="text-sm font-semibold text-gray-900 dark:text-white">Fix puntual</p>
              </div>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                Se resolvió el bloqueante y se retoma la certificación exactamente donde se suspendió.
                Los casos de prueba, evidencias y configuraciones se conservan intactos.
              </p>
            </div>
          </label>

          <label className={`flex items-start gap-3 p-4 rounded-lg border-2 cursor-pointer transition-colors ${
            resumeType === "release_completo"
              ? "border-orange-500 bg-orange-50 dark:bg-orange-950/20"
              : "border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800"
          }`}>
            <input
              type="radio"
              name="resumeType"
              checked={resumeType === "release_completo"}
              onChange={() => setResumeType("release_completo")}
              className="mt-0.5 shrink-0"
            />
            <div>
              <div className="flex items-center gap-2">
                <RotateCcw className="h-4 w-4 text-orange-600" />
                <p className="text-sm font-semibold text-gray-900 dark:text-white">Release completo</p>
              </div>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                Se despliega una nueva versión del software y la certificación vuelve al inicio
                (<strong>Nueva solicitud</strong>). Todos los casos de prueba se reinician a estado
                <strong> Nuevo</strong> y se limpian requests, responses y evidencias.
              </p>
              {resumeType === "release_completo" && (
                <div className="flex items-start gap-2 mt-3 p-2.5 rounded-lg bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900/30">
                  <AlertTriangle className="h-4 w-4 text-amber-500 shrink-0 mt-0.5" />
                  <p className="text-xs text-amber-700 dark:text-amber-300">
                    Esta acción reiniciará todos los casos de prueba a estado Nuevo y limpiará
                    sus evidencias. No se puede deshacer.
                  </p>
                </div>
              )}
            </div>
          </label>
        </div>
        <div className="p-4 border-t border-gray-200 dark:border-gray-800 flex justify-end gap-2">
          <button onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg transition-colors">
            Cancelar
          </button>
          <button
            onClick={() => onResume(resumeType)}
            className={`px-4 py-2 text-sm font-medium text-white rounded-lg transition-colors ${
              resumeType === "release_completo"
                ? "bg-orange-600 hover:bg-orange-700"
                : "bg-green-600 hover:bg-green-700"
            }`}
          >
            {resumeType === "release_completo" ? "Reiniciar certificación" : "Reanudar certificación"}
          </button>
        </div>
      </div>
    </div>
  );
}
