import { describe, expect, it } from "vitest";
import type { GtiCertification, TimeEntry } from "@/types";
import {
  buildDailySummaries,
  buildProjectSummaries,
  buildTeamSummaries,
  filterEntriesByDateRange,
  getWeekDays,
  secondsForEntry,
  toDateKey,
  totalSeconds,
} from "@/utils/timeAnalytics";

function entry(overrides: Partial<TimeEntry> = {}): TimeEntry {
  return {
    id: 1,
    gti_certification_id: null,
    gti_certification_name: null,
    description: "Prueba funcional",
    start_time: "2026-07-20T08:00:00",
    end_time: "2026-07-20T09:00:00",
    duration_seconds: 3600,
    is_running: false,
    user: "tester@example.com",
    created_at: "2026-07-20T08:00:00",
    updated_at: "2026-07-20T09:00:00",
    ...overrides,
  };
}

function certification(id: number, name: string): GtiCertification {
  return {
    id,
    codigoRequerimiento: `REQ-${id}`,
    nombre: name,
    tipo: "requerimiento_interno",
    solicitante: "Producto",
    responsableFuncional: "Responsable",
    administradorQA: "Administrador",
    testerQA: "Tester",
    estado: "ejecucion_pruebas",
    prioridad: "medium",
    fechaSolicitud: "2026-07-01",
    fechaPlanInicio: "2026-07-02",
    fechaPlanFin: "2026-07-31",
    descripcion: "",
    documentacion: [],
    suspensiones: [],
    leccionesAprendidas: [],
    historialEstado: [],
    etiquetas: [],
    createdAt: "2026-07-01T08:00:00",
    updatedAt: "2026-07-20T09:00:00",
  };
}

describe("timeAnalytics", () => {
  it("normalizes local date keys and builds a Monday-to-Sunday week", () => {
    const sunday = new Date(2026, 6, 19, 15, 30);
    const days = getWeekDays(sunday);

    expect(toDateKey(sunday)).toBe("2026-07-19");
    expect(days).toHaveLength(7);
    expect(days.map((day) => day.key)).toEqual([
      "2026-07-13",
      "2026-07-14",
      "2026-07-15",
      "2026-07-16",
      "2026-07-17",
      "2026-07-18",
      "2026-07-19",
    ]);
  });

  it("uses stored durations and calculates active timers without negative values", () => {
    const now = new Date("2026-07-20T10:01:40");
    const entries = [
      entry({ id: 1, duration_seconds: 90 }),
      entry({ id: 2, duration_seconds: -10 }),
      entry({
        id: 3,
        start_time: "2026-07-20T10:00:00",
        end_time: null,
        duration_seconds: null,
        is_running: true,
      }),
      entry({ id: 4, duration_seconds: null, is_running: false }),
    ];

    expect(entries.map((item) => secondsForEntry(item, now))).toEqual([90, 0, 100, 0]);
    expect(totalSeconds(entries, now)).toBe(190);
  });

  it("groups days in descending order and sorts entries chronologically", () => {
    const summaries = buildDailySummaries([
      entry({ id: 1, start_time: "2026-07-20T11:00:00", duration_seconds: 60 }),
      entry({ id: 2, start_time: "2026-07-21T09:00:00", duration_seconds: 120 }),
      entry({ id: 3, start_time: "2026-07-20T08:00:00", duration_seconds: 180 }),
    ]);

    expect(summaries.map((summary) => summary.dateKey)).toEqual([
      "2026-07-21",
      "2026-07-20",
    ]);
    expect(summaries[1].totalSeconds).toBe(240);
    expect(summaries[1].entries.map((item) => item.id)).toEqual([3, 1]);
  });

  it("builds project summaries including unassigned and zero-time projects", () => {
    const summaries = buildProjectSummaries(
      [certification(1, "Pagos"), certification(2, "Créditos")],
      [
        entry({ id: 1, gti_certification_id: 1, gti_certification_name: "Nombre obsoleto", duration_seconds: 300 }),
        entry({ id: 2, gti_certification_id: 1, duration_seconds: 120, start_time: "2026-07-21T08:00:00" }),
        entry({ id: 3, gti_certification_id: null, duration_seconds: 60 }),
      ]
    );

    expect(summaries.map(({ id, name, totalSeconds, entriesCount }) => ({ id, name, totalSeconds, entriesCount }))).toEqual([
      { id: 1, name: "Pagos", totalSeconds: 420, entriesCount: 2 },
      { id: null, name: "Sin proyecto", totalSeconds: 60, entriesCount: 1 },
      { id: 2, name: "Créditos", totalSeconds: 0, entriesCount: 0 },
    ]);
    expect(summaries[0].lastEntryAt).toBe("2026-07-21T08:00:00");
  });

  it("groups team members and filters an inclusive date range", () => {
    const entries = [
      entry({ id: 1, user: "ana@example.com", start_time: "2026-07-20T00:00:00", duration_seconds: 120 }),
      entry({ id: 2, user: "ana@example.com", start_time: "2026-07-21T23:59:59", duration_seconds: 60 }),
      entry({ id: 3, user: "Equipo QA", start_time: "2026-07-22T00:00:00", duration_seconds: 300 }),
      entry({ id: 4, user: "", start_time: "2026-07-19T23:59:59", duration_seconds: 30 }),
    ];

    expect(filterEntriesByDateRange(entries, "2026-07-20", "2026-07-21").map((item) => item.id)).toEqual([1, 2]);
    expect(buildTeamSummaries(entries).map(({ name, email, totalSeconds, entriesCount }) => ({ name, email, totalSeconds, entriesCount }))).toEqual([
      { name: "Equipo QA", email: "", totalSeconds: 300, entriesCount: 1 },
      { name: "ana", email: "ana@example.com", totalSeconds: 180, entriesCount: 2 },
      { name: "Sin usuario", email: "", totalSeconds: 30, entriesCount: 1 },
    ]);
  });
});
