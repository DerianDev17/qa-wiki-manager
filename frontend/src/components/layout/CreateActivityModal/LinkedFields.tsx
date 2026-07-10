import { Plus } from "lucide-react";
import { FormField } from "./FormField";

interface LinkedFieldsProps {
  showLinkedField: boolean;
  linkedRelation: string;
  linkedValue: string;
  setShowLinkedField: (v: boolean) => void;
  setLinkedRelation: (v: string) => void;
  setLinkedValue: (v: string) => void;
}

export function LinkedFields({
  showLinkedField,
  linkedRelation,
  linkedValue,
  setShowLinkedField,
  setLinkedRelation,
  setLinkedValue,
}: LinkedFieldsProps) {
  return (
    <FormField label="Actividades vinculadas">
      {showLinkedField && (
        <div className="flex items-center gap-2 mb-2">
          <select
            value={linkedRelation}
            onChange={(e) => setLinkedRelation(e.target.value)}
            className="h-8 px-2 text-xs bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded text-gray-700 dark:text-gray-300"
          >
            <option value="blocks">blocks</option>
            <option value="is blocked by">is blocked by</option>
            <option value="relates to">relates to</option>
            <option value="duplicates">duplicates</option>
          </select>
          <input
            type="text"
            value={linkedValue}
            onChange={(e) => setLinkedValue(e.target.value)}
            placeholder="Escribe, busca o pega una URL"
            className="flex-1 h-8 px-3 text-xs bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500/40"
          />
        </div>
      )}
      <button
        type="button"
        onClick={() => setShowLinkedField(!showLinkedField)}
        className="flex items-center gap-1.5 text-sm text-blue-600 hover:text-blue-700 dark:text-blue-400"
      >
        <Plus className="w-4 h-4" />
        {showLinkedField ? "Quitar vinculación" : "Vincular actividad"}
      </button>
    </FormField>
  );
}
