import type { GtiCertification, TimeEntry } from "@/types";

export interface WeekDay {
  date: Date;
  key: string;
  label: string;
  shortLabel: string;
}

export interface DailySummary {
  dateKey: string;
  label: string;
  totalSeconds: number;
  entries: TimeEntry[];
}

export interface ProjectSummary {
  id: number | null;
  name: string;
  totalSeconds: number;
  entriesCount: number;
  lastEntryAt: string | null;
}

export interface TeamSummary {
  name: string;
  email: string;
  totalSeconds: number;
  entriesCount: number;
  lastEntryAt: string | null;
}

const DAY_MS = 24 * 60 * 60 * 1000;

export function toDateKey(value: string | Date): string {
  const date = value instanceof Date ? value : new Date(value);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function getWeekDays(anchor = new Date()): WeekDay[] {
  const start = new Date(anchor);
  start.setHours(0, 0, 0, 0);
  const day = start.getDay();
  const mondayOffset = day === 0 ? -6 : 1 - day;
  start.setDate(start.getDate() + mondayOffset);

  return Array.from({ length: 7 }, (_, index) => {
    const date = new Date(start.getTime() + index * DAY_MS);
    return {
      date,
      key: toDateKey(date),
      label: date.toLocaleDateString("es-EC", { weekday: "long", day: "2-digit", month: "short" }),
      shortLabel: date.toLocaleDateString("es-EC", { weekday: "short", day: "2-digit" }),
    };
  });
}

export function secondsForEntry(entry: TimeEntry, now = new Date()): number {
  if (entry.duration_seconds !== null && entry.duration_seconds !== undefined) {
    return Math.max(0, entry.duration_seconds);
  }
  if (entry.is_running) {
    const start = new Date(entry.start_time).getTime();
    return Math.max(0, Math.floor((now.getTime() - start) / 1000));
  }
  return 0;
}

export function totalSeconds(entries: TimeEntry[], now = new Date()): number {
  return entries.reduce((sum, entry) => sum + secondsForEntry(entry, now), 0);
}

export function buildDailySummaries(entries: TimeEntry[], now = new Date()): DailySummary[] {
  const groups = new Map<string, TimeEntry[]>();
  for (const entry of entries) {
    const key = toDateKey(entry.start_time);
    groups.set(key, [...(groups.get(key) ?? []), entry]);
  }

  return Array.from(groups.entries())
    .map(([dateKey, dayEntries]) => ({
      dateKey,
      label: new Date(`${dateKey}T00:00:00`).toLocaleDateString("es-EC", {
        weekday: "long",
        day: "2-digit",
        month: "long",
      }),
      totalSeconds: totalSeconds(dayEntries, now),
      entries: [...dayEntries].sort((a, b) => new Date(a.start_time).getTime() - new Date(b.start_time).getTime()),
    }))
    .sort((a, b) => b.dateKey.localeCompare(a.dateKey));
}

export function buildProjectSummaries(
  gtiCertifications: GtiCertification[],
  entries: TimeEntry[],
  now = new Date()
): ProjectSummary[] {
  const byProject = new Map<number | null, ProjectSummary>();

  for (const cert of gtiCertifications) {
    byProject.set(cert.id, {
      id: cert.id,
      name: cert.nombre,
      totalSeconds: 0,
      entriesCount: 0,
      lastEntryAt: null,
    });
  }

  for (const entry of entries) {
    let id: number | null;
    let name: string;

    if (entry.gti_certification_id) {
      id = entry.gti_certification_id;
      name = entry.gti_certification_name || "Sin proyecto";
    } else {
      id = null;
      name = "Sin proyecto";
    }

    const current = byProject.get(id) ?? {
      id,
      name,
      totalSeconds: 0,
      entriesCount: 0,
      lastEntryAt: null,
    };
    current.totalSeconds += secondsForEntry(entry, now);
    current.entriesCount += 1;
    if (!current.lastEntryAt || new Date(entry.start_time) > new Date(current.lastEntryAt)) {
      current.lastEntryAt = entry.start_time;
    }
    byProject.set(id, current);
  }

  return Array.from(byProject.values()).sort((a, b) => b.totalSeconds - a.totalSeconds || a.name.localeCompare(b.name));
}

export function buildTeamSummaries(entries: TimeEntry[], now = new Date()): TeamSummary[] {
  const byUser = new Map<string, TeamSummary>();

  for (const entry of entries) {
    const user = entry.user || "Sin usuario";
    const email = user.includes("@") ? user : "";
    const name = email ? user.split("@")[0] : user;
    const current = byUser.get(user) ?? {
      name,
      email,
      totalSeconds: 0,
      entriesCount: 0,
      lastEntryAt: null,
    };
    current.totalSeconds += secondsForEntry(entry, now);
    current.entriesCount += 1;
    if (!current.lastEntryAt || new Date(entry.start_time) > new Date(current.lastEntryAt)) {
      current.lastEntryAt = entry.start_time;
    }
    byUser.set(user, current);
  }

  return Array.from(byUser.values()).sort((a, b) => b.totalSeconds - a.totalSeconds || a.name.localeCompare(b.name));
}

export function filterEntriesByDateRange(entries: TimeEntry[], fromDate: string, toDate: string): TimeEntry[] {
  const from = new Date(`${fromDate}T00:00:00`).getTime();
  const to = new Date(`${toDate}T23:59:59`).getTime();
  return entries.filter((entry) => {
    const time = new Date(entry.start_time).getTime();
    return time >= from && time <= to;
  });
}
