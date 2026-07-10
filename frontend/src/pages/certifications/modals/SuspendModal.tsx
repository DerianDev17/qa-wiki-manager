import { useState } from "react";
import { SUSPENSION_CAUSES } from "../constants";
import type { GtiSuspensionRecord } from "@/types";

interface SuspendModalProps {
  onSuspend: (cause: GtiSuspensionRecord["cause"], causeLabel: string, detail: string) => void;
  onClose: () => void;
}

export function SuspendModal({ onSuspend, onClose }: SuspendModalProps) {
  const [cause, setCause] = useState<GtiSuspensionRecord["cause"]>("ambiente_qa_inestable");
  const [detail, setDetail] = useState("");

  const handleSuspend = () => {
    if (!detail) return;
    const causeLabel = SUSPENSION_CAUSES.find((c) => c.value === cause)?.label || cause;
    onSuspend(cause, causeLabel, detail);
  };

  return (
    <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
      <div className="bg-white dark:bg-gray-900 rounded-xl shadow-2xl border border-gray-200 dark:border-gray-800 w-full max-w-md">
        <div className="p-4 border-b border-gray-200 dark:border-gray-800">
          <h3 className="font-semibold text-gray-900 dark:text-white">Suspender certificación</h3>
        </div>
        <div className="p-4 space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Causa *</label>
            <select value={cause} onChange={(e) => setCause(e.target.value as GtiSuspensionRecord["cause"])}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white text-sm">
              {SUSPENSION_CAUSES.map((c) => (
                <option key={c.value} value={c.value}>{c.label}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Detalle *</label>
            <textarea rows={3} value={detail} onChange={(e) => setDetail(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white text-sm" placeholder="Describa el motivo de la suspensión" />
          </div>
        </div>
        <div className="p-4 border-t border-gray-200 dark:border-gray-800 flex justify-end gap-2">
          <button onClick={onClose}
            className="px-4 py-2 text-sm text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg">Cancelar</button>
          <button onClick={handleSuspend}
            className="px-4 py-2 text-sm font-medium text-white bg-red-600 rounded-lg hover:bg-red-700">Suspender</button>
        </div>
      </div>
    </div>
  );
}
