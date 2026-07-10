import { AlertTriangle, Trash2, Loader2 } from "lucide-react";

function DeleteConfirmModal({
  spaceName,
  spaceKey,
  isDeleting,
  onConfirm,
  onCancel,
}: {
  spaceName: string;
  spaceKey: string;
  isDeleting: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white dark:bg-gray-900 rounded-xl shadow-xl w-full max-w-md p-6">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-full bg-red-100 dark:bg-red-900/20 flex items-center justify-center">
            <AlertTriangle className="w-5 h-5 text-red-600 dark:text-red-400" />
          </div>
          <div>
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
              Eliminar espacio
            </h3>
            <p className="text-sm text-gray-500 dark:text-gray-400">
              Esta acción no se puede deshacer
            </p>
          </div>
        </div>

        <p className="text-sm text-gray-600 dark:text-gray-400 mb-6">
          Se eliminará <strong>{spaceName}</strong> ({spaceKey}) y todo su contenido:
          páginas, versiones, comentarios, certificaciones, casos de prueba, tareas y evidencias.
        </p>

        <div className="flex justify-end gap-3">
          <button
            onClick={onCancel}
            className="px-4 py-2 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg"
          >
            Cancelar
          </button>
          <button
            onClick={onConfirm}
            disabled={isDeleting}
            className="flex items-center gap-2 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-50"
          >
            {isDeleting ? (
              <><Loader2 className="w-4 h-4 animate-spin" />Eliminando...</>
            ) : (
              <><Trash2 className="w-4 h-4" />Eliminar espacio</>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

export { DeleteConfirmModal };
