import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Clock, Square, Loader2, AlertTriangle } from "lucide-react";
import { api } from "@/services/api";

import { formatDuration } from "@/utils/formatDuration";

export function FloatingTimer() {
  const queryClient = useQueryClient();
  const [elapsed, setElapsed] = useState(0);
  const [showStopConfirm, setShowStopConfirm] = useState(false);

  const { data: currentTimer } = useQuery({
    queryKey: ["current-timer"],
    queryFn: () => api.timeEntries.getCurrent().catch(() => null),
    refetchInterval: (query: any) => {
      const data = query.state.data;
      return data?.is_running ? 5000 : false;
    },
  });

  useEffect(() => {
    if (currentTimer?.is_running) {
      const start = new Date(currentTimer.start_time + "Z").getTime();
      const update = () => setElapsed(Math.floor((Date.now() - start) / 1000));
      update();
      const interval = setInterval(update, 1000);
      return () => clearInterval(interval);
    } else {
      setElapsed(0);
    }
  }, [currentTimer]);

  const stopMutation = useMutation({
    mutationFn: () => api.timeEntries.stopTimer(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["current-timer"] });
      queryClient.invalidateQueries({ queryKey: ["time-entries"] });
      setShowStopConfirm(false);
    },
    onError: () => {
      setShowStopConfirm(false);
    },
  });

  if (!currentTimer?.is_running) return null;

  const certName = currentTimer?.gti_certification_name;
  const timerDesc = currentTimer?.description;

  return (
    <>
      <div className="fixed bottom-4 right-4 z-40 flex items-center gap-3 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl px-4 py-3 shadow-lg shadow-black/10">
        <div className="flex items-center gap-2 min-w-0">
          <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse shrink-0" />
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="font-mono text-sm font-bold text-green-600 dark:text-green-400">
                {formatDuration(elapsed)}
              </span>
              {timerDesc && (
                <span className="text-xs text-gray-500 truncate max-w-[120px]">{timerDesc}</span>
              )}
            </div>
            {certName && (
              <div className="text-xs text-blue-600 dark:text-blue-400 truncate max-w-[180px]">{certName}</div>
            )}
          </div>
        </div>
        <button
          onClick={() => setShowStopConfirm(true)}
          disabled={stopMutation.isPending}
          className="flex items-center gap-1 px-3 py-1.5 text-xs bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-50 shrink-0"
        >
          {stopMutation.isPending ? <Loader2 className="w-3 h-3 animate-spin" /> : <Square className="w-3 h-3" />}
          Detener
        </button>
      </div>

      {showStopConfirm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-gray-900 rounded-xl p-6 max-w-sm w-full mx-4 shadow-xl">
            <div className="flex items-center gap-3 mb-4">
              <div className="p-2 bg-yellow-100 dark:bg-yellow-900/30 rounded-full shrink-0">
                <AlertTriangle className="w-6 h-6 text-yellow-600" />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Detener timer</h3>
                <p className="text-sm text-gray-500">¿Estás seguro de detener el timer?</p>
              </div>
            </div>
            <div className="mb-4 text-sm text-gray-600 dark:text-gray-400 space-y-1">
              {timerDesc && <p><span className="font-medium">Descripción:</span> {timerDesc}</p>}
              <p><span className="font-medium">Tiempo:</span> {formatDuration(elapsed)}</p>
              {certName && <p><span className="font-medium">Proyecto:</span> {certName}</p>}
              <p className="text-xs text-gray-400 mt-2">El registro se guardará en el proyecto asociado.</p>
            </div>
            <div className="flex justify-end gap-3">
              <button
                onClick={() => setShowStopConfirm(false)}
                disabled={stopMutation.isPending}
                className="px-4 py-2 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg"
              >
                Cancelar
              </button>
              <button
                onClick={() => stopMutation.mutate()}
                disabled={stopMutation.isPending}
                className="flex items-center gap-2 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-50"
              >
                {stopMutation.isPending ? (
                  <><Loader2 className="w-4 h-4 animate-spin" />Deteniendo...</>
                ) : (
                  <><Square className="w-4 h-4" />Detener y guardar</>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
