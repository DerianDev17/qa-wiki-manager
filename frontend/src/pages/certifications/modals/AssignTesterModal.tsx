import { useMemo, useState } from "react";
import { AlertCircle, Loader2, Search, UserRoundCheck, X } from "lucide-react";
import type { GtiAssignableTester } from "@/types";
import { TesterSelectionList } from "../components/TesterSelectionList";

interface AssignTesterModalProps {
  testers: GtiAssignableTester[];
  currentTesterIds: number[];
  loading: boolean;
  loadError: string;
  onRetry: () => void;
  onAssign: (testerUserIds: number[]) => Promise<void>;
  onClose: () => void;
}

export function AssignTesterModal({
  testers,
  currentTesterIds,
  loading,
  loadError,
  onRetry,
  onAssign,
  onClose,
}: AssignTesterModalProps) {
  const [selectedIds, setSelectedIds] = useState<number[]>(currentTesterIds);
  const [search, setSearch] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");

  const filteredTesters = useMemo(() => {
    const query = search.trim().toLocaleLowerCase("es");
    if (!query) return testers;
    return testers.filter((tester) =>
      [tester.nombre, tester.username, tester.email]
        .some((value) => value.toLocaleLowerCase("es").includes(query)),
    );
  }, [search, testers]);

  const handleAssign = async () => {
    if (selectedIds.length === 0) return;
    try {
      setSubmitting(true);
      setSubmitError("");
      await onAssign(selectedIds);
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : "No se pudo guardar la asignación.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/50 p-0 backdrop-blur-[1px] sm:items-center sm:p-4">
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="assign-tester-title"
        className="flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-slate-900 sm:max-w-lg sm:rounded-2xl"
      >
        <header className="flex items-start justify-between gap-4 border-b border-slate-200 px-5 py-4 dark:border-slate-800">
          <div className="flex min-w-0 gap-3">
            <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300">
              <UserRoundCheck className="h-5 w-5" />
            </div>
            <div>
              <h2 id="assign-tester-title" className="font-semibold text-slate-950 dark:text-white">
                Asignar certificación
              </h2>
              <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
                Selecciona una o varias personas. Todas podrán ver y trabajar esta certificación.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar asignación"
            className="rounded-lg p-1.5 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 dark:hover:bg-slate-800 dark:hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">
          <label htmlFor="tester-search" className="sr-only">Buscar Tester QA</label>
          <div className="relative mb-3">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              id="tester-search"
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Buscar por nombre, usuario o correo"
              className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-9 pr-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />
          </div>

          {loading && (
            <div className="flex min-h-40 items-center justify-center gap-2 text-sm text-slate-500">
              <Loader2 className="h-4 w-4 animate-spin" /> Cargando usuarios activos…
            </div>
          )}

          {!loading && loadError && (
            <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-900/60 dark:bg-red-950/30 dark:text-red-300">
              <div className="flex gap-2">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <p>{loadError}</p>
              </div>
              <button type="button" onClick={onRetry} className="mt-3 font-medium underline underline-offset-2">
                Intentar nuevamente
              </button>
            </div>
          )}

          {!loading && !loadError && filteredTesters.length === 0 && (
            <div className="rounded-xl border border-dashed border-slate-300 px-4 py-8 text-center dark:border-slate-700">
              <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
                {testers.length === 0 ? "No hay Testers QA activos" : "No encontramos coincidencias"}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                {testers.length === 0
                  ? "Activa o crea una cuenta con el rol Tester QA desde Gestión de usuarios."
                  : "Prueba con otro nombre o usuario."}
              </p>
            </div>
          )}

          {!loading && !loadError && filteredTesters.length > 0 && (
            <TesterSelectionList
              testers={filteredTesters}
              selectedIds={selectedIds}
              onChange={setSelectedIds}
              disabled={submitting}
            />
          )}

          {submitError && (
            <p role="alert" className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-950/30 dark:text-red-300">
              {submitError}
            </p>
          )}
        </div>

        <footer className="flex flex-col-reverse gap-2 border-t border-slate-200 px-5 py-4 dark:border-slate-800 sm:flex-row sm:justify-end">
          <p className="mr-auto self-center text-xs font-medium text-slate-500 dark:text-slate-400">
            {selectedIds.length === 1 ? "1 tester seleccionado" : `${selectedIds.length} testers seleccionados`}
          </p>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="rounded-lg px-4 py-2.5 text-sm font-medium text-slate-600 transition hover:bg-slate-100 disabled:opacity-50 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={handleAssign}
            disabled={selectedIds.length === 0 || loading || Boolean(loadError) || submitting}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
            {currentTesterIds.length > 0 ? "Guardar equipo" : "Asignar certificación"}
          </button>
        </footer>
      </section>
    </div>
  );
}
