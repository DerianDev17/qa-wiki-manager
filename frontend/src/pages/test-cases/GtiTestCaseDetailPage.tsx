import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Bug } from "lucide-react";
import { sanitizeEvidenceImage } from "@/utils/sanitize";
import { useGtiStore } from "@/store/gtiStore";
import type { GtiTestCase, GtiTestCaseStatus } from "@/types";
import { CASE_STATUSES } from "@/pages/test-cases/constants";
import { TestCaseView } from "@/pages/test-cases/components/TestCaseView";
import { TestCaseEdit } from "@/pages/test-cases/components/TestCaseEdit";
import { DefectsSection } from "@/pages/test-cases/components/DefectsSection";
import { CreateDefectModal } from "@/pages/test-cases/components/CreateDefectModal";
import {
  TestCaseSequenceActions,
  TestCaseSequenceHeader,
} from "@/pages/test-cases/components/TestCaseExecutionControls";
import { useToast } from "@/components/ui/Toast";
import { getTestCaseSequence } from "@/utils/testCaseSequence";

function caseUpdatePayload(testCase: GtiTestCase) {
  return {
    tipoPrueba: testCase.tipoPrueba,
    origenTransaccion: testCase.origenTransaccion,
    preRequisitos: testCase.preRequisitos,
    nombre: testCase.nombre,
    descripcion: testCase.descripcion,
    resultadoEsperado: testCase.resultadoEsperado,
    tipoLectura: testCase.tipoLectura,
    restriccionResultado: testCase.restriccionResultado,
    clasificacion: testCase.clasificacion,
    evidencias: testCase.evidencias,
    request: testCase.request || "",
    response: testCase.response || "",
    observaciones: testCase.observaciones || "",
    evidenciaImagenes: testCase.evidenciaImagenes || [],
    ipOrigen: testCase.ipOrigen,
    ipDestino: testCase.ipDestino,
    puerto: testCase.puerto,
  };
}

function caseDraftSignature(testCase: GtiTestCase): string {
  return JSON.stringify(caseUpdatePayload(testCase));
}

export function GtiTestCaseDetailPage() {
  const { caseId } = useParams();
  const navigate = useNavigate();
  const { addToast } = useToast();
  const id = Number(caseId);
  const allTestCases = useGtiStore((s) => s.testCases);
  const allDefects = useGtiStore((s) => s.defects);
  const tc = allTestCases.find((testCase) => testCase.id === id);
  const updateTestCase = useGtiStore((s) => s.updateTestCase);
  const createDefect = useGtiStore((s) => s.createDefect);
  const cert = useGtiStore((s) => s.certifications.find((c) => c.id === tc?.certificationId));
  const defects = allDefects.filter((defect) => defect.testCaseId === id);
  const certificationDefects = allDefects.filter((defect) => defect.certificationId === tc?.certificationId);
  const sequence = useMemo(
    () => getTestCaseSequence(allTestCases, tc?.certificationId ?? -1, id),
    [allTestCases, id, tc?.certificationId],
  );

  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState(tc ? { ...tc } : null);
  const [evidenceImageInput, setEvidenceImageInput] = useState("");
  const [showDefectModal, setShowDefectModal] = useState(false);
  const [defectForm, setDefectForm] = useState({
    descripcion: "", pasosReproducir: "", clasificacion: "medio" as "alto" | "medio" | "bajo",
    versionProducto: "", responsableSolucion: "",
  });
  const [defectError, setDefectError] = useState("");
  const [actionError, setActionError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!tc) return;
    setForm({ ...tc });
    setEditing(false);
    setEvidenceImageInput("");
    setShowDefectModal(false);
    setDefectError("");
    setActionError("");
    setDefectForm({ descripcion: "", pasosReproducir: "", clasificacion: "medio", versionProducto: "", responsableSolucion: "" });
    window.localStorage.setItem(`gti-last-executed-case:${tc.certificationId}`, String(tc.id));
  }, [tc?.id]);

  const hasUnsavedChanges = Boolean(
    editing && form && tc && caseDraftSignature(form) !== caseDraftSignature(tc),
  );

  useEffect(() => {
    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      if (!hasUnsavedChanges) return;
      event.preventDefault();
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [hasUnsavedChanges]);

  useEffect(() => {
    const handleKeyboard = (event: KeyboardEvent) => {
      if (!tc || busy || showDefectModal) return;
      if ((event.ctrlKey || event.metaKey) && event.key === "Enter") {
        event.preventDefault();
        void executeAndAdvance("completo");
      }
      if (event.altKey && event.key === "ArrowLeft" && sequence.previousCase) {
        event.preventDefault();
        navigateToCase(sequence.previousCase.id);
      }
      if (event.altKey && event.key === "ArrowRight" && sequence.nextCase) {
        event.preventDefault();
        navigateToCase(sequence.nextCase.id);
      }
    };
    window.addEventListener("keydown", handleKeyboard);
    return () => window.removeEventListener("keydown", handleKeyboard);
  }, [busy, hasUnsavedChanges, sequence.nextCase?.id, sequence.previousCase?.id, showDefectModal, tc?.id]);

  if (!tc) {
    return (
      <div className="flex items-center justify-center py-20">
        <p className="text-gray-500">Caso de prueba no encontrado</p>
      </div>
    );
  }

  const currentCase = tc;

  function canLeaveDraft(): boolean {
    return !hasUnsavedChanges || window.confirm("Hay cambios sin guardar. ¿Deseas descartarlos y cambiar de caso?");
  }

  function navigateToCase(targetCaseId: number) {
    if (!canLeaveDraft()) return;
    navigate(`/test-cases/${targetCaseId}`);
  }

  function returnToCertification() {
    if (!canLeaveDraft()) return;
    navigate(`/certifications/${currentCase.certificationId}`);
  }

  function startEditing() {
    setForm({ ...currentCase });
    setEditing(true);
    setActionError("");
  }

  function cancelEditing() {
    setForm({ ...currentCase });
    setEditing(false);
    setActionError("");
  }

  async function persistCurrentCase(status?: GtiTestCaseStatus) {
    const payload = editing && form ? caseUpdatePayload(form) : {};
    await updateTestCase(id, status ? { ...payload, estado: status } : payload);
    setForm((current) => current ? { ...current, ...(status ? { estado: status } : {}) } : current);
    setEditing(false);
  }

  function goToNextExecutable(successTitle: string) {
    const nextCase = sequence.nextExecutableCase;
    if (nextCase) {
      addToast("success", successTitle, `Continuando con ${nextCase.identificador}.`, 2500);
      navigate(`/test-cases/${nextCase.id}`);
      return;
    }
    addToast("success", "Recorrido finalizado", "No quedan casos pendientes después de este caso.", 3500);
    navigate(`/certifications/${currentCase.certificationId}`);
  }

  async function handleSave() {
    if (!form || busy) return;
    setBusy(true);
    setActionError("");
    try {
      await persistCurrentCase();
      addToast("success", "Caso guardado", "La evidencia y los datos de ejecución quedaron actualizados.", 2500);
    } catch (error) {
      const message = error instanceof Error ? error.message : "No se pudo guardar el caso";
      setActionError(message);
      addToast("error", "No se guardó el caso", message);
    } finally {
      setBusy(false);
    }
  }

  async function executeAndAdvance(status: "completo" | "no_aplica") {
    if (busy) return;
    setBusy(true);
    setActionError("");
    try {
      await persistCurrentCase(status);
      goToNextExecutable(status === "completo" ? "Caso completado" : "Caso marcado como no aplica");
    } catch (error) {
      const message = error instanceof Error ? error.message : "No se pudo actualizar el caso";
      setActionError(message);
      addToast("error", "No se pudo avanzar", message);
    } finally {
      setBusy(false);
    }
  }

  async function handleFailure() {
    if (busy) return;
    setBusy(true);
    setActionError("");
    try {
      await persistCurrentCase("fallido");
      setShowDefectModal(true);
    } catch (error) {
      const message = error instanceof Error ? error.message : "No se pudo marcar el caso como fallido";
      setActionError(message);
      addToast("error", "No se abrió la matriz", message);
    } finally {
      setBusy(false);
    }
  }

  async function handleManualStatusChange(status: GtiTestCaseStatus) {
    if (status === "fallido") {
      await handleFailure();
      return;
    }
    if (busy) return;
    setBusy(true);
    setActionError("");
    try {
      await persistCurrentCase(status);
      addToast("success", "Estado actualizado", CASE_STATUSES.find((item) => item.value === status)?.label, 2000);
    } catch (error) {
      const message = error instanceof Error ? error.message : "No se pudo actualizar el estado";
      setActionError(message);
      addToast("error", "Estado sin actualizar", message);
    } finally {
      setBusy(false);
    }
  }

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
    if (!defectForm.descripcion.trim() || busy) {
      setDefectError("La descripción del defecto es obligatoria.");
      return;
    }
    setDefectError("");
    setBusy(true);
    try {
      await createDefect({
        certificationId: tc.certificationId,
        testCaseId: tc.id,
        identificador: `BUG-${String(tc.certificationId).padStart(5, "0")}-${String(certificationDefects.length + 1).padStart(3, "0")}`,
        fechaIdentificacion: new Date().toISOString().split("T")[0],
        descripcion: defectForm.descripcion.trim(),
        pasosReproducir: defectForm.pasosReproducir.trim(),
        estado: "nuevo",
        clasificacion: defectForm.clasificacion,
        evidencias: form?.evidencias ?? tc.evidencias,
        versionProducto: defectForm.versionProducto.trim(),
        responsableSolucion: defectForm.responsableSolucion.trim(),
        etiquetas: [],
      });
      setShowDefectModal(false);
      setDefectForm({ descripcion: "", pasosReproducir: "", clasificacion: "medio", versionProducto: "", responsableSolucion: "" });
      goToNextExecutable("Defecto registrado");
    } catch (err) {
      const message = err instanceof Error ? err.message : "No se pudo crear el defecto";
      setDefectError(message);
      addToast("error", "No se creó el defecto", message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-3 py-5 sm:px-4 sm:py-8">
      <button onClick={returnToCertification} className="mb-4 flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200">
        <ArrowLeft className="w-4 h-4" /> Volver a certificación
      </button>

      <TestCaseSequenceHeader
        position={sequence.position}
        total={sequence.total}
        finished={sequence.finished}
        progressPercent={sequence.progressPercent}
        hasPrevious={Boolean(sequence.previousCase)}
        hasNext={Boolean(sequence.nextCase)}
        onPrevious={() => sequence.previousCase && navigateToCase(sequence.previousCase.id)}
        onNext={() => sequence.nextCase && navigateToCase(sequence.nextCase.id)}
      />

      <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-mono text-gray-500 dark:text-gray-400 bg-gray-100 dark:bg-gray-800 px-2 py-0.5 rounded">{tc.identificador}</span>
            <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${
              tc.estado === "completo" ? "bg-green-100 text-green-700" :
              tc.estado === "fallido" ? "bg-red-100 text-red-700" :
              "bg-blue-100 text-blue-700"
            }`}>{tc.estado.replace(/_/g, " ")}</span>
          </div>
          <h1 className="text-xl font-bold text-gray-900 dark:text-white sm:text-2xl">{tc.nombre}</h1>
          {cert && <p className="mt-1 text-sm text-gray-500">{cert.nombre} ({cert.codigoRequerimiento})</p>}
        </div>
        <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:items-center">
          <label className="sr-only" htmlFor="test-case-status">Estado del caso</label>
          <select
            id="test-case-status"
            value={tc.estado}
            disabled={busy}
            onChange={(e) => void handleManualStatusChange(e.target.value as GtiTestCaseStatus)}
            className="w-full rounded-xl border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 disabled:cursor-wait disabled:opacity-60 dark:border-gray-700 dark:bg-gray-800 dark:text-white sm:w-56"
          >
            {CASE_STATUSES.map((s) => (
              <option key={s.value} value={s.value}>{s.label}</option>
            ))}
          </select>
          {tc.estado === "fallido" && (
            <button onClick={() => void handleFailure()} disabled={busy}
              className="flex min-h-10 items-center justify-center gap-1.5 rounded-xl bg-orange-50 px-3 py-2 text-sm font-medium text-orange-600 hover:bg-orange-100 disabled:cursor-wait disabled:opacity-60 dark:bg-orange-900/20">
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
            onCancel={cancelEditing}
            onSave={() => void handleSave()}
          />
        ) : (
          <TestCaseView tc={tc} onEdit={startEditing} />
        )}
      </div>

      {actionError && (
        <div role="alert" className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-800 dark:bg-red-900/10 dark:text-red-300">
          {actionError}
        </div>
      )}

      <TestCaseSequenceActions
        editing={editing}
        busy={busy}
        onEdit={startEditing}
        onSave={() => void handleSave()}
        onNoApply={() => void executeAndAdvance("no_aplica")}
        onFail={() => void handleFailure()}
        onComplete={() => void executeAndAdvance("completo")}
      />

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
          isCreating={busy}
        />
      )}
    </div>
  );
}
