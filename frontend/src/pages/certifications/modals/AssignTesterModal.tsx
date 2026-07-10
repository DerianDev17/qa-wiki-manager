import { useState } from "react";

interface AssignTesterModalProps {
  onAssign: (testerName: string) => void;
  onClose: () => void;
}

export function AssignTesterModal({ onAssign, onClose }: AssignTesterModalProps) {
  const [assignForm, setAssignForm] = useState("");

  return (
    <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
      <div className="bg-white dark:bg-gray-900 rounded-xl shadow-2xl border border-gray-200 dark:border-gray-800 w-full max-w-md">
        <div className="p-4 border-b border-gray-200 dark:border-gray-800">
          <h3 className="font-semibold text-gray-900 dark:text-white">Asignar Tester QA</h3>
        </div>
        <div className="p-4">
          <input type="text" value={assignForm} onChange={(e) => setAssignForm(e.target.value)}
            placeholder="Nombre del Tester QA"
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500" />
        </div>
        <div className="p-4 border-t border-gray-200 dark:border-gray-800 flex justify-end gap-2">
          <button onClick={onClose}
            className="px-4 py-2 text-sm text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg">Cancelar</button>
          <button onClick={() => onAssign(assignForm)} disabled={!assignForm}
            className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 disabled:opacity-50">Asignar</button>
        </div>
      </div>
    </div>
  );
}
