import { useState } from "react";
import { AlertTriangle, Loader2, RefreshCw, WifiOff, X } from "lucide-react";
import { useGtiStore } from "@/store/gtiStore";
import { cn } from "@/utils/cn";
import { useRealtime } from "@/context/RealtimeContext";

export function SyncStatus() {
  const syncErrors = useGtiStore((s) => s.syncErrors);
  const retrySync = useGtiStore((s) => s.retrySync);
  const clearSyncErrors = useGtiStore((s) => s.clearSyncErrors);
  const { status } = useRealtime();
  const [retrying, setRetrying] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  if (syncErrors.length === 0) {
    if (status === "connecting") {
      return (
        <div className="fixed bottom-4 right-4 z-50 flex items-center gap-2 rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-xs font-medium text-blue-700 shadow-lg dark:border-blue-800 dark:bg-blue-950/70 dark:text-blue-300">
          <Loader2 className="h-3.5 w-3.5 animate-spin" />
          Conectando sincronizacion en tiempo real
        </div>
      );
    }
    if (status === "offline") {
      return (
        <div className="fixed bottom-4 right-4 z-50 flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700 shadow-lg dark:border-rose-800 dark:bg-rose-950/70 dark:text-rose-300">
          <WifiOff className="h-3.5 w-3.5" />
          Sin conexion en tiempo real; reintentando
        </div>
      );
    }
    return null;
  }

  if (dismissed) return null;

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
