import { useState } from "react";
import { AlertTriangle, RefreshCw, X } from "lucide-react";
import { useGtiStore } from "@/store/gtiStore";
import { cn } from "@/utils/cn";

export function SyncStatus() {
  const syncErrors = useGtiStore((s) => s.syncErrors);
  const retrySync = useGtiStore((s) => s.retrySync);
  const clearSyncErrors = useGtiStore((s) => s.clearSyncErrors);
  const [retrying, setRetrying] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  if (syncErrors.length === 0 || dismissed) return null;

  const handleRetry = async () => {
    setRetrying(true);
    await retrySync();
    setRetrying(false);
  };

  return (
    <div className={cn(
      "fixed bottom-4 right-4 z-50 max-w-sm rounded-lg border shadow-lg p-3",
      "bg-amber-50 border-amber-200 dark:bg-amber-950/50 dark:border-amber-800"
    )}>
      <div className="flex items-start gap-2">
        <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 mt-0.5 shrink-0" />
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium text-amber-800 dark:text-amber-200">
            Error de sincronización
          </p>
          <p className="text-xs text-amber-600 dark:text-amber-400 mt-0.5">
            {syncErrors.length} cambio{syncErrors.length > 1 ? "s" : ""} no se sincronizó con el servidor
          </p>
          <div className="flex items-center gap-2 mt-2">
            <button
              onClick={handleRetry}
              disabled={retrying}
              className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium text-amber-800 bg-amber-100 hover:bg-amber-200 dark:text-amber-200 dark:bg-amber-900 dark:hover:bg-amber-800 rounded transition-colors disabled:opacity-50"
            >
              <RefreshCw className={cn("w-3 h-3", retrying && "animate-spin")} />
              Reintentar
            </button>
            <button
              onClick={() => setDismissed(true)}
              className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium text-amber-600 hover:text-amber-800 dark:text-amber-400 dark:hover:text-amber-200 transition-colors"
            >
              <X className="w-3 h-3" />
              Cerrar
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
