import { Pause } from "lucide-react";
import { formatDate } from "../helpers";
import type { GtiSuspensionRecord } from "@/types";

interface SuspensionsTabProps {
  suspensiones: GtiSuspensionRecord[];
}

export function SuspensionsTab({ suspensiones }: SuspensionsTabProps) {
  return (
    <div>
      <h3 className="text-sm font-semibold text-gray-900 dark:text-white mb-4">Historial de suspensiones ({suspensiones.length})</h3>
      {suspensiones.length === 0 ? (
        <div className="text-center py-8 text-gray-500 dark:text-gray-400">
          <Pause className="w-8 h-8 mx-auto mb-2 opacity-40" />
          <p className="text-sm">No se han registrado suspensiones</p>
        </div>
      ) : (
        <div className="space-y-3">
          {suspensiones.map((s) => (
            <div key={s.id} className="p-4 rounded-lg border border-orange-200 dark:border-orange-800 bg-orange-50 dark:bg-orange-900/10">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium text-orange-700 dark:text-orange-300">{s.causeLabel}</span>
                <span className="text-xs text-gray-500">{formatDate(s.date)}</span>
              </div>
              <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">{s.detail}</p>
              <div className="flex items-center gap-2 text-xs text-gray-500">
                <span>Suspendido por: {s.suspendedBy}</span>
                {s.resumedAt && (
                  <>
                    <span>|</span>
                    <span className="text-green-600">Reanudado ({s.resumeType === "fix_puntual" ? "Fix puntual" : "Release completo"})</span>
                    <span>por {s.resumedBy}</span>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
