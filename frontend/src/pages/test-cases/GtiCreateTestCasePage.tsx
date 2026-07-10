import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Save, X } from "lucide-react";
import { useGtiStore } from "@/store/gtiStore";
import { nextCaseId, TEST_TYPES } from "@/pages/test-cases/constants";

export function GtiCreateTestCasePage() {
  const { certId } = useParams();
  const navigate = useNavigate();
  const id = Number(certId);

  if (isNaN(id) || id <= 0) {
    navigate("/certifications", { replace: true });
    return null;
  }

  const createTestCase = useGtiStore((s) => s.createTestCase);
  const cert = useGtiStore((s) => s.certifications.find((c) => c.id === id));

  const [form, setForm] = useState({
    tipoPrueba: "Funcional",
    origenTransaccion: "",
    preRequisitos: "",
    nombre: "",
    descripcion: "",
    resultadoEsperado: "",
    tipoLectura: "",
    restriccionResultado: "",
    clasificacion: "obligatorio" as "obligatorio" | "deseable",
    evidencias: [] as string[],
    ipOrigen: "",
    ipDestino: "",
    puerto: "",
  });
  const [evidenciaInput, setEvidenciaInput] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.nombre || !form.descripcion) return;
    createTestCase({
      certificationId: id,
      identificador: nextCaseId(),
      ...form,
      estado: "nuevo",
      etiquetas: [],
    });
    navigate(`/certifications/${id}`);
  };

  const addEvidencia = () => {
    if (evidenciaInput.trim()) {
      setForm({ ...form, evidencias: [...form.evidencias, evidenciaInput.trim()] });
      setEvidenciaInput("");
    }
  };

  return (
    <div className="max-w-3xl mx-auto py-8 px-4">
      <button onClick={() => navigate(`/certifications/${certId}`)} className="flex items-center gap-1 text-sm text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 mb-4">
        <ArrowLeft className="w-4 h-4" /> Volver a certificación
      </button>

      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Nuevo caso de prueba</h1>
        <p className="text-sm text-gray-500 dark:text-gray-400">
          {cert ? `Certificación: ${cert.nombre} (${cert.codigoRequerimiento})` : ""}
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 p-6 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Tipo de prueba *</label>
              <select value={form.tipoPrueba} onChange={(e) => setForm({ ...form, tipoPrueba: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white text-sm">
                {TEST_TYPES.map((t) => (<option key={t} value={t}>{t}</option>))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Origen transacción</label>
              <input type="text" value={form.origenTransaccion} onChange={(e) => setForm({ ...form, origenTransaccion: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white text-sm" />
            </div>
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Pre-requisitos de prueba</label>
              <textarea rows={2} value={form.preRequisitos} onChange={(e) => setForm({ ...form, preRequisitos: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white text-sm" />
            </div>
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Nombre del caso de prueba *</label>
              <input type="text" required value={form.nombre} onChange={(e) => setForm({ ...form, nombre: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white text-sm" />
            </div>
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Descripción *</label>
              <textarea rows={3} required value={form.descripcion} onChange={(e) => setForm({ ...form, descripcion: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white text-sm" />
            </div>
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Resultado esperado</label>
              <textarea rows={2} value={form.resultadoEsperado} onChange={(e) => setForm({ ...form, resultadoEsperado: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white text-sm" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Tipo de lectura</label>
              <input type="text" value={form.tipoLectura} onChange={(e) => setForm({ ...form, tipoLectura: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white text-sm" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Restricción de resultado</label>
              <input type="text" value={form.restriccionResultado} onChange={(e) => setForm({ ...form, restriccionResultado: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white text-sm" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Clasificación</label>
              <select value={form.clasificacion} onChange={(e) => setForm({ ...form, clasificacion: e.target.value as "obligatorio" | "deseable" })}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white text-sm">
                <option value="obligatorio">Obligatorio</option>
                <option value="deseable">Deseable</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Puerto</label>
              <input type="text" value={form.puerto} onChange={(e) => setForm({ ...form, puerto: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white text-sm" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">IP origen</label>
              <input type="text" value={form.ipOrigen} onChange={(e) => setForm({ ...form, ipOrigen: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white text-sm" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">IP destino</label>
              <input type="text" value={form.ipDestino} onChange={(e) => setForm({ ...form, ipDestino: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white text-sm" />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Evidencias</label>
            <div className="flex items-center gap-2 mb-2">
              <input type="text" value={evidenciaInput} onChange={(e) => setEvidenciaInput(e.target.value)}
                placeholder="URL o nombre de archivo"
                className="flex-1 px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white text-sm" />
              <button type="button" onClick={addEvidencia}
                className="px-3 py-2 text-sm bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-700">Agregar</button>
            </div>
            {form.evidencias.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {form.evidencias.map((ev, i) => (
                  <span key={`${ev}-${i}`} className="inline-flex items-center gap-1 px-2 py-1 bg-gray-100 dark:bg-gray-800 rounded text-xs text-gray-700 dark:text-gray-300">
                    {ev}
                    <button type="button" onClick={() => setForm({ ...form, evidencias: form.evidencias.filter((_, j) => j !== i) })}>
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center gap-3 justify-end">
          <button type="button" onClick={() => navigate(`/certifications/${certId}`)}
            className="px-4 py-2 text-sm text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg">Cancelar</button>
          <button type="submit"
            className="px-6 py-2 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 flex items-center gap-2">
            <Save className="w-4 h-4" /> Crear caso de prueba
          </button>
        </div>
      </form>
    </div>
  );
}
