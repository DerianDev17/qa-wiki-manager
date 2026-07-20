import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Check, Square, Trash2, Loader2, AlertTriangle, Globe, Lock } from "lucide-react";
import { api } from "@/services/api";
import { useToast } from "@/components/ui/Toast";
import { cn } from "@/utils/cn";
import type { Space } from "@/types";

function ManageSpacesList() {
  const queryClient = useQueryClient();
  const { addToast } = useToast();
  const navigate = useNavigate();
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [showConfirm, setShowConfirm] = useState(false);

  const { data: spaces, isLoading } = useQuery({
    queryKey: ["spaces"],
    queryFn: () => api.spaces.getAll(),
  });

  const bulkDeleteMutation = useMutation({
    mutationFn: (ids: number[]) => api.spaces.bulkDelete(ids),
    onSuccess: (result) => {
      queryClient.invalidateQueries({ queryKey: ["spaces"] });
      setSelected(new Set());
      setShowConfirm(false);
      addToast("success", "Espacios eliminados", `Se eliminaron ${result.deleted} espacio(s) correctamente`);
      if (result.not_found.length > 0) {
        addToast("warning", "Algunos no se encontraron", `IDs no encontrados: ${result.not_found.join(", ")}`);
      }
    },
    onError: () => {
      addToast("error", "Error", "No se pudieron eliminar los espacios");
      setShowConfirm(false);
    },
  });

  const toggleAll = () => {
    if (!spaces) return;
    if (selected.size === spaces.length) {
      setSelected(new Set());
    } else {
      setSelected(new Set(spaces.map(s => s.id)));
    }
  };

  const toggle = (id: number) => {
    const next = new Set(selected);
    if (next.has(id)) {
      next.delete(id);
    } else {
      next.add(id);
    }
    setSelected(next);
  };

  const handleBulkDelete = () => {
    if (selected.size === 0) return;
    bulkDeleteMutation.mutate(Array.from(selected));
  };

  return (
    <div className="mx-auto max-w-5xl overflow-y-auto p-4 sm:p-8">
      <div className="mb-6 flex items-start gap-3 sm:items-center sm:gap-4">
        <Link to="/" className="p-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg">
          <ArrowLeft className="w-5 h-5 text-gray-500" />
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Administrar Espacios</h1>
          <p className="text-gray-500 dark:text-gray-400 mt-1">Selecciona espacios para eliminarlos en lote</p>
        </div>
      </div>

      <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl">
        <div className="flex flex-col gap-3 border-b border-gray-200 p-4 dark:border-gray-800 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <button onClick={toggleAll} className="p-1 hover:bg-gray-100 dark:hover:bg-gray-800 rounded">
              {spaces && selected.size === spaces.length ? (
                <Check className="w-5 h-5 text-blue-600" />
              ) : (
                <Square className="w-5 h-5 text-gray-400" />
              )}
            </button>
            <span className="text-sm text-gray-500 dark:text-gray-400">
              {selected.size > 0 ? `${selected.size} de ${spaces?.length || 0} seleccionados` : `${spaces?.length || 0} espacios`}
            </span>
          </div>
          {selected.size > 0 && (
            <button
              onClick={() => setShowConfirm(true)}
              disabled={bulkDeleteMutation.isPending}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-sm text-white hover:bg-red-700 disabled:opacity-50 sm:w-auto"
            >
              {bulkDeleteMutation.isPending ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Trash2 className="w-4 h-4" />
              )}
              Eliminar seleccionados ({selected.size})
            </button>
          )}
        </div>

        {isLoading ? (
          <div className="p-12 text-center"><Loader2 className="w-6 h-6 animate-spin mx-auto text-gray-400" /></div>
        ) : spaces && spaces.length > 0 ? (
          <div className="divide-y divide-gray-100 dark:divide-gray-800">
            {spaces.map((space: Space) => (
              <div
                key={space.id}
                className={cn(
                  "flex items-center gap-3 p-4 hover:bg-gray-50 dark:hover:bg-gray-800/50 cursor-pointer",
                  selected.has(space.id) && "bg-blue-50 dark:bg-blue-900/10"
                )}
                onClick={() => toggle(space.id)}
              >
                <button onClick={(e) => { e.stopPropagation(); toggle(space.id); }} className="p-0.5">
                  {selected.has(space.id) ? (
                    <Check className="w-5 h-5 text-blue-600" />
                  ) : (
                    <Square className="w-5 h-5 text-gray-300 dark:text-gray-600" />
                  )}
                </button>
                <span className="text-lg">{space.icon || "📁"}</span>
                <div className="flex-1 min-w-0">
                  <div className="font-medium text-gray-900 dark:text-white truncate">{space.name}</div>
                  <div className="text-xs text-gray-400">key: {space.key}</div>
                </div>
                <div className="text-xs text-gray-400 text-right">
                  {space.is_public ? (
                    <span className="flex items-center gap-1"><Globe className="w-3 h-3" /> Público</span>
                  ) : (
                    <span className="flex items-center gap-1"><Lock className="w-3 h-3" /> Privado</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="p-12 text-center text-gray-500">
            <p>No hay espacios creados</p>
            <Link to="/spaces/new" className="text-blue-600 hover:underline text-sm mt-2 inline-block">
              Crear primer espacio
            </Link>
          </div>
        )}
      </div>

      {showConfirm && (
        <div className="fixed inset-0 bg-black/50 flex items-start justify-center z-50 pt-12 pb-12 overflow-y-auto">
          <div className="bg-white dark:bg-gray-900 rounded-xl p-6 max-w-md w-full mx-4 shadow-xl my-auto">
            <div className="flex items-center gap-3 mb-4">
              <div className="p-2 bg-red-100 dark:bg-red-900/30 rounded-full shrink-0">
                <AlertTriangle className="w-6 h-6 text-red-600" />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Eliminar espacios</h3>
                <p className="text-sm text-gray-500">Esta acción no se puede deshacer</p>
              </div>
            </div>
            <div className="mb-4 text-sm text-gray-600 dark:text-gray-400 overflow-y-auto max-h-60">
              <p>Se eliminarán los siguientes {selected.size} espacio(s) y todo su contenido (páginas, versiones, comentarios):</p>
              <ul className="mt-2 space-y-1">
                {spaces?.filter((s: Space) => selected.has(s.id)).map((s: Space) => (
                  <li key={s.id} className="flex items-center gap-2">
                    <span>{s.icon || "📁"}</span>
                    <span>{s.name}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="flex justify-end gap-3">
              <button
                onClick={() => setShowConfirm(false)}
                disabled={bulkDeleteMutation.isPending}
                className="px-4 py-2 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg"
              >
                Cancelar
              </button>
              <button
                onClick={handleBulkDelete}
                disabled={bulkDeleteMutation.isPending}
                className="flex items-center gap-2 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-50"
              >
                {bulkDeleteMutation.isPending ? (
                  <><Loader2 className="w-4 h-4 animate-spin" />Eliminando...</>
                ) : (
                  <><Trash2 className="w-4 h-4" />Eliminar espacios</>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export { ManageSpacesList };
