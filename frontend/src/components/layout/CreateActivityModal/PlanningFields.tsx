import { FormField } from "./FormField";
import { SelectField } from "./SelectField";
import { TEAM_OPTIONS, SPRINT_OPTIONS } from "./constants";
import type { FormData } from "./constants";

interface PlanningFieldsProps {
  form: {
    fechaVencimiento: string;
    startDate: string;
    team: string;
    sprint: string;
    storyPoints: string;
  };
  update: (field: keyof FormData, value: any) => void;
}

export function PlanningFields({ form, update }: PlanningFieldsProps) {
  return (
    <>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <FormField label="Fecha de vencimiento">
          <input
            type="date"
            value={form.fechaVencimiento}
            onChange={(e) => update("fechaVencimiento", e.target.value)}
            className="w-full h-9 px-3 text-sm bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/40 focus:border-blue-500"
          />
        </FormField>
        <FormField
          label="Start date"
          helpText="Permite definir la fecha planificada de inicio."
        >
          <input
            type="date"
            value={form.startDate}
            onChange={(e) => update("startDate", e.target.value)}
            className="w-full h-9 px-3 text-sm bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/40 focus:border-blue-500"
          />
        </FormField>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <FormField
          label="Team"
          helpText="Asocia un equipo a esta actividad. Puedes usar este campo para buscar y filtrar actividades por equipo."
        >
          <SelectField
            value={form.team}
            onChange={(v) => update("team", v)}
            options={TEAM_OPTIONS}
            placeholder="Elegir un equipo"
          />
        </FormField>
        <FormField
          label="Sprint"
          helpText="Campo de sprint para organizar actividades QA."
        >
          <SelectField
            value={form.sprint}
            onChange={(v) => update("sprint", v)}
            options={SPRINT_OPTIONS}
            placeholder="Seleccionar sprint"
          />
        </FormField>
      </div>

      <FormField
        label="Story point estimate"
        helpText="Medición de complejidad o tamaño del requerimiento."
      >
        <input
          type="number"
          min="0"
          value={form.storyPoints}
          onChange={(e) => update("storyPoints", e.target.value)}
          placeholder="0"
          className="w-full h-9 px-3 text-sm bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500/40 focus:border-blue-500"
        />
      </FormField>
    </>
  );
}
