import { useState } from "react";

interface LessonForm {
  category: string;
  description: string;
  impact: string;
  recommendation: string;
}

interface LessonModalProps {
  onAddLesson: (lesson: LessonForm) => void;
  onClose: () => void;
}

export function LessonModal({ onAddLesson, onClose }: LessonModalProps) {
  const [lessonForm, setLessonForm] = useState<LessonForm>({
    category: "",
    description: "",
    impact: "",
    recommendation: "",
  });

  const handleAdd = () => {
    if (!lessonForm.category || !lessonForm.description) return;
    onAddLesson(lessonForm);
  };

  return (
    <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
      <div className="bg-white dark:bg-gray-900 rounded-xl shadow-2xl border border-gray-200 dark:border-gray-800 w-full max-w-lg">
        <div className="p-4 border-b border-gray-200 dark:border-gray-800">
          <h3 className="font-semibold text-gray-900 dark:text-white">Agregar lección aprendida</h3>
        </div>
        <div className="p-4 space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Categoría *</label>
            <input type="text" value={lessonForm.category} onChange={(e) => setLessonForm({ ...lessonForm, category: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white text-sm" placeholder="Ej: Proceso, Técnico, Comunicación" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Descripción *</label>
            <textarea rows={2} value={lessonForm.description} onChange={(e) => setLessonForm({ ...lessonForm, description: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white text-sm" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Impacto</label>
            <textarea rows={2} value={lessonForm.impact} onChange={(e) => setLessonForm({ ...lessonForm, impact: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white text-sm" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Recomendación</label>
            <textarea rows={2} value={lessonForm.recommendation} onChange={(e) => setLessonForm({ ...lessonForm, recommendation: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white text-sm" />
          </div>
        </div>
        <div className="p-4 border-t border-gray-200 dark:border-gray-800 flex justify-end gap-2">
          <button onClick={onClose}
            className="px-4 py-2 text-sm text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg">Cancelar</button>
          <button onClick={handleAdd}
            className="px-4 py-2 text-sm font-medium text-white bg-indigo-600 rounded-lg hover:bg-indigo-700">Guardar</button>
        </div>
      </div>
    </div>
  );
}
