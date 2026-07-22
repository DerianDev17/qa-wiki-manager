import { Check, UserRound } from "lucide-react";
import type { GtiAssignableTester } from "@/types";

interface TesterSelectionListProps {
  testers: GtiAssignableTester[];
  selectedIds: number[];
  onChange: (selectedIds: number[]) => void;
  disabled?: boolean;
}

export function TesterSelectionList({
  testers,
  selectedIds,
  onChange,
  disabled = false,
}: TesterSelectionListProps) {
  const selected = new Set(selectedIds);

  const toggleTester = (testerId: number) => {
    onChange(
      selected.has(testerId)
        ? selectedIds.filter((id) => id !== testerId)
        : [...selectedIds, testerId],
    );
  };

  return (
    <div className="max-h-64 space-y-2 overflow-y-auto pr-1" aria-label="Testers QA activos">
      {testers.map((tester) => {
        const isSelected = selected.has(tester.id);
        const initials = tester.nombre
          .split(/\s+/)
          .slice(0, 2)
          .map((part) => part[0])
          .join("")
          .toUpperCase();

        return (
          <label
            key={tester.id}
            className={`group relative flex items-center gap-3 rounded-xl border p-3 transition has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-blue-500 ${
              disabled ? "cursor-not-allowed opacity-60" : "cursor-pointer"
            } ${
              isSelected
                ? "border-blue-500 bg-blue-50/80 ring-2 ring-blue-500/15 dark:bg-blue-950/30"
                : "border-slate-200 hover:border-slate-300 hover:bg-slate-50 dark:border-slate-800 dark:hover:border-slate-700 dark:hover:bg-slate-800/60"
            }`}
          >
            <input
              type="checkbox"
              checked={isSelected}
              disabled={disabled}
              onChange={() => toggleTester(tester.id)}
              className="absolute inset-0 h-full w-full cursor-pointer opacity-0 disabled:cursor-not-allowed"
            />
            <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
              isSelected
                ? "bg-blue-600 text-white"
                : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
            }`}>
              {initials || <UserRound className="h-4 w-4" />}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-semibold text-slate-900 dark:text-white">
                {tester.nombre}{tester.isSelf ? " — mi cuenta" : ""}
              </span>
              <span className="block truncate text-xs text-slate-500">
                @{tester.username} · {tester.email}
              </span>
            </span>
            <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition ${
              isSelected
                ? "border-blue-600 bg-blue-600 text-white"
                : "border-slate-300 bg-white text-transparent dark:border-slate-600 dark:bg-slate-900"
            }`}>
              <Check className="h-3.5 w-3.5" />
            </span>
          </label>
        );
      })}
    </div>
  );
}
