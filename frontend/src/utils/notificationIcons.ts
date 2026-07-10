import { Bell, Shield, Bug, Clock, CheckCircle2, AlertTriangle } from "lucide-react";
import type { NotificationType } from "@/hooks/useNotifications";

const ICON_MAP: Record<NotificationType, typeof Bell> = {
  "cert-pending": Shield,
  "cert-completed": Shield,
  "cert-overdue": AlertTriangle,
  "defect-new": Bug,
  "defect-critical": Bug,
  "deadline-approaching": Clock,
  "case-assigned": CheckCircle2,
};

export function getNotificationIcon(type: NotificationType) {
  return ICON_MAP[type] ?? Bell;
}