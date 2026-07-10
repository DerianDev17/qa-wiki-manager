import { useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Bug, Plus, Search } from "lucide-react";
import { useGtiStore } from "@/store/gtiStore";
import type { GtiCertification } from "@/types";

export function GtiNewDefectPage() {
  const navigate = useNavigate();
  const certifications = useGtiStore((s) => s.certifications);
  const defects = useGtiStore((s) => s.defects);
  const createDefect = useGtiStore((s) => s.createDefect);

  const [search, setSearch] = useState("");
  const [selectedCertId, setSelectedCertId] = useState<number | null>(null);
  const [form, setForm] = useState({
    descripcion: "",
    pasosReproducir: "",
    clasificacion: "medio" as "alto" | "medio" | "bajo",
    versionProducto: "",
    responsableSolucion: "",
  });
  const [error, setError] = useState("");
  const [step, setStep] = useState<"select" | "form">("select");

  const filtered = useMemo(() =>
    certifications.filter((c) =>
      c.nombre.toLowerCase().includes(search.toLowerCase()) ||
      c.codigoRequerimiento.toLowerCase().includes(search.toLowerCase())
    ),
    [certifications, search]
  );

  const selectedCert = useMemo(
    () => certifications.find((c) => c.id === selectedCertId),
    [certifications, selectedCertId]
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCertId) {
      setError("Selecciona una certificación primero");
      return;
    }
    const desc = form.descripcion.trim();
    if (!desc) {
      setError("La descripción del defecto es obligatoria");
      return;
    }
    setError("");
    try {
      const existingDefects = defects.filter((d) => d.certificationId === selectedCertId);
      const newDefect = await createDefect({
        certificationId: selectedCertId,
        testCaseId: undefined,
        identificador: `BUG-${String(selectedCertId).padStart(5, "0")}-${String(existingDefects.length + 1).padStart(3, "0")}`,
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
      navigate(`/certifications/${selectedCertId}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo reportar el defecto");
    }
  };

  if (step === "select") {
    return (
      <div className="max-w-3xl mx-auto py-8 px-4">
        <button onClick={() => navigate("/defects")} className="flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700 mb-4">
          <ArrowLeft className="w-4 h-4" /> Volver a defectos
        </button>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">Nuevo defecto</h1>
        <p className="text-sm text-gray-500 dark:text-gray-400 mb-6">
          Selecciona la certificación a la que pertenece el defecto
        </p>

        <div className="relative mb-4">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar certificación..."
            className="w-full pl-10 pr-4 py-2 border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-sm focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <div className="grid gap-2">
          {filtered.map((cert) => (
            <button
              key={cert.id}
              type="button"
              onClick={() => { setSelectedCertId(cert.id); setStep("form"); }}
              className="flex items-center gap-3 w-full text-left p-3 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
            >
              <span className="w-8 h-8 rounded-lg bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center text-blue-600 dark:text-blue-400 font-semibold text-sm shrink-0">
                {cert.codigoRequerimiento.slice(0, 2)}
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-gray-900 dark:text-white truncate">{cert.nombre}</p>
                <p className="text-xs text-gray-500 dark:text-gray-400">{cert.codigoRequerimiento} · {cert.estado}</p>
              </div>
              <Plus className="w-4 h-4 text-gray-400 shrink-0" />
            </button>
          ))}
          {filtered.length === 0 && (
            <p className="py-8 text-center text-sm text-gray-400">
              {search ? "No se encontraron certificaciones" : "No hay certificaciones disponibles"}
            </p>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto py-8 px-4">
      <button onClick={() => setStep("select")} className="flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700 mb-4">
        <ArrowLeft className="w-4 h-4" /> Cambiar certificación
      </button>

      <div className="mb-6 p-3 rounded-lg bg-blue-50 dark:bg-blue-900/10 border border-blue-200 dark:border-blue-800">
        <p className="text-xs text-blue-600 dark:text-blue-400 font-medium">Certificación seleccionada</p>
        <p className="text-sm font-semibold text-gray-900 dark:text-white mt-0.5">{selectedCert?.nombre}</p>
        <p className="text-xs text-gray-500 dark:text-gray-400">{selectedCert?.codigoRequerimiento}</p>
      </div>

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
          <button type="button" onClick={() => setStep("select")}
            className="px-4 py-2 text-sm text-gray-600 hover:bg-gray-100 rounded-lg">Atrás</button>
          <button type="submit"
            className="px-6 py-2 bg-orange-600 text-white text-sm font-medium rounded-lg hover:bg-orange-700 flex items-center gap-2">
            <Bug className="w-4 h-4" /> Reportar defecto
          </button>
        </div>
      </form>
    </div>
  );
}
