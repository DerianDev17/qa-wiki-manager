import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { ArrowLeft, FileText, Plus, ShieldCheck, UserRoundCheck } from "lucide-react";
import { useGtiStore } from "@/store/gtiStore";
import { useAppStore } from "@/store/appStore";
import { useAuth } from "@/context/AuthContext";
import { api } from "@/services/api";
import { CERT_TYPES, DOC_ITEMS } from "./constants";
import { TesterSelectionList } from "./components/TesterSelectionList";
import type { GtiAssignableTester, GtiCertificationType, GtiDocChecklistItem, TaskPriority } from "@/types";

export function GtiCreateCertificationPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { user, hasPermission } = useAuth();
  const createCertification = useGtiStore((s) => s.createCertification);
  const spaces = useAppStore((s) => s.spaces);

  const preselectedSpaceId = searchParams.get("space_id");
  const defaultSpaceId = preselectedSpaceId ? Number(preselectedSpaceId) : undefined;

  const [form, setForm] = useState({
    codigoRequerimiento: "",
    nombre: "",
    tipo: "requerimiento_interno" as GtiCertificationType,
    solicitante: user?.nombre || "",
    prioridad: "media" as TaskPriority,
    fechaPlanInicio: "",
    fechaPlanFin: "",
    descripcion: "",
    space_id: defaultSpaceId,
  });
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");
  const [assignableTesters, setAssignableTesters] = useState<GtiAssignableTester[]>([]);
  const [selectedTesterIds, setSelectedTesterIds] = useState<number[]>([]);
  const [testersLoading, setTestersLoading] = useState(false);
  const [testersError, setTestersError] = useState("");
  const canAssignTester = hasPermission("cert:assign-tester");
  const selfAssignment = assignableTesters.find((tester) => tester.isSelf);
  const selectedTesters = assignableTesters.filter((tester) => selectedTesterIds.includes(tester.id));

  const loadAssignableTesters = async () => {
    try {
      setTestersLoading(true);
      setTestersError("");
      setAssignableTesters(await api.gti.getAssignableTesters());
    } catch (loadError) {
      setTestersError(
        loadError instanceof Error ? loadError.message : "No se pudieron cargar los responsables.",
      );
    } finally {
      setTestersLoading(false);
    }
  };

  useEffect(() => {
    if (canAssignTester) void loadAssignableTesters();
  }, [canAssignTester]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (canAssignTester && selectedTesterIds.length === 0) {
      setError("Selecciona al menos un Tester QA o usa “Incluirme”.");
      return;
    }
    setIsSaving(true);
    setError("");
    const docItems: GtiDocChecklistItem[] = DOC_ITEMS.map((d) => ({
      id: d.id,
      label: d.label,
      completed: false,
      optional: d.optional,
      justificacion: "",
    }));

    try {
      const created = await createCertification({
        space_id: form.space_id || null,
        codigoRequerimiento: form.codigoRequerimiento,
        nombre: form.nombre,
        tipo: form.tipo,
        solicitante: form.solicitante,
        responsableFuncional: "",
        administradorQA: user?.nombre || "",
        testerQA: selectedTesters[0]?.nombre || "",
        testerQaId: selectedTesters[0]?.id ?? null,
        testerQaIds: selectedTesters.map((tester) => tester.id),
        estado: selectedTesters.length > 0 ? "tester_qa_asignado" : "nueva_solicitud",
        prioridad: form.prioridad,
        fechaSolicitud: new Date().toISOString(),
        fechaPlanInicio: form.fechaPlanInicio,
        fechaPlanFin: form.fechaPlanFin,
        descripcion: form.descripcion,
        documentacion: docItems,
        suspensiones: [],
        leccionesAprendidas: [],
        historialEstado: [],
        etiquetas: [],
        testerQaList: selectedTesters.map((tester) => tester.nombre),
      });
      navigate(`/certifications/${created.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo crear la certificación.");
      setIsSaving(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto py-8 px-4">
      <div className="flex items-center gap-3 mb-8">
        <button onClick={() => navigate("/certifications")} className="p-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg transition-colors">
          <ArrowLeft className="w-5 h-5 text-gray-600 dark:text-gray-400" />
        </button>
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Nueva Certificación</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400">Registrar una nueva certificación en ambiente pre-productivo</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {error && (
          <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300">
            {error}
          </div>
        )}
        <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 p-6 space-y-5">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white flex items-center gap-2">
            <FileText className="w-5 h-5 text-blue-500" />
            Información general
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Código de requerimiento *</label>
              <input type="text" required value={form.codigoRequerimiento} onChange={(e) => setForm({ ...form, codigoRequerimiento: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500" placeholder="Ej: REQ-2024-001" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Tipo de certificación *</label>
              <select value={form.tipo} onChange={(e) => setForm({ ...form, tipo: e.target.value as GtiCertificationType })}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500">
                {CERT_TYPES.map((t) => (
                  <option key={t.value} value={t.value}>{t.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Espacio de trabajo</label>
              <select
                value={form.space_id ?? ""}
                onChange={(e) => setForm({ ...form, space_id: e.target.value ? Number(e.target.value) : undefined })}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              >
                <option value="">Sin espacio asignado</option>
                {spaces.map((s) => (
                  <option key={s.id} value={s.id}>{s.icon || "📁"} {s.name}</option>
                ))}
              </select>
            </div>
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Nombre de la certificación *</label>
              <input type="text" required value={form.nombre} onChange={(e) => setForm({ ...form, nombre: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500" placeholder="Ej: Certificación Módulo de Pagos" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Solicitante</label>
              <input type="text" value={form.solicitante} onChange={(e) => setForm({ ...form, solicitante: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500" />
            </div>
            {canAssignTester && (
              <fieldset className="min-w-0 md:col-span-2" aria-describedby="tester-assignment-help">
                <legend className="sr-only">Asignación inicial</legend>
                <div className="mb-2 flex items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-1.5 text-sm font-medium text-gray-700 dark:text-gray-300">
                      <UserRoundCheck className="h-4 w-4 text-blue-500" />
                      Testers QA responsables *
                    </div>
                    <p className="mt-0.5 text-xs text-gray-500">Puedes seleccionar más de una persona.</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      if (!selfAssignment) return;
                      setSelectedTesterIds((current) => (
                        current.includes(selfAssignment.id)
                          ? current.filter((id) => id !== selfAssignment.id)
                          : [...current, selfAssignment.id]
                      ));
                    }}
                    disabled={!selfAssignment || testersLoading}
                    aria-label={selfAssignment && selectedTesterIds.includes(selfAssignment.id) ? "Quitar mi asignación" : "Asignarme a mí"}
                    className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${
                      selfAssignment && selectedTesterIds.includes(selfAssignment.id)
                        ? "border-blue-600 bg-blue-600 text-white"
                        : "border-blue-200 bg-blue-50 text-blue-700 hover:bg-blue-100 dark:border-blue-900 dark:bg-blue-950/40 dark:text-blue-300"
                    }`}
                  >
                    <ShieldCheck className="h-4 w-4" />
                    {selfAssignment && selectedTesterIds.includes(selfAssignment.id) ? "Incluido" : "Incluirme"}
                  </button>
                </div>
                {testersLoading ? (
                  <div className="rounded-xl border border-dashed border-gray-300 px-4 py-8 text-center text-sm text-gray-500 dark:border-gray-700">
                    Cargando Testers QA activos…
                  </div>
                ) : testersError ? (
                  <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300">
                      No se pudieron cargar.{' '}
                      <button type="button" onClick={loadAssignableTesters} className="font-semibold underline">Reintentar</button>
                  </div>
                ) : (
                  <TesterSelectionList
                    testers={assignableTesters}
                    selectedIds={selectedTesterIds}
                    onChange={setSelectedTesterIds}
                  />
                )}
                <div id="tester-assignment-help" className="mt-2 min-h-4 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                  {selectedTesterIds.length === 1
                    ? "1 tester seleccionado"
                    : `${selectedTesterIds.length} testers seleccionados`}
                </div>
              </fieldset>
            )}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Prioridad</label>
              <select value={form.prioridad} onChange={(e) => setForm({ ...form, prioridad: e.target.value as TaskPriority })}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500">
                <option value="baja">Baja</option>
                <option value="media">Media</option>
                <option value="alta">Alta</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Fecha plan inicio</label>
              <input type="date" value={form.fechaPlanInicio} onChange={(e) => setForm({ ...form, fechaPlanInicio: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Fecha plan fin</label>
              <input type="date" value={form.fechaPlanFin} onChange={(e) => setForm({ ...form, fechaPlanFin: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500" />
            </div>
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Descripción</label>
              <textarea rows={3} value={form.descripcion} onChange={(e) => setForm({ ...form, descripcion: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500" placeholder="Descripción del alcance de la certificación" />
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3 justify-end">
          <button type="button" onClick={() => navigate("/certifications")}
            className="px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg transition-colors">
            Cancelar
          </button>
          <button type="submit" disabled={isSaving || (canAssignTester && (testersLoading || Boolean(testersError) || selectedTesterIds.length === 0))}
            className="px-6 py-2 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 transition-colors flex items-center gap-2 disabled:opacity-50">
            <Plus className="w-4 h-4" />
            {isSaving ? "Creando..." : "Crear certificación"}
          </button>
        </div>
      </form>
    </div>
  );
}
