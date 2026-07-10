import { Bug } from "lucide-react";
import type { GtiDefect } from "@/types";

interface DefectsSectionProps {
  defects: GtiDefect[];
}

export function DefectsSection({ defects }: DefectsSectionProps) {
  return (
    <div className="mt-6 bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 p-6">
      <h3 className="text-sm font-semibold text-gray-900 dark:text-white mb-4">Defectos asociados ({defects.length})</h3>
      <div className="space-y-2">
        {defects.map((d) => (
          <div key={d.id} className="flex items-center gap-3 p-3 rounded-lg border border-gray-100 dark:border-gray-800">
            <Bug className="w-4 h-4 text-orange-500 shrink-0" />
            <span className="font-mono text-xs text-orange-600">{d.identificador}</span>
            <p className="flex-1 text-sm text-gray-900 dark:text-white truncate">{d.descripcion}</p>
            <span className={`px-2 py-0.5 rounded text-xs font-medium ${
              d.clasificacion === "alto" ? "bg-red-100 text-red-700" :
              d.clasificacion === "medio" ? "bg-yellow-100 text-yellow-700" : "bg-green-100 text-green-700"
            }`}>{d.clasificacion}</span>
            <span className="text-xs text-gray-500">{d.estado}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
