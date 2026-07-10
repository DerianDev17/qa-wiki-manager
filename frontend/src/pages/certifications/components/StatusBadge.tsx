import { STATUS_COLORS, STATUS_LABELS } from "../constants";
import type { GtiCertificationStatus } from "@/types";

interface StatusBadgeProps {
  status: GtiCertificationStatus;
  size?: "sm" | "md";
}

export function StatusBadge({ status, size = "sm" }: StatusBadgeProps) {
  const sizeClasses = size === "sm"
    ? "px-2 py-0.5 text-xs"
    : "px-2.5 py-0.5 text-xs";

  return (
    <span className={`inline-flex items-center rounded-full font-medium ${sizeClasses} ${STATUS_COLORS[status]}`}>
      {STATUS_LABELS[status]}
    </span>
  );
}
