import { useState } from "react";
import { X } from "lucide-react";
import { useAppStore } from "@/store/appStore";
import { useAssignments } from "@/hooks/useAssignments";
import { FormData, initialForm } from "./constants";
import { SuccessOverlay } from "./SuccessOverlay";
import { BasicFields } from "./BasicFields";
import { AssignmentFields } from "./AssignmentFields";
import { PlanningFields } from "./PlanningFields";
import { AttachmentField } from "./AttachmentField";
import { LinkedFields } from "./LinkedFields";
import { RestrictionFields } from "./RestrictionFields";
import { ModalFooter } from "./ModalFooter";

export function CreateActivityModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  useAppStore();
  const [form, setForm] = useState<FormData>(initialForm);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [etiquetaInput, setEtiquetaInput] = useState("");
  const [showTagDropdown, setShowTagDropdown] = useState(false);
  const [showLinkedField, setShowLinkedField] = useState(false);
  const [linkedRelation, setLinkedRelation] = useState("blocks");
  const [linkedValue, setLinkedValue] = useState("");
  const [dragOver, setDragOver] = useState(false);
  const { createAssignment } = useAssignments();
  const [success, setSuccess] = useState(false);

  if (!open) return null;

  const update = (field: keyof FormData, value: any) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  };

  const toggleTag = (tag: string) => {
    setForm((prev) => ({
      ...prev,
      etiquetas: prev.etiquetas.includes(tag)
        ? prev.etiquetas.filter((t) => t !== tag)
        : [...prev.etiquetas, tag],
    }));
  };

  const validate = (): boolean => {
    const errs: Record<string, string> = {};
    if (!form.space_id) errs.espacio = "El campo Espacio es obligatorio";
    if (!form.resumen.trim()) errs.resumen = "El campo Resumen es obligatorio";
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = () => {
    if (!validate()) return;

    const priority = form.estado === "Bloqueado" ? "alta" : "media";

    createAssignment({
      title: form.resumen,
      description: form.descripcion || form.resumen,
      type: form.tipoActividad,
      status: form.estado as any,
      priority: priority as any,
      assignedTo: form.asignado || "Automático",
      assignedBy: "QA Admin",
      spaceId: form.space_id,
      certificationName: form.espacio,
      dueDate: form.fechaVencimiento || undefined,
    });

    setSuccess(true);

    if (form.crearOtra) {
      setTimeout(() => setSuccess(false), 1500);
      setForm({ ...initialForm, tipoActividad: form.tipoActividad, estado: form.estado });
      setErrors({});
    } else {
      setTimeout(() => {
        setSuccess(false);
        setForm(initialForm);
        setErrors({});
        onClose();
      }, 1200);
    }
  };

  const handleCancel = () => {
    setForm(initialForm);
    setErrors({});
    onClose();
  };

  return (
    <>
      {success && <SuccessOverlay resumen={form.resumen} />}

      <div
        className="fixed inset-0 bg-black/40 z-50 flex items-start justify-center pt-10 pb-10 overflow-y-auto"
        onClick={(e) => {
          if (e.target === e.currentTarget) handleCancel();
        }}
      >
        <div className="w-full max-w-2xl bg-white dark:bg-gray-900 rounded-xl shadow-2xl border border-gray-200 dark:border-gray-800 flex flex-col max-h-[calc(100vh-80px)]">
          <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 dark:border-gray-800 shrink-0">
            <div>
              <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
                Crear actividad QA
              </h2>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                Los campos obligatorios están marcados con un asterisco *
              </p>
            </div>
            <button
              onClick={handleCancel}
              className="p-1.5 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-md transition-colors"
            >
              <X className="w-5 h-5 text-gray-500" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
            <BasicFields form={form} errors={errors} update={update} />
            <AssignmentFields
              form={form}
              etiquetaInput={etiquetaInput}
              showTagDropdown={showTagDropdown}
              update={update}
              setEtiquetaInput={setEtiquetaInput}
              setShowTagDropdown={setShowTagDropdown}
              toggleTag={toggleTag}
            />
            <PlanningFields form={form} update={update} />
            <AttachmentField dragOver={dragOver} setDragOver={setDragOver} />
            <LinkedFields
              showLinkedField={showLinkedField}
              linkedRelation={linkedRelation}
              linkedValue={linkedValue}
              setShowLinkedField={setShowLinkedField}
              setLinkedRelation={setLinkedRelation}
              setLinkedValue={setLinkedValue}
            />
            <RestrictionFields form={form} update={update} />
          </div>

          <ModalFooter
            form={form}
            update={update}
            onCancel={handleCancel}
            onSubmit={handleSubmit}
          />
        </div>
      </div>
    </>
  );
}
