import { useCallback, useEffect, useMemo, useState } from "react";
import { useGtiStore } from "@/store/gtiStore";

const STORAGE_KEY = "qa-wiki-notifications-read";

export type NotificationType =
  | "cert-pending"
  | "cert-overdue"
  | "cert-completed"
  | "defect-new"
  | "defect-critical"
  | "case-assigned"
  | "deadline-approaching";

export interface Notification {
  id: string;
  type: NotificationType;
  title: string;
  description: string;
  href: string;
  timestamp: string;
  iconType: "certification" | "defect" | "test-case" | "deadline";
  read: boolean;
}

function loadReadIds(): Set<string> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return new Set();
    return new Set(JSON.parse(raw));
  } catch {
    return new Set();
  }
}

function saveReadIds(ids: Set<string>) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify([...ids]));
}

export function useNotifications() {
  const certifications = useGtiStore((s) => s.certifications);
  const testCases = useGtiStore((s) => s.testCases);
  const defects = useGtiStore((s) => s.defects);
  const [readIds, setReadIds] = useState<Set<string>>(loadReadIds);
  const [lastUpdate, setLastUpdate] = useState(Date.now());

  useEffect(() => {
    const handler = () => setReadIds(loadReadIds());
    window.addEventListener("storage", handler);
    return () => window.removeEventListener("storage", handler);
  }, []);

  const notifications = useMemo(() => {
    const now = new Date();
    const result: Notification[] = [];

    for (const cert of certifications) {
      const totalCases = testCases.filter(
        (tc) => tc.certificationId === cert.id
      ).length;
      const pendingCases = testCases.filter(
        (tc) => tc.certificationId === cert.id && tc.estado === "pendiente"
      ).length;
      const completedCases = testCases.filter(
        (tc) => tc.certificationId === cert.id && tc.estado === "completo"
      ).length;

      if (pendingCases > 0) {
        result.push({
          id: `cert-pending-${cert.id}`,
          type: "cert-pending",
          title: cert.nombre,
          description: `${pendingCases} caso${pendingCases > 1 ? "s" : ""} pendiente${pendingCases > 1 ? "s" : ""} de ${totalCases} total`,
          href: `/certifications/${cert.id}`,
          timestamp: cert.updatedAt || cert.createdAt,
          iconType: "certification",
          read: readIds.has(`cert-pending-${cert.id}`),
        });
      }

      if (cert.estado === "certificada") {
        result.push({
          id: `cert-completed-${cert.id}`,
          type: "cert-completed",
          title: cert.nombre,
          description: `Certificación completada — ${completedCases}/${totalCases} casos aprobados`,
          href: `/certifications/${cert.id}`,
          timestamp: cert.updatedAt || cert.createdAt,
          iconType: "certification",
          read: readIds.has(`cert-completed-${cert.id}`),
        });
      }

      if (cert.fechaPlanFin) {
        const planEnd = new Date(cert.fechaPlanFin);
        const daysLeft = Math.ceil(
          (planEnd.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)
        );
        if (daysLeft > 0 && daysLeft <= 7 && cert.estado !== "certificada") {
          result.push({
            id: `cert-deadline-${cert.id}`,
            type: "deadline-approaching",
            title: cert.nombre,
            description: `Vence en ${daysLeft} día${daysLeft > 1 ? "s" : ""}`,
            href: `/certifications/${cert.id}`,
            timestamp: cert.updatedAt || cert.createdAt,
            iconType: "deadline",
            read: readIds.has(`cert-deadline-${cert.id}`),
          });
        }
        if (daysLeft < 0 && cert.estado !== "certificada") {
          result.push({
            id: `cert-overdue-${cert.id}`,
            type: "cert-overdue",
            title: cert.nombre,
            description: `Vencida hace ${Math.abs(daysLeft)} día${Math.abs(daysLeft) > 1 ? "s" : ""}`,
            href: `/certifications/${cert.id}`,
            timestamp: cert.updatedAt || cert.createdAt,
            iconType: "certification",
            read: readIds.has(`cert-overdue-${cert.id}`),
          });
        }
      }
    }

    const newDefects = defects.filter(
      (d) => d.estado === "nuevo" || d.estado === "en_revision"
    );
    if (newDefects.length > 0) {
      const latestNew = [...newDefects].sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      )[0];
      result.push({
        id: "defects-new",
        type: "defect-new",
        title: `${newDefects.length} defecto${newDefects.length > 1 ? "s" : ""} nuevo${newDefects.length > 1 ? "s" : ""}`,
        description: `Hay ${newDefects.length} defecto${newDefects.length > 1 ? "s" : ""} sin atender`,
        href: "/defects",
        timestamp: latestNew.createdAt,
        iconType: "defect",
        read: readIds.has("defects-new"),
      });
    }

    const criticalDefects = defects.filter(
      (d) =>
        d.clasificacion === "alto" &&
        d.estado !== "cerrado" &&
        d.estado !== "resuelto"
    );
    if (criticalDefects.length > 0) {
      const latestCritical = [...criticalDefects].sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      )[0];
      result.push({
        id: "defects-critical",
        type: "defect-critical",
        title: `${criticalDefects.length} defecto${criticalDefects.length > 1 ? "s" : ""} cr\u00edtico${criticalDefects.length > 1 ? "s" : ""}`,
        description: `Requieren atenci\u00f3n inmediata`,
        href: "/defects",
        timestamp: latestCritical.createdAt,
        iconType: "defect",
        read: readIds.has("defects-critical"),
      });
    }

    result.sort(
      (a, b) =>
        new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
    );

    return result;
  }, [certifications, testCases, defects, readIds, lastUpdate]);

  useEffect(() => {
    const validIds = new Set(notifications.map((n) => n.id));
    setReadIds((prev) => {
      const cleaned = new Set([...prev].filter((id) => validIds.has(id)));
      if (cleaned.size === prev.size) return prev;
      saveReadIds(cleaned);
      return cleaned;
    });
  }, [notifications]);

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications]
  );

  const markAsRead = useCallback((id: string) => {
    setReadIds((prev) => {
      const next = new Set(prev);
      next.add(id);
      saveReadIds(next);
      return next;
    });
  }, []);

  const markAllAsRead = useCallback(() => {
    setReadIds((prev) => {
      const next = new Set(prev);
      for (const n of notifications) {
        next.add(n.id);
      }
      saveReadIds(next);
      return next;
    });
  }, [notifications]);

  const clearAllRead = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY);
    setReadIds(new Set());
  }, []);

  const refresh = useCallback(() => {
    setLastUpdate(Date.now());
    setReadIds(loadReadIds());
  }, []);

  return {
    notifications,
    unreadCount,
    markAsRead,
    markAllAsRead,
    clearAllRead,
    refresh,
  };
}