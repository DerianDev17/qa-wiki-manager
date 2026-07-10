import { useState } from "react";
import { AlertTriangle, CheckCircle2, Lock, XCircle } from "lucide-react";
import type { GtiClosureOutcome, GtiClosureReadiness } from "@/utils/certificationClosure";

interface CloseCertificationModalProps {
  readiness: GtiClosureReadiness;
  currentUserName: string;
  error?: string;
  onConfirm: (data: { outcome: GtiClosureOutcome; observation: string; closedBy: string }) => Promise<void>;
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
  onClose,
}: CloseCertificationModalProps) {
  const [outcome, setOutcome] = useState<GtiClosureOutcome>(readiness.ready ? "certificada" : "no_certificada");
  const [observation, setObservation] = useState("");
  const [acceptedWarnings, setAcceptedWarnings] = useState(readiness.warnings.length === 0);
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
      await onConfirm({ outcome, observation, closedBy: currentUserName });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="w-full max-w-xl rounded-xl border border-gray-200 bg-white shadow-2xl dark:border-gray-800 dark:bg-gray-900">
        <div className="border-b border-gray-200 p-4 dark:border-gray-800">
          <h3 className="font-semibold text-gray-900 dark:text-white">Cerrar certificacion</h3>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Selecciona el resultado final y deja trazabilidad para auditoria.
          </p>
        </div>

        <div className="space-y-4 p-4">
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
