import { useCallback, useEffect, useState } from "react";

const STORAGE_KEY = "qa-wiki-assignments";

export type AssignmentStatus =
  | "Tareas por hacer"
  | "En progreso"
  | "En revisión"
  | "Bloqueado"
  | "Aprobado"
  | "Rechazado";

export type AssignmentPriority = "alta" | "media" | "baja";

export interface Assignment {
  id: number;
  title: string;
  description: string;
  type: string;
  status: AssignmentStatus;
  priority: AssignmentPriority;
  assignedTo: string;
  assignedBy: string;
  spaceId?: number;
  certificationId?: number;
  certificationName?: string;
  dueDate?: string;
  createdAt: number;
  updatedAt: number;
}

function loadAssignments(): Assignment[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    return JSON.parse(raw);
  } catch {
    return [];
  }
}

function saveAssignments(items: Assignment[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
}

let nextId = Date.now();

export function useAssignments() {
  const [assignments, setAssignments] = useState<Assignment[]>(loadAssignments);

  useEffect(() => {
    const handler = () => setAssignments(loadAssignments());
    window.addEventListener("storage", handler);
    return () => window.removeEventListener("storage", handler);
  }, []);

  const createAssignment = useCallback(
    (data: Omit<Assignment, "id" | "createdAt" | "updatedAt">) => {
      const now = Date.now();
      const newAssignment: Assignment = {
        ...data,
        id: nextId++,
        createdAt: now,
        updatedAt: now,
      };
      setAssignments((prev) => {
        const next = [newAssignment, ...prev];
        saveAssignments(next);
        return next;
      });
      return newAssignment;
    },
    []
  );

  const updateStatus = useCallback(
    (id: number, status: AssignmentStatus) => {
      setAssignments((prev) => {
        const next = prev.map((a) =>
          a.id === id ? { ...a, status, updatedAt: Date.now() } : a
        );
        saveAssignments(next);
        return next;
      });
    },
    []
  );

  const getByUser = useCallback(
    (user: string) => assignments.filter((a) => a.assignedTo === user),
    [assignments]
  );

  return {
    assignments,
    createAssignment,
    updateStatus,
    getByUser,
  };
}
