import { X } from "lucide-react";
import { FormField } from "./FormField";
import { TAG_OPTIONS } from "./constants";
import type { FormData } from "./constants";

interface AssignmentFieldsProps {
  form: {
    asignado: string;
    etiquetas: string[];
    principal: string;
  };
  etiquetaInput: string;
  showTagDropdown: boolean;
  update: (field: keyof FormData, value: any) => void;
  setEtiquetaInput: (v: string) => void;
  setShowTagDropdown: (v: boolean) => void;
  toggleTag: (tag: string) => void;
}

export function AssignmentFields({
  form,
  etiquetaInput,
  showTagDropdown,
  update,
  setEtiquetaInput,
  setShowTagDropdown,
  toggleTag,
}: AssignmentFieldsProps) {
  const availableTags = TAG_OPTIONS.filter((t) => !form.etiquetas.includes(t));

  return (
    <>
      <FormField label="Persona asignada">
        <div className="flex items-center gap-2">
          <input
            type="text"
            value={form.asignado}
            onChange={(e) => update("asignado", e.target.value)}
            placeholder="Nombre de la persona"
            className="flex-1 h-9 px-3 text-sm bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500/40 focus:border-blue-500"
          />
          <button
            type="button"
            onClick={() => update("asignado", "Yo")}
            className="px-3 h-9 text-xs font-medium text-blue-600 hover:text-blue-700 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded-lg border border-gray-200 dark:border-gray-700 shrink-0"
          >
            Asignarme a mí
          </button>
        </div>
      </FormField>

      <FormField label="Etiquetas">
        <div className="relative">
          <div className="flex flex-wrap gap-1.5 mb-1.5">
            {form.etiquetas.map((tag) => (
              <span
                key={tag}
                className="inline-flex items-center gap-1 px-2 py-0.5 bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400 text-xs rounded-full"
              >
                {tag}
                <button
                  onClick={() => toggleTag(tag)}
                  className="hover:text-blue-900 dark:hover:text-blue-200"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            ))}
          </div>
          <div className="relative">
            <input
              type="text"
              value={etiquetaInput}
              onChange={(e) => {
                setEtiquetaInput(e.target.value);
                setShowTagDropdown(true);
              }}
              onFocus={() => setShowTagDropdown(true)}
              placeholder="Seleccionar etiqueta"
              className="w-full h-9 px-3 text-sm bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500/40 focus:border-blue-500"
            />
            {showTagDropdown && availableTags.length > 0 && (
              <div className="absolute top-full left-0 right-0 mt-1 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg z-10 max-h-40 overflow-y-auto">
                {availableTags
                  .filter((t) =>
                    t.toLowerCase().includes(etiquetaInput.toLowerCase())
                  )
                  .map((tag) => (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => {
                        toggleTag(tag);
                        setEtiquetaInput("");
                        setShowTagDropdown(false);
                      }}
                      className="w-full text-left px-3 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700"
                    >
                      {tag}
                    </button>
                  ))}
              </div>
            )}
          </div>
        </div>
      </FormField>

      <FormField
        label="Principal"
        helpText="La jerarquía de tus tipos de actividad determina las actividades que puedes seleccionar aquí."
      >
        <select
          value={form.principal}
          onChange={(e) => update("principal", e.target.value)}
          className="w-full h-9 px-3 text-sm bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/40 focus:border-blue-500"
        >
          <option value="" disabled>
            Seleccionar principal
          </option>
          <option value="Caso de prueba">Caso de prueba</option>
          <option value="Certificación">Certificación</option>
          <option value="Defecto">Defecto</option>
        </select>
      </FormField>
    </>
  );
}
