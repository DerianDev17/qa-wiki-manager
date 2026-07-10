import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Bug, Search } from "lucide-react";
import { useGtiStore } from "@/store/gtiStore";
import type { GtiDefectStatus, GtiDefectClassification } from "@/types";
import { DEFECT_STATUS_COLORS, DEFECT_STATUS_LABELS, getDefectProcessActions } from "@/utils/defectProcess";

const DEFECT_STATUSES: { value: GtiDefectStatus; label: string }[] = [
  { value: "nuevo", label: "Nuevo" },
  { value: "en_revision", label: "En revisión" },
  { value: "pendiente", label: "Pendiente" },
  { value: "resuelto", label: "Resuelto" },
  { value: "cerrado", label: "Cerrado" },
];

const STATUS_COLORS: Record<GtiDefectStatus, string> = {
  nuevo: "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300",
  en_revision: "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-300",
  pendiente: "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300",
  resuelto: "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300",
  cerrado: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300",
};

const CLASS_COLORS: Record<GtiDefectClassification, string> = {
  alto: "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300",
  medio: "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-300",
  bajo: "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300",
};

export function GtiDefectsPage() {
  const navigate = useNavigate();
  const defects = useGtiStore((s) => s.defects);
  const certifications = useGtiStore((s) => s.certifications);
  const testCases = useGtiStore((s) => s.testCases);
  const updateDefect = useGtiStore((s) => s.updateDefect);

  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState("");
  const [filterClass, setFilterClass] = useState("");
  const [solutionDraft, setSolutionDraft] = useState<{ defectId: number; status: GtiDefectStatus } | null>(null);
  const [solutionDate, setSolutionDate] = useState(new Date().toISOString().split("T")[0]);
  const [solutionDetail, setSolutionDetail] = useState("");
  const [actionError, setActionError] = useState("");

  const filtered = defects.filter((d) => {
    if (search && !d.descripcion.toLowerCase().includes(search.toLowerCase()) && !d.identificador.toLowerCase().includes(search.toLowerCase())) return false;
    if (filterStatus && d.estado !== filterStatus) return false;
    if (filterClass && d.clasificacion !== filterClass) return false;
    return true;
  });

  const getCertName = (certId: number) => certifications.find((c) => c.id === certId)?.nombre || `ID ${certId}`;
  const getCase = (caseId?: number) => testCases.find((tc) => tc.id === caseId);

  const runAction = async (defectId: number, status: GtiDefectStatus) => {
    setActionError("");
    if (status === "resuelto") {
      setSolutionDraft({ defectId, status });
      setSolutionDate(new Date().toISOString().split("T")[0]);
      setSolutionDetail("");
      return;
    }

    try {
      await updateDefect(defectId, { estado: status });
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "No se pudo actualizar el defecto");
    }
  };

  const saveSolution = async () => {
    if (!solutionDraft) return;
    if (!solutionDate || !solutionDetail.trim()) {
      setActionError("Registra fecha y detalle de solucion antes de marcar Resuelto.");
      return;
    }
    try {
      await updateDefect(solutionDraft.defectId, {
        estado: "resuelto",
        fechaSolucion: solutionDate,
        detalleSolucion: solutionDetail.trim(),
      });
      setSolutionDraft(null);
      setSolutionDetail("");
      setActionError("");
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "No se pudo registrar la solucion");
    }
  };

  return (
    <div className="py-6 px-4 max-w-7xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Defectos</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400">Gestión de defectos BUG-XXXXX</p>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-4 gap-3 mb-6">
        <div className="bg-white dark:bg-gray-900 rounded-lg border border-gray-200 dark:border-gray-800 p-3">
          <p className="text-xs text-gray-500">Total</p>
          <p className="text-xl font-bold text-gray-900 dark:text-white">{defects.length}</p>
        </div>
        <div className="bg-white dark:bg-gray-900 rounded-lg border border-gray-200 dark:border-gray-800 p-3">
          <p className="text-xs text-gray-500">Abiertos</p>
          <p className="text-xl font-bold text-red-600">{defects.filter((d) => d.estado === "nuevo" || d.estado === "en_revision" || d.estado === "pendiente").length}</p>
        </div>
        <div className="bg-white dark:bg-gray-900 rounded-lg border border-gray-200 dark:border-gray-800 p-3">
          <p className="text-xs text-gray-500">Alta prioridad</p>
          <p className="text-xl font-bold text-orange-600">{defects.filter((d) => d.clasificacion === "alto").length}</p>
        </div>
        <div className="bg-white dark:bg-gray-900 rounded-lg border border-gray-200 dark:border-gray-800 p-3">
          <p className="text-xs text-gray-500">Resueltos</p>
          <p className="text-xl font-bold text-green-600">{defects.filter((d) => d.estado === "resuelto" || d.estado === "cerrado").length}</p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex items-center gap-3 mb-6">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input type="text" value={search} onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar defecto..." className="w-full pl-10 pr-4 py-2 border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-sm focus:ring-2 focus:ring-blue-500" />
        </div>
        <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}
          className="px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-sm">
          <option value="">Todos los estados</option>
          {DEFECT_STATUSES.map((s) => (<option key={s.value} value={s.value}>{s.label}</option>))}
        </select>
        <select value={filterClass} onChange={(e) => setFilterClass(e.target.value)}
          className="px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-sm">
          <option value="">Todas las clasificaciones</option>
          <option value="alto">Alto</option>
          <option value="medio">Medio</option>
          <option value="bajo">Bajo</option>
        </select>
      </div>

      {/* Table */}
      <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/50">
              <th className="text-left py-3 px-4 font-medium text-gray-500">ID</th>
              <th className="text-left py-3 px-4 font-medium text-gray-500">Descripción</th>
              <th className="text-left py-3 px-4 font-medium text-gray-500">Certificación</th>
              <th className="text-left py-3 px-4 font-medium text-gray-500">Clasificación</th>
              <th className="text-left py-3 px-4 font-medium text-gray-500">Estado</th>
              <th className="text-left py-3 px-4 font-medium text-gray-500">Responsable</th>
              <th className="text-left py-3 px-4 font-medium text-gray-500">Acción</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr><td colSpan={7} className="py-12 text-center text-gray-500">
                <Bug className="w-8 h-8 mx-auto mb-2 opacity-40" />
                <p>No hay defectos registrados</p>
              </td></tr>
            ) : filtered.map((d) => (
              <tr key={d.id} className="border-b border-gray-100 dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-gray-800/50">
                <td className="py-3 px-4">
                  <span className="font-mono text-xs text-orange-600 bg-orange-50 dark:bg-orange-900/20 px-2 py-0.5 rounded">{d.identificador}</span>
                </td>
                <td className="py-3 px-4 max-w-xs">
                  <p className="text-gray-900 dark:text-white truncate">{d.descripcion}</p>
                  {d.pasosReproducir && <p className="text-xs text-gray-400 truncate mt-0.5">{d.pasosReproducir}</p>}
                </td>
                <td className="py-3 px-4 text-gray-500 text-xs">{getCertName(d.certificationId)}</td>
                <td className="py-3 px-4">
                  <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${CLASS_COLORS[d.clasificacion]}`}>{d.clasificacion}</span>
                </td>
                <td className="py-3 px-4">
                  <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${DEFECT_STATUS_COLORS[d.estado]}`}>{DEFECT_STATUS_LABELS[d.estado]}</span>
                </td>
                <td className="py-3 px-4 text-sm text-gray-500">{d.responsableSolucion || "—"}</td>
                <td className="py-3 px-4">
                  <div className="flex flex-wrap gap-1.5">
                    {getDefectProcessActions(d, getCase(d.testCaseId)).map((action) => (
                      <button
                        key={`${d.id}-${action.targetStatus}`}
                        type="button"
                        title={action.description}
                        onClick={() => runAction(d.id, action.targetStatus)}
                        className={`px-2 py-1 rounded text-xs font-medium transition-colors ${
                          action.tone === "success" ? "bg-green-50 text-green-700 hover:bg-green-100 dark:bg-green-900/20 dark:text-green-300" :
                          action.tone === "warning" ? "bg-yellow-50 text-yellow-700 hover:bg-yellow-100 dark:bg-yellow-900/20 dark:text-yellow-300" :
                          action.tone === "muted" ? "bg-gray-100 text-gray-700 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-300" :
                          "bg-blue-50 text-blue-700 hover:bg-blue-100 dark:bg-blue-900/20 dark:text-blue-300"
                        }`}
                      >
                        {action.label}
                      </button>
                    ))}
                    {getDefectProcessActions(d, getCase(d.testCaseId)).length === 0 && (
                      <span className="text-xs text-gray-400">Sin acciones</span>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {actionError && (
        <div className="mt-4 p-3 rounded-lg border border-red-200 bg-red-50 text-sm text-red-700 dark:border-red-800 dark:bg-red-900/10 dark:text-red-300">
          {actionError}
        </div>
      )}
      {solutionDraft && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-lg rounded-lg bg-white p-5 shadow-xl dark:bg-gray-900">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Registrar solucion</h2>
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">QA recibio la respuesta del solicitante. Completa la matriz antes de marcar el defecto como Resuelto.</p>
            <div className="mt-4 space-y-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Fecha de solucion</label>
                <input type="date" value={solutionDate} onChange={(e) => setSolutionDate(e.target.value)}
                  className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm dark:border-gray-700 dark:bg-gray-800" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Detalle de solucion</label>
                <textarea rows={4} value={solutionDetail} onChange={(e) => setSolutionDetail(e.target.value)}
                  className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm dark:border-gray-700 dark:bg-gray-800" />
              </div>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button type="button" onClick={() => setSolutionDraft(null)}
                className="rounded-lg px-4 py-2 text-sm text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-800">Cancelar</button>
              <button type="button" onClick={saveSolution}
                className="rounded-lg bg-green-600 px-4 py-2 text-sm font-medium text-white hover:bg-green-700">Guardar solucion</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Create Defect (standalone) ────────────────────────────────────

export function GtiCreateDefectPage() {
  const { certId } = useParams();
  const navigate = useNavigate();
  const id = Number(certId);

  if (isNaN(id) || id <= 0) {
    navigate("/certifications", { replace: true });
    return null;
  }

  const createDefect = useGtiStore((s) => s.createDefect);
  const cert = useGtiStore((s) => s.certifications.find((c) => c.id === id));
  const defects = useGtiStore((s) => s.defects.filter((d) => d.certificationId === id));

  const [form, setForm] = useState({
    descripcion: "", pasosReproducir: "", clasificacion: "medio" as "alto" | "medio" | "bajo",
    versionProducto: "", responsableSolucion: "", testCaseId: undefined as number | undefined,
  });
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const desc = form.descripcion.trim();
    if (!desc) {
      setError("La descripción del defecto es obligatoria");
      return;
    }
    setError("");
    try {
      await createDefect({
        certificationId: id,
        testCaseId: form.testCaseId,
        identificador: `BUG-${String(id).padStart(5, "0")}-${String(defects.length + 1).padStart(3, "0")}`,
        fechaIdentificacion: new Date().toISOString().split("T")[0],
        descripcion: desc,
        pasosReproducir: form.pasosReproducir.trim(),
        estado: "nuevo",
        clasificacion: form.clasificacion,
        evidencias: [],
        versionProducto: form.versionProducto.trim(),
        responsableSolucion: form.responsableSolucion.trim(),
        etiquetas: [],
      });
      navigate(`/certifications/${id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo reportar el defecto");
    }
  };

  if (cert?.tipo === "solicitud_entidad") {
    return (
      <div className="max-w-2xl mx-auto py-8 px-4">
        <button onClick={() => navigate(`/certifications/${id}`)} className="flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700 mb-4">
          <ArrowLeft className="w-4 h-4" /> Volver a certificaciÃ³n
        </button>
        <div className="rounded-xl border border-orange-200 bg-orange-50 p-5 text-sm text-orange-800 dark:border-orange-800 dark:bg-orange-900/10 dark:text-orange-200">
          En certificaciones solicitadas por Entidades Participantes no se gestiona matriz de defectos. Registra el resultado en el guion de pruebas y comunicalo como respuesta al requerimiento.
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto py-8 px-4">
      <button onClick={() => navigate(`/certifications/${id}`)} className="flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700 mb-4">
        <ArrowLeft className="w-4 h-4" /> Volver a certificación
      </button>
      <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-6">Reportar defecto</h1>
      <form onSubmit={handleSubmit} className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 p-6 space-y-4">
        {error && (
          <div className="p-3 bg-red-50 dark:bg-red-900/10 border border-red-200 dark:border-red-800 rounded-lg text-sm text-red-600 dark:text-red-400">
            {error}
          </div>
        )}
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Descripción del defecto *</label>
          <textarea rows={3} required value={form.descripcion} onChange={(e) => setForm({ ...form, descripcion: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-sm" />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Pasos para reproducir</label>
          <textarea rows={3} value={form.pasosReproducir} onChange={(e) => setForm({ ...form, pasosReproducir: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-sm" />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Clasificación</label>
            <select value={form.clasificacion} onChange={(e) => setForm({ ...form, clasificacion: e.target.value as "alto" | "medio" | "bajo" })}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-sm">
              <option value="alto">Alto</option>
              <option value="medio">Medio</option>
              <option value="bajo">Bajo</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Versión del producto</label>
            <input type="text" value={form.versionProducto} onChange={(e) => setForm({ ...form, versionProducto: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-sm" />
          </div>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Responsable de solución</label>
          <input type="text" value={form.responsableSolucion} onChange={(e) => setForm({ ...form, responsableSolucion: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-sm" />
        </div>
        <div className="flex justify-end gap-2 pt-4 border-t border-gray-200 dark:border-gray-800">
          <button type="button" onClick={() => navigate(`/certifications/${id}`)}
            className="px-4 py-2 text-sm text-gray-600 hover:bg-gray-100 rounded-lg">Cancelar</button>
          <button type="submit"
            className="px-6 py-2 bg-orange-600 text-white text-sm font-medium rounded-lg hover:bg-orange-700 flex items-center gap-2">
            <Bug className="w-4 h-4" /> Reportar defecto
          </button>
        </div>
      </form>
    </div>
  );
}
