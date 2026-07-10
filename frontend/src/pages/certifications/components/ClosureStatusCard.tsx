import { AlertTriangle, CheckCircle2, ClipboardCheck, XCircle } from "lucide-react";
import type { GtiClosureReadiness } from "@/utils/certificationClosure";

interface ClosureStatusCardProps {
  readiness: GtiClosureReadiness;
  canStartClosure: boolean;
  onStartClosure: () => void;
}

export function ClosureStatusCard({ readiness, canStartClosure, onStartClosure }: ClosureStatusCardProps) {
  const Icon = readiness.ready ? CheckCircle2 : XCircle;
  const tone = readiness.ready
    ? "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/30 dark:text-emerald-300"
    : "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-300";

  return (
    <section className="mb-6 rounded-lg border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="min-w-0 flex-1">
          <div className={`mb-3 inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-sm font-semibold ${tone}`}>
            <Icon className="h-4 w-4" />
            {readiness.ready ? "Lista para cierre" : "No lista para cierre"}
          </div>
          <div className="flex items-center gap-3">
            <div className="h-2 flex-1 overflow-hidden rounded-full bg-gray-200 dark:bg-gray-800">
              <div
                className={`h-full rounded-full ${readiness.ready ? "bg-emerald-500" : "bg-amber-500"}`}
                style={{ width: `${readiness.progress}%` }}
              />
            </div>
            <span className="w-12 text-right text-sm font-semibold text-gray-700 dark:text-gray-200">
              {readiness.progress}%
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={onStartClosure}
          disabled={!canStartClosure}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-gray-900 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-gray-800 disabled:cursor-not-allowed disabled:bg-gray-300 disabled:text-gray-500 dark:bg-white dark:text-gray-950 dark:hover:bg-gray-200 dark:disabled:bg-gray-800 dark:disabled:text-gray-500"
        >
          <ClipboardCheck className="h-4 w-4" />
          Cerrar certificacion
        </button>
      </div>

      {(readiness.blockers.length > 0 || readiness.warnings.length > 0) && (
        <div className="mt-4 grid gap-3 md:grid-cols-2">
          {readiness.blockers.length > 0 && (
            <div>
              <h3 className="mb-2 flex items-center gap-1.5 text-sm font-semibold text-gray-900 dark:text-white">
                <XCircle className="h-4 w-4 text-red-500" />
                Pendientes accionables
              </h3>
              <ul className="space-y-1.5 text-sm text-gray-600 dark:text-gray-300">
                {readiness.blockers.map((blocker) => (
                  <li key={blocker} className="leading-5">{blocker}</li>
                ))}
              </ul>
            </div>
          )}

          {readiness.warnings.length > 0 && (
            <div>
              <h3 className="mb-2 flex items-center gap-1.5 text-sm font-semibold text-gray-900 dark:text-white">
                <AlertTriangle className="h-4 w-4 text-amber-500" />
                Advertencias
              </h3>
              <ul className="space-y-1.5 text-sm text-gray-600 dark:text-gray-300">
                {readiness.warnings.map((warning) => (
                  <li key={warning} className="leading-5">{warning}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
