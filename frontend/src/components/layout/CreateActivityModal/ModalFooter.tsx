import type { FormData } from "./constants";

interface ModalFooterProps {
  form: {
    crearOtra: boolean;
  };
  update: (field: keyof FormData, value: any) => void;
  onCancel: () => void;
  onSubmit: () => void;
}

export function ModalFooter({ form, update, onCancel, onSubmit }: ModalFooterProps) {
  return (
    <div className="flex items-center justify-between px-6 py-4 border-t border-gray-200 dark:border-gray-800 shrink-0 bg-gray-50 dark:bg-gray-900 rounded-b-xl">
      <label className="flex items-center gap-2 cursor-pointer">
        <input
          type="checkbox"
          checked={form.crearOtra}
          onChange={(e) => update("crearOtra", e.target.checked)}
          className="w-4 h-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
        />
        <span className="text-sm text-gray-600 dark:text-gray-400">
          Crear otra
        </span>
      </label>
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onCancel}
          className="px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg transition-colors"
        >
          Cancelar
        </button>
        <button
          type="button"
          onClick={onSubmit}
          className="px-5 py-2 text-sm font-medium bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
        >
          Crear
        </button>
      </div>
    </div>
  );
}
