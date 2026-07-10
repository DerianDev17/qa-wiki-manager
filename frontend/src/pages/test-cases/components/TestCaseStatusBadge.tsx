import type { GtiTestCaseStatus } from "@/types";

interface TestCaseStatusBadgeProps {
  status: GtiTestCaseStatus;
}

const STATUS_COLORS: Record<string, string> = {
  completo: "bg-green-100 text-green-700",
  fallido: "bg-red-100 text-red-700",
  nuevo: "bg-blue-100 text-blue-700",
  en_proceso: "bg-blue-100 text-blue-700",
  pendiente: "bg-yellow-100 text-yellow-700",
  no_aplica: "bg-gray-100 text-gray-700",
  re_testing: "bg-purple-100 text-purple-700",
  cerrado_con_observacion: "bg-orange-100 text-orange-700",
};

export function TestCaseStatusBadge({ status }: TestCaseStatusBadgeProps) {
  const colorClass = STATUS_COLORS[status] ?? "bg-gray-100 text-gray-700";
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${colorClass}`}>
      {status.replace(/_/g, " ")}
    </span>
  );
}
