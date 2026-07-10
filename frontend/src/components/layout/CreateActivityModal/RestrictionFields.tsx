import { FormField } from "./FormField";
import type { FormData } from "./constants";

interface RestrictionFieldsProps {
  form: {
    flagged: boolean;
  };
  update: (field: keyof FormData, value: any) => void;
}

export function RestrictionFields({ form, update }: RestrictionFieldsProps) {
  return (
    <>
      <FormField label="Restringir a">
        <select
          value=""
          onChange={() => {}}
          className="w-full h-9 px-3 text-sm bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500/40 focus:border-blue-500"
        >
          <option value="" disabled>
            Seleccionar funciones
          </option>
          <option value="qa-lead">QA Lead</option>
          <option value="qa-analyst">QA Analyst</option>
          <option value="developer">Developer</option>
        </select>
      </FormField>

      <FormField
        label="Flagged"
        helpText="Permite marcar actividades con impedimentos o bloqueos."
      >
        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={form.flagged}
            onChange={(e) => update("flagged", e.target.checked)}
            className="w-4 h-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
          />
          <span className="text-sm text-gray-700 dark:text-gray-300">
            Impediment
          </span>
        </label>
      </FormField>
    </>
  );
}
