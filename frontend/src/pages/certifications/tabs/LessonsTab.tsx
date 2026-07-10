import { BookOpen } from "lucide-react";
import { formatDate } from "../helpers";
import type { GtiLessonLearned } from "@/types";

interface LessonsTabProps {
  lecciones: GtiLessonLearned[];
  onAddLesson: () => void;
}

export function LessonsTab({ lecciones, onAddLesson }: LessonsTabProps) {
  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-semibold text-gray-900 dark:text-white">Lecciones aprendidas</h3>
        <button onClick={onAddLesson}
          className="flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-indigo-600 bg-indigo-50 dark:bg-indigo-900/20 rounded-lg hover:bg-indigo-100 dark:hover:bg-indigo-900/30 transition-colors">
          Agregar lección
        </button>
      </div>
      {lecciones.length === 0 ? (
        <div className="text-center py-8 text-gray-500 dark:text-gray-400">
          <BookOpen className="w-8 h-8 mx-auto mb-2 opacity-40" />
          <p className="text-sm">No hay lecciones aprendidas registradas</p>
        </div>
      ) : (
        <div className="space-y-3">
          {lecciones.map((l) => (
            <div key={l.id} className="p-4 rounded-lg border border-gray-200 dark:border-gray-700">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium text-gray-900 dark:text-white">{l.category}</span>
                <span className="text-xs text-gray-500">{formatDate(l.date)} por {l.author}</span>
              </div>
              <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">{l.description}</p>
              {l.impact && <p className="text-sm text-gray-500 mb-1"><span className="font-medium">Impacto:</span> {l.impact}</p>}
              {l.recommendation && <p className="text-sm text-gray-500"><span className="font-medium">Recomendación:</span> {l.recommendation}</p>}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
