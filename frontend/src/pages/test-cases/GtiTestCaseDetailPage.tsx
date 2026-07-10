import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Bug, Image as ImageIcon, Upload, Clipboard, Trash2, X } from "lucide-react";
import { sanitizeEvidenceImage } from "@/utils/sanitize";
import { useGtiStore } from "@/store/gtiStore";
import type { GtiTestCaseStatus } from "@/types";
import { CASE_STATUSES } from "@/pages/test-cases/constants";
import { TestCaseView } from "@/pages/test-cases/components/TestCaseView";
import { TestCaseEdit } from "@/pages/test-cases/components/TestCaseEdit";
import { DefectsSection } from "@/pages/test-cases/components/DefectsSection";
import { CreateDefectModal } from "@/pages/test-cases/components/CreateDefectModal";

export function GtiTestCaseDetailPage() {
  const { caseId } = useParams();
  const navigate = useNavigate();
  const id = Number(caseId);
  const tc = useGtiStore((s) => s.testCases.find((t) => t.id === id));
  const updateTestCaseStatus = useGtiStore((s) => s.updateTestCaseStatus);
  const updateTestCase = useGtiStore((s) => s.updateTestCase);
  const defects = useGtiStore((s) => s.defects.filter((d) => d.testCaseId === id));
  const createDefect = useGtiStore((s) => s.createDefect);
  const cert = useGtiStore((s) => s.certifications.find((c) => c.id === tc?.certificationId));

  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState(tc ? { ...tc } : null);
  const [evidenceImageInput, setEvidenceImageInput] = useState("");
  const [showDefectModal, setShowDefectModal] = useState(false);
  const [defectForm, setDefectForm] = useState({
    descripcion: "", pasosReproducir: "", clasificacion: "medio" as "alto" | "medio" | "bajo",
    versionProducto: "", responsableSolucion: "",
  });
  const [defectError, setDefectError] = useState("");

  if (!tc) {
    return (
      <div className="flex items-center justify-center py-20">
        <p className="text-gray-500">Caso de prueba no encontrado</p>
      </div>
    );
  }

  const handleSave = () => {
    if (!form) return;
    updateTestCase(id, {
      tipoPrueba: form.tipoPrueba,
      origenTransaccion: form.origenTransaccion,
      preRequisitos: form.preRequisitos,
      nombre: form.nombre,
      descripcion: form.descripcion,
      resultadoEsperado: form.resultadoEsperado,
      tipoLectura: form.tipoLectura,
      restriccionResultado: form.restriccionResultado,
      clasificacion: form.clasificacion,
      evidencias: form.evidencias,
      request: form.request || "",
      response: form.response || "",
      observaciones: form.observaciones || "",
      evidenciaImagenes: form.evidenciaImagenes || [],
      ipOrigen: form.ipOrigen,
      ipDestino: form.ipDestino,
      puerto: form.puerto,
    });
    setEditing(false);
  };

  const readFileAsDataUrl = (file: File) =>
    new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ""));
      reader.onerror = () => reject(reader.error);
      reader.readAsDataURL(file);
    });

  const addEvidenceImages = (images: string[]) => {
    if (!form || images.length === 0) return;
    const sanitized = images.filter(sanitizeEvidenceImage);
    if (sanitized.length === 0) return;
    setForm({ ...form, evidenciaImagenes: [...(form.evidenciaImagenes || []), ...sanitized] });
  };

  const handleEvidenceFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const imageFiles = Array.from(files).filter((file) => file.type.startsWith("image/"));
    try {
      addEvidenceImages(await Promise.all(imageFiles.map(readFileAsDataUrl)));
    } catch {
      // silently skip files that fail to read
    }
  };

  const handlePasteEvidence = async (event?: React.ClipboardEvent<HTMLDivElement>) => {
    if (!form) return;
    const clipboardItems = event?.clipboardData?.items;
    if (!clipboardItems) return;

    const pastedImages = Array.from(clipboardItems)
      .filter((item) => item.type.startsWith("image/"))
      .map((item) => item.getAsFile())
      .filter((file): file is File => Boolean(file));

    if (pastedImages.length === 0) return;

    event?.preventDefault();
    try {
      addEvidenceImages(await Promise.all(pastedImages.map(readFileAsDataUrl)));
    } catch {
      // silently skip files that fail to read
    }
  };

  const addEvidenceImageUrl = () => {
    const value = evidenceImageInput.trim();
    if (!form || !value) return;
    const sanitized = sanitizeEvidenceImage(value);
    if (!sanitized) return;
    setForm({ ...form, evidenciaImagenes: [...(form.evidenciaImagenes || []), sanitized] });
    setEvidenceImageInput("");
  };

  const removeEvidenceImage = (index: number) => {
    if (!form) return;
    setForm({ ...form, evidenciaImagenes: (form.evidenciaImagenes || []).filter((_, i) => i !== index) });
  };

  const createDefectFromCase = async () => {
    if (!defectForm.descripcion) return;
    setDefectError("");
    try {
      await createDefect({
        certificationId: tc.certificationId,
        testCaseId: tc.id,
        identificador: `BUG-${String(tc.certificationId).padStart(5, "0")}-${String(defects.length + 1).padStart(3, "0")}`,
        fechaIdentificacion: new Date().toISOString().split("T")[0],
        descripcion: defectForm.descripcion,
        pasosReproducir: defectForm.pasosReproducir,
        estado: "nuevo",
        clasificacion: defectForm.clasificacion,
        evidencias: tc.evidencias,
        versionProducto: defectForm.versionProducto,
        responsableSolucion: defectForm.responsableSolucion,
        etiquetas: [],
      });
      updateTestCaseStatus(id, "fallido");
      setShowDefectModal(false);
      setDefectForm({ descripcion: "", pasosReproducir: "", clasificacion: "medio", versionProducto: "", responsableSolucion: "" });
    } catch (err) {
      setDefectError(err instanceof Error ? err.message : "No se pudo crear el defecto");
    }
  };

  return (
    <div className="max-w-4xl mx-auto py-8 px-4">
      <button onClick={() => navigate(`/certifications/${tc.certificationId}`)} className="flex items-center gap-1 text-sm text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 mb-4">
        <ArrowLeft className="w-4 h-4" /> Volver a certificación
      </button>

      <div className="flex items-start justify-between mb-6">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-mono text-gray-500 dark:text-gray-400 bg-gray-100 dark:bg-gray-800 px-2 py-0.5 rounded">{tc.identificador}</span>
            <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${
              tc.estado === "completo" ? "bg-green-100 text-green-700" :
              tc.estado === "fallido" ? "bg-red-100 text-red-700" :
              "bg-blue-100 text-blue-700"
            }`}>{tc.estado.replace(/_/g, " ")}</span>
          </div>
          <h1 className="text-xl font-bold text-gray-900 dark:text-white">{tc.nombre}</h1>
          {cert && <p className="text-sm text-gray-500">{cert.nombre} ({cert.codigoRequerimiento})</p>}
        </div>
        <div className="flex items-center gap-2">
          <select value={tc.estado} onChange={(e) => updateTestCaseStatus(id, e.target.value as GtiTestCaseStatus)}
            className="px-3 py-1.5 border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white text-sm">
            {CASE_STATUSES.map((s) => (
              <option key={s.value} value={s.value}>{s.label}</option>
            ))}
          </select>
          {tc.estado === "fallido" && cert?.tipo !== "solicitud_entidad" && (
            <button onClick={() => setShowDefectModal(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-orange-600 bg-orange-50 dark:bg-orange-900/20 rounded-lg hover:bg-orange-100">
              <Bug className="w-4 h-4" /> Crear defecto
            </button>
          )}
        </div>
      </div>

      <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 p-6">
        {editing && form ? (
          <TestCaseEdit
            form={form}
            onFormChange={setForm}
            evidenceImageInput={evidenceImageInput}
            onEvidenceImageInputChange={setEvidenceImageInput}
            onEvidenceFiles={handleEvidenceFiles}
            onPasteEvidence={handlePasteEvidence}
            onAddEvidenceImageUrl={addEvidenceImageUrl}
            onRemoveEvidenceImage={removeEvidenceImage}
            onCancel={() => setEditing(false)}
            onSave={handleSave}
          />
        ) : (
          <TestCaseView tc={tc} onEdit={() => setEditing(true)} />
        )}
      </div>

      {defects.length > 0 && (
        <DefectsSection defects={defects} />
      )}
      {defectError && (
        <div className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-800 dark:bg-red-900/10 dark:text-red-300">
          {defectError}
        </div>
      )}

      {showDefectModal && (
        <CreateDefectModal
          tc={tc}
          defectsCount={defects.length}
          defectForm={defectForm}
          onDefectFormChange={setDefectForm}
          onClose={() => setShowDefectModal(false)}
          onCreate={createDefectFromCase}
        />
      )}
    </div>
  );
}
