import { CheckCircle2 } from "lucide-react";

interface SuccessOverlayProps {
  resumen: string;
}

export function SuccessOverlay({ resumen }: SuccessOverlayProps) {
  return (
    <div className="fixed inset-0 bg-black/40 z-[60] flex items-center justify-center">
      <div className="bg-white dark:bg-gray-900 rounded-xl shadow-2xl border border-gray-200 dark:border-gray-800 p-8 text-center max-w-sm mx-4">
        <CheckCircle2 className="w-12 h-12 text-green-500 mx-auto mb-3" />
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-1">
          Actividad creada correctamente
        </h3>
        <p className="text-sm text-gray-500 dark:text-gray-400">{resumen}</p>
      </div>
    </div>
  );
}
