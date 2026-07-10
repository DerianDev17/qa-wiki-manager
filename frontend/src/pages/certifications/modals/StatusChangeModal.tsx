import { ArrowRight, ChevronRight, Info } from "lucide-react";
import { STATUS_LABELS, STATUS_DESCRIPTIONS, STATUS_PHASE, PHASES, PHASE_COLORS, STATUS_COLORS } from "../constants";
import type { GtiCertificationStatus } from "@/types";

interface StatusChangeModalProps {
  currentStatus: GtiCertificationStatus;
  nextStatuses: GtiCertificationStatus[];
  onStatusChange: (status: GtiCertificationStatus) => void;
  onClose: () => void;
}

export function StatusChangeModal({ currentStatus, nextStatuses, onStatusChange, onClose }: StatusChangeModalProps) {
  const currentPhase = STATUS_PHASE[currentStatus];
  const phaseIndex = PHASES.indexOf(currentPhase.phase as typeof PHASES[number]);

  return (
    <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
      <div className="bg-white dark:bg-gray-900 rounded-xl shadow-2xl border border-gray-200 dark:border-gray-800 w-full max-w-lg">
        <div className="p-5 border-b border-gray-200 dark:border-gray-800">
          <h3 className="font-semibold text-gray-900 dark:text-white text-lg">Cambiar estado</h3>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
            Selecciona el siguiente estado de la certificación
          </p>
        </div>

        <div className="p-5 space-y-4">
          {/* Phase progress bar */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                Progreso — Fase {phaseIndex + 1} de {PHASES.length}
              </span>
              <span className="text-xs font-semibold text-gray-700 dark:text-gray-300">
                {currentPhase.phase}
              </span>
            </div>
            <div className="flex gap-1">
              {PHASES.map((phase, i) => (
                <div key={phase} className="flex-1 group relative">
                  <div
                    className={`h-1.5 rounded-full transition-all ${
                      i < phaseIndex
                        ? PHASE_COLORS[phase] || "bg-gray-400"
                        : i === phaseIndex
                        ? `${PHASE_COLORS[phase] || "bg-blue-500"} ring-2 ring-offset-1 ring-current`
                        : "bg-gray-200 dark:bg-gray-700"
                    }`}
                  />
                  <span className="absolute -bottom-5 left-1/2 -translate-x-1/2 text-[9px] text-gray-400 whitespace-nowrap hidden group-hover:block">
                    {phase}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Current status */}
          <div className="flex items-start gap-3 p-3 rounded-lg bg-gray-50 dark:bg-gray-800/50 border border-gray-200 dark:border-gray-700">
            <div className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${STATUS_COLORS[currentStatus]?.match(/bg-\w+-\d+/)?.[0] || "bg-gray-400"}`} />
            <div className="min-w-0">
              <p className="text-sm font-semibold text-gray-900 dark:text-white">
                Actual: {STATUS_LABELS[currentStatus]}
              </p>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                {STATUS_DESCRIPTIONS[currentStatus]}
              </p>
            </div>
          </div>

          {/* Next statuses */}
          <div>
            <div className="flex items-center gap-1.5 mb-3">
              <ArrowRight className="h-3.5 w-3.5 text-blue-500" />
              <span className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                Siguientes estados disponibles
              </span>
            </div>

            <div className="space-y-2">
              {nextStatuses.map((status, index) => {
                const phase = STATUS_PHASE[status];
                const isNewPhase = phase.phase !== currentPhase.phase;
                return (
                  <button
                    key={status}
                    onClick={() => onStatusChange(status)}
                    className="w-full text-left p-3 rounded-lg border border-gray-200 dark:border-gray-700 hover:border-blue-300 dark:hover:border-blue-700 hover:bg-blue-50/50 dark:hover:bg-blue-950/20 transition-all group"
                  >
                    <div className="flex items-start gap-3">
                      <div className="flex flex-col items-center shrink-0 pt-0.5">
                        <div className={`w-2.5 h-2.5 rounded-full ${PHASE_COLORS[phase.phase] || "bg-blue-500"}`} />
                        {isNewPhase && <span className="text-[9px] text-gray-400 mt-0.5 font-medium">{phase.phase}</span>}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-medium text-gray-900 dark:text-white group-hover:text-blue-600 dark:group-hover:text-blue-400">
                            {STATUS_LABELS[status]}
                          </span>
                          {isNewPhase && (
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 font-medium">
                              Nueva fase
                            </span>
                          )}
                          <ChevronRight className="h-3.5 w-3.5 text-gray-300 group-hover:text-blue-400 ml-auto shrink-0" />
                        </div>
                        <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                          {STATUS_DESCRIPTIONS[status]}
                        </p>
                      </div>
                    </div>
                  </button>
                );
              })}

              {nextStatuses.length === 0 && (
                <div className="flex items-start gap-2 p-3 rounded-lg bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900/30">
                  <Info className="h-4 w-4 text-amber-500 shrink-0 mt-0.5" />
                  <p className="text-sm text-amber-700 dark:text-amber-300">
                    Esta certificación está en un estado final. Usa el panel de "Cierre de certificación" para gestionar el resultado final.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="p-4 border-t border-gray-200 dark:border-gray-800 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg transition-colors"
          >
            Cancelar
          </button>
        </div>
      </div>
    </div>
  );
}
