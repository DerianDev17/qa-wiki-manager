import { useState } from "react";
import { AlertTriangle, Archive, CheckCircle2, Lock, XCircle } from "lucide-react";
import type { GtiClosureOutcome, GtiClosureReadiness } from "@/utils/certificationClosure";

interface CloseCertificationModalProps {
  readiness: GtiClosureReadiness;
  currentUserName: string;
  error?: string;
  onConfirm: (data: {
    outcome: GtiClosureOutcome;
    observation: string;
    closedBy: string;
    exportPackage: boolean;
  }) => Promise<void>;
  onExport: () => Promise<void>;
  onClose: () => void;
}

const outcomes: Array<{
  value: GtiClosureOutcome;
  label: string;
  description: string;
}> = [
  {
    value: "certificada",
    label: "Certificada",
    description: "Pruebas aceptadas sin bloqueadores de cierre.",
  },
  {
    value: "no_certificada",
    label: "No certificada",
    description: "Cierre negativo con justificacion obligatoria.",
  },
  {
    value: "cerrada",
    label: "Cerrar sin certificar",
    description: "Cierre administrativo posterior al analisis QA.",
  },
];

export function CloseCertificationModal({
  readiness,
  currentUserName,
  error,
  onConfirm,
  onExport,
  onClose,
}: CloseCertificationModalProps) {
  const [outcome, setOutcome] = useState<GtiClosureOutcome>(readiness.ready ? "certificada" : "no_certificada");
  const [observation, setObservation] = useState("");
  const [acceptedWarnings, setAcceptedWarnings] = useState(readiness.warnings.length === 0);
  const [exportPackage, setExportPackage] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState("");
  const [exported, setExported] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const requiresObservation = outcome === "no_certificada";
  const blockedFinalReadyState = outcome !== "no_certificada" && !readiness.ready;
  const canSubmit = !blockedFinalReadyState
    && (!requiresObservation || observation.trim().length > 0)
    && acceptedWarnings
    && !submitting;

  const handleSubmit = async () => {
    if (!canSubmit) return;
    setSubmitting(true);
    try {
      await onConfirm({ outcome, observation, closedBy: currentUserName, exportPackage });
    } finally {
      setSubmitting(false);
    }
  };

  const handleExportNow = async () => {
    setExporting(true);
    setExportError("");
    setExported(false);
    try {
      await onExport();
      setExported(true);
    } catch (exportFailure) {
      setExportError(exportFailure instanceof Error ? exportFailure.message : "No se pudo exportar el expediente.");
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="flex max-h-[calc(100vh-2rem)] w-full max-w-xl flex-col rounded-xl border border-gray-200 bg-white shadow-2xl dark:border-gray-800 dark:bg-gray-900">
        <div className="border-b border-gray-200 p-4 dark:border-gray-800">
          <h3 className="font-semibold text-gray-900 dark:text-white">Cerrar certificacion</h3>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Selecciona el resultado final y deja trazabilidad para auditoria.
          </p>
        </div>

        <div className="space-y-4 overflow-y-auto p-4">
          <div className="grid gap-2">
            {outcomes.map((item) => {
              const disabled = item.value !== "no_certificada" && !readiness.ready;
              const selected = outcome === item.value;
              return (
                <button
                  key={item.value}
                  type="button"
                  disabled={disabled}
                  onClick={() => setOutcome(item.value)}
                  className={`w-full rounded-lg border p-3 text-left transition-colors ${
                    selected
                      ? "border-blue-500 bg-blue-50 dark:border-blue-500 dark:bg-blue-950/30"
                      : "border-gray-200 hover:bg-gray-50 dark:border-gray-800 dark:hover:bg-gray-800"
                  } disabled:cursor-not-allowed disabled:opacity-55`}
                >
                  <div className="flex items-start gap-2">
                    {selected ? (
                      <CheckCircle2 className="mt-0.5 h-4 w-4 text-blue-600" />
                    ) : disabled ? (
                      <Lock className="mt-0.5 h-4 w-4 text-gray-400" />
                    ) : (
                      <span className="mt-1 h-3.5 w-3.5 rounded-full border border-gray-300" />
                    )}
                    <div>
                      <p className="text-sm font-semibold text-gray-900 dark:text-white">{item.label}</p>
                      <p className="text-sm text-gray-500 dark:text-gray-400">{item.description}</p>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          <label className="block">
            <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
              Observacion {requiresObservation && <span className="text-red-500">*</span>}
            </span>
            <textarea
              value={observation}
              onChange={(event) => setObservation(event.target.value)}
              rows={4}
              className="mt-1 w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-gray-800 dark:bg-gray-950 dark:text-white"
              placeholder="Resume la decision final de la administradora QA."
            />
          </label>

          <div className="rounded-xl border border-sky-200 bg-sky-50/70 p-3.5 dark:border-sky-900/60 dark:bg-sky-950/25">
            <label className="group flex cursor-pointer items-start gap-3">
              <input
                type="checkbox"
                checked={exportPackage}
                onChange={(event) => setExportPackage(event.target.checked)}
                className="mt-1 h-4 w-4 rounded border-sky-300 text-sky-600 focus:ring-sky-500"
              />
              <span className="min-w-0 flex-1">
                <span className="flex flex-wrap items-center gap-2 text-sm font-semibold text-gray-900 dark:text-white">
                  <Archive className="h-4 w-4 text-sky-600 dark:text-sky-400" />
                  Exportar expediente completo
                  <span className="rounded bg-white px-1.5 py-0.5 font-mono text-[10px] font-bold tracking-wide text-sky-700 shadow-sm dark:bg-gray-900 dark:text-sky-300">ZIP</span>
                </span>
                <span className="mt-1 block text-sm leading-5 text-gray-600 dark:text-gray-300">
                  Después del cierre se descargará una carpeta con un Word de evidencia por cada caso, además del resumen, defectos y trazabilidad.
                </span>
                <span className="mt-1 block text-xs font-medium text-sky-700 dark:text-sky-300">
                  Es una copia de solo lectura: no modifica ni elimina información.
                </span>
              </span>
            </label>
            <div className="mt-3 flex flex-col gap-2 border-t border-sky-200 pt-3 dark:border-sky-900/60 sm:flex-row sm:items-center sm:justify-between">
              <span className={`text-xs ${exportError ? "text-red-600 dark:text-red-300" : exported ? "text-emerald-700 dark:text-emerald-300" : "text-gray-500 dark:text-gray-400"}`}>
                {exportError || (exported ? "Copia descargada. El estado no cambió." : "También puedes obtener una copia antes de cerrar.")}
              </span>
              <button
                type="button"
                disabled={exporting || submitting}
                onClick={handleExportNow}
                className="shrink-0 rounded-lg border border-sky-300 bg-white px-3 py-1.5 text-xs font-semibold text-sky-700 transition-colors hover:bg-sky-100 disabled:cursor-wait disabled:opacity-60 dark:border-sky-800 dark:bg-gray-900 dark:text-sky-300 dark:hover:bg-sky-950/60"
              >
                {exporting ? "Preparando ZIP…" : "Descargar copia ahora"}
              </button>
            </div>
          </div>

          {readiness.warnings.length > 0 && (
            <label className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-200">
              <input
                type="checkbox"
                checked={acceptedWarnings}
                onChange={(event) => setAcceptedWarnings(event.target.checked)}
                className="mt-1"
              />
              <span>
                Confirmo cierre con defectos pendientes asociados a casos deseables.
              </span>
            </label>
          )}

          {blockedFinalReadyState && (
            <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-900/60 dark:bg-red-950/30 dark:text-red-200">
              <XCircle className="mt-0.5 h-4 w-4" />
              Para certificar o cerrar administrativamente primero deben resolverse los bloqueadores.
            </div>
          )}

          {error && (
            <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-900/60 dark:bg-red-950/30 dark:text-red-200">
              <AlertTriangle className="mt-0.5 h-4 w-4" />
              {error}
            </div>
          )}
        </div>

        <div className="flex justify-end gap-2 border-t border-gray-200 p-4 dark:border-gray-800">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg px-4 py-2 text-sm text-gray-600 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-800"
          >
            Cancelar
          </button>
          <button
            type="button"
            disabled={!canSubmit}
            onClick={handleSubmit}
            className="rounded-lg bg-gray-900 px-4 py-2 text-sm font-semibold text-white hover:bg-gray-800 disabled:cursor-not-allowed disabled:bg-gray-300 disabled:text-gray-500 dark:bg-white dark:text-gray-950 dark:hover:bg-gray-200 dark:disabled:bg-gray-800 dark:disabled:text-gray-500"
          >
            {submitting ? "Cerrando..." : "Confirmar cierre"}
          </button>
        </div>
      </div>
    </div>
  );
}
