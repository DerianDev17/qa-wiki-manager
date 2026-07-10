import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Play, Square, Clock, Loader2, AlertTriangle } from "lucide-react";
import { api } from "@/services/api";
import { formatDuration } from "@/utils/formatDuration";
import type { TimerStart } from "@/types";

interface TimeTrackerWidgetProps {
  gtiCertificationId?: number;
  compact?: boolean;
}

export function TimeTrackerWidget({
  gtiCertificationId,
  compact = false,
}: TimeTrackerWidgetProps) {
  const queryClient = useQueryClient();
  const [description, setDescription] = useState("");
  const [elapsed, setElapsed] = useState(0);
  const [showStopConfirm, setShowStopConfirm] = useState(false);

  const { data: currentTimer, isLoading: timerLoading } = useQuery({
    queryKey: ["current-timer"],
    queryFn: () => api.timeEntries.getCurrent(),
    refetchInterval: (query) => {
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

  const startMutation = useMutation({
    mutationFn: (data: TimerStart) => api.timeEntries.startTimer(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["current-timer"] });
      queryClient.invalidateQueries({ queryKey: ["time-entries"] });
      setDescription("");
    },
  });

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

  const isRunning = currentTimer?.is_running ?? false;
  const isOwnTimer = isRunning && (!gtiCertificationId || currentTimer?.gti_certification_id === gtiCertificationId);

  const handleStart = () => {
    const data: TimerStart = {};
    if (gtiCertificationId) data.gti_certification_id = gtiCertificationId;
    if (description) data.description = description;
    startMutation.mutate(data);
  };

  const handleStop = () => {
    setShowStopConfirm(true);
  };

  const confirmStop = () => {
    stopMutation.mutate();
  };

  const certName = currentTimer?.gti_certification_name;
  const timerDesc = currentTimer?.description;

  if (compact) {
    return (
      <>
        <div className="flex items-center gap-2">
          {isRunning ? (
            <>
              <Clock className="w-4 h-4 text-green-500 animate-pulse" />
              {certName && (
                <span className="text-xs text-blue-600 dark:text-blue-400 truncate max-w-[120px]">{certName}</span>
              )}
              <span className="text-sm font-mono text-green-600 dark:text-green-400">
                {formatDuration(elapsed)}
              </span>
              {isOwnTimer && (
                <button
                  onClick={handleStop}
                  disabled={stopMutation.isPending}
                  className="p-1 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded"
                  title="Detener timer"
                >
                  {stopMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Square className="w-4 h-4" />}
                </button>
              )}
            </>
          ) : (
            <>
              <input
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="¿Qué estás haciendo?"
                className="w-32 px-2 py-1 text-xs border border-gray-300 dark:border-gray-700 rounded bg-white dark:bg-gray-800 text-gray-900 dark:text-white placeholder-gray-400"
              />
              <button
                onClick={handleStart}
                disabled={startMutation.isPending}
                className="flex items-center gap-1 px-2 py-1 text-xs bg-green-600 text-white rounded hover:bg-green-700 disabled:opacity-50 shrink-0"
              >
                {startMutation.isPending ? <Loader2 className="w-3 h-3 animate-spin" /> : <Play className="w-3 h-3" />}
                Iniciar
              </button>
            </>
          )}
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
                  onClick={confirmStop}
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

  return (
    <>
      <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-4">
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-semibold text-gray-900 dark:text-white flex items-center gap-2">
            <Clock className="w-4 h-4" />
            Control de Tiempo
          </h3>
          {isRunning && (
            <span className="flex items-center gap-1 text-xs text-green-600 dark:text-green-400">
              <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
              Timer activo
            </span>
          )}
        </div>

        {isRunning ? (
          <div className="space-y-3">
            <div className="text-center">
              <div className="text-3xl font-mono font-bold text-gray-900 dark:text-white">
                {formatDuration(elapsed)}
              </div>
              {timerDesc && (
                <div className="text-sm text-gray-500 mt-1">{timerDesc}</div>
              )}
              {certName && (
                <div className="text-xs text-blue-600 dark:text-blue-400 mt-1">{certName}</div>
              )}
            </div>
            <button
              onClick={handleStop}
              disabled={stopMutation.isPending}
              className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-50"
            >
              {stopMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Square className="w-4 h-4" />}
              Detener timer
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="¿Qué estás haciendo?"
              className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
            />
            <button
              onClick={handleStart}
              disabled={startMutation.isPending}
              className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50"
            >
              {startMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />}
              Iniciar timer
            </button>
          </div>
        )}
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
                onClick={confirmStop}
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
