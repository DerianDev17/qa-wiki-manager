import { cn } from "@/utils/cn";
import type { FormData } from "./constants";
import { useAppStore } from "@/store/appStore";
import { FormField } from "./FormField";
import { SelectField } from "./SelectField";
import { ACTIVITY_TYPES, STATUS_OPTIONS } from "./constants";

interface BasicFieldsProps {
  form: {
    espacio: string;
    space_id?: number;
    tipoActividad: string;
    estado: string;
    resumen: string;
    descripcion: string;
  };
  errors: Record<string, string>;
  update: (field: keyof FormData, value: any) => void;
}

export function BasicFields({ form, errors, update }: BasicFieldsProps) {
  const { spaces } = useAppStore();

  return (
    <>
      <FormField label="Espacio" required error={errors.espacio}>
        <select
          value={form.space_id ?? ""}
          onChange={(e) => {
            const spaceId = e.target.value ? Number(e.target.value) : undefined;
            const space = spaces.find((s) => s.id === spaceId);
            update("space_id", spaceId);
            update("espacio", space?.name || "");
          }}
          className={cn(
            "w-full h-9 px-3 text-sm bg-white dark:bg-gray-800 border rounded-lg text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/40 focus:border-blue-500",
            errors.espacio
              ? "border-red-400"
              : "border-gray-300 dark:border-gray-600"
          )}
        >
          <option value="" disabled>
            Seleccionar espacio
          </option>
          {spaces.map((s) => (
            <option key={s.id} value={s.id}>
              {s.icon || "📁"} {s.name}
            </option>
          ))}
        </select>
      </FormField>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <FormField label="Tipo de actividad" required>
          <SelectField
            value={form.tipoActividad}
            onChange={(v) => update("tipoActividad", v)}
            options={ACTIVITY_TYPES}
          />
        </FormField>
        <FormField label="Estado">
          <SelectField
            value={form.estado}
            onChange={(v) => update("estado", v)}
            options={STATUS_OPTIONS}
          />
        </FormField>
      </div>

      <FormField label="Resumen" required error={errors.resumen}>
        <input
          type="text"
          value={form.resumen}
          onChange={(e) => update("resumen", e.target.value)}
          placeholder="Breve descripción de la actividad"
          className={cn(
            "w-full h-9 px-3 text-sm bg-white dark:bg-gray-800 border rounded-lg text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500/40 focus:border-blue-500",
            errors.resumen
              ? "border-red-400"
              : "border-gray-300 dark:border-gray-600"
          )}
        />
      </FormField>

      <FormField label="Descripción">
        <textarea
          value={form.descripcion}
          onChange={(e) => update("descripcion", e.target.value)}
          placeholder="Describe el alcance, contexto, pasos o detalle de la actividad QA..."
          rows={4}
          className="w-full px-3 py-2 text-sm bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500/40 focus:border-blue-500 resize-y min-h-[80px]"
        />
      </FormField>
    </>
  );
}
