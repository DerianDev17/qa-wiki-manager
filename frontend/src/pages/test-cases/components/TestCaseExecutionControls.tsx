import {
  Ban,
  Bug,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Pencil,
  Save,
} from "lucide-react";

interface SequenceHeaderProps {
  position: number;
  total: number;
  finished: number;
  progressPercent: number;
  hasPrevious: boolean;
  hasNext: boolean;
  onPrevious: () => void;
  onNext: () => void;
}

export function TestCaseSequenceHeader({
  position,
  total,
  finished,
  progressPercent,
  hasPrevious,
  hasNext,
  onPrevious,
  onNext,
}: SequenceHeaderProps) {
  return (
    <section className="mb-5 overflow-hidden rounded-2xl border border-blue-200/80 bg-white shadow-sm dark:border-blue-900/70 dark:bg-gray-900">
      <div className="flex flex-col gap-4 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            aria-label="Caso anterior"
            title="Caso anterior (Alt + flecha izquierda)"
            disabled={!hasPrevious}
            onClick={onPrevious}
            className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-gray-200 text-gray-600 transition hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700 disabled:cursor-not-allowed disabled:opacity-35 dark:border-gray-700 dark:text-gray-300 dark:hover:border-blue-800 dark:hover:bg-blue-950/40"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-blue-600 dark:text-blue-400">
              Ejecución secuencial
            </p>
            <p className="mt-0.5 text-base font-semibold text-gray-950 dark:text-white">
              Caso {position} de {total}
            </p>
          </div>
          <button
            type="button"
            aria-label="Caso siguiente"
            title="Caso siguiente (Alt + flecha derecha)"
            disabled={!hasNext}
            onClick={onNext}
            className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-gray-200 text-gray-600 transition hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700 disabled:cursor-not-allowed disabled:opacity-35 dark:border-gray-700 dark:text-gray-300 dark:hover:border-blue-800 dark:hover:bg-blue-950/40"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        </div>

        <div className="w-full sm:max-w-xs">
          <div className="mb-1.5 flex items-center justify-between text-xs">
            <span className="font-medium text-gray-600 dark:text-gray-300">{finished} finalizados</span>
            <span className="font-semibold tabular-nums text-blue-700 dark:text-blue-300">{progressPercent}%</span>
          </div>
          <div
            role="progressbar"
            aria-label="Progreso de casos"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={progressPercent}
            className="h-2 overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800"
          >
            <div
              className="h-full rounded-full bg-blue-600 transition-[width] duration-300"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>
      </div>
    </section>
  );
}

interface SequenceActionsProps {
  editing: boolean;
  busy: boolean;
  onEdit: () => void;
  onSave: () => void;
  onNoApply: () => void;
  onFail: () => void;
  onComplete: () => void;
}

export function TestCaseSequenceActions({
  editing,
  busy,
  onEdit,
  onSave,
  onNoApply,
  onFail,
  onComplete,
}: SequenceActionsProps) {
  return (
    <section
      aria-label="Acciones de ejecución"
      aria-busy={busy}
      className="sticky bottom-3 z-20 mt-5 rounded-2xl border border-gray-200 bg-white/95 p-3 shadow-[0_14px_35px_rgba(15,23,42,0.14)] backdrop-blur dark:border-gray-700 dark:bg-gray-900/95"
    >
      <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
        <div className="min-w-0 px-1">
          <p className="text-sm font-semibold text-gray-900 dark:text-white">Resultado del caso</p>
          <p className="text-xs text-gray-500 dark:text-gray-400">
            Se guarda antes de avanzar. <span className="hidden sm:inline">Ctrl + Enter completa el caso.</span>
          </p>
        </div>

        <div className="grid w-full grid-cols-1 gap-2 sm:grid-cols-2 xl:flex xl:w-auto">
          <button
            type="button"
            disabled={busy}
            onClick={editing ? onSave : onEdit}
            className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-gray-200 px-3.5 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-50 disabled:cursor-wait disabled:opacity-60 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-800"
          >
            {editing ? <Save className="h-4 w-4" /> : <Pencil className="h-4 w-4" />}
            {editing ? "Guardar sin avanzar" : "Editar evidencia"}
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={onNoApply}
            className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-violet-200 bg-violet-50 px-3.5 py-2 text-sm font-semibold text-violet-700 transition hover:bg-violet-100 disabled:cursor-wait disabled:opacity-60 dark:border-violet-900 dark:bg-violet-950/30 dark:text-violet-300"
          >
            <Ban className="h-4 w-4" /> No aplica y siguiente
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={onFail}
            className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-orange-200 bg-orange-50 px-3.5 py-2 text-sm font-semibold text-orange-700 transition hover:bg-orange-100 disabled:cursor-wait disabled:opacity-60 dark:border-orange-900 dark:bg-orange-950/30 dark:text-orange-300"
          >
            <Bug className="h-4 w-4" /> Falló / Crear defecto
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={onComplete}
            className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl bg-green-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-green-700 disabled:cursor-wait disabled:opacity-60"
          >
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
            Completo y siguiente
          </button>
        </div>
      </div>
    </section>
  );
}
