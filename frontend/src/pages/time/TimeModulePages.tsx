import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  BarChart3,
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Download,
  FileSpreadsheet,
  Loader2,
  Pencil,
  Play,
  Plus,
  Search,
  Square,
  Trash2,
  Users,
  X,
} from "lucide-react";
import { api } from "@/services/api";
import type { GtiCertification, ManualTimeEntry, TimeEntry, TimeEntryUpdate } from "@/types";
import { formatDuration, formatDurationShort } from "@/utils/formatDuration";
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

const dayMs = 24 * 60 * 60 * 1000;
const calendarStartHour = 7;
const calendarEndHour = 20;

function dateInputValue(date: Date): string {
  return toDateKey(date);
}

function timeValue(value: string): string {
  return new Date(value).toLocaleTimeString("es-EC", { hour: "2-digit", minute: "2-digit" });
}

function weekTitle(days: ReturnType<typeof getWeekDays>): string {
  return `${days[0].date.toLocaleDateString("es-EC", { day: "2-digit", month: "short" })} - ${days[6].date.toLocaleDateString("es-EC", { day: "2-digit", month: "short", year: "numeric" })}`;
}

function useTimeModuleData(anchorDate: Date) {
  const days = useMemo(() => getWeekDays(anchorDate), [anchorDate]);
  const fromDate = days[0].key;
  const toDate = days[6].key;

  const gtiCertificationsQuery = useQuery({
    queryKey: ["gti-certifications"],
    queryFn: () => api.gti.getCertifications(),
  });

  const entriesQuery = useQuery({
    queryKey: ["time-entries", fromDate, toDate],
    queryFn: () =>
      api.timeEntries.getList({
        from_date: `${fromDate}T00:00:00`,
        to_date: `${toDate}T23:59:59`,
        limit: 500,
      }),
  });

  const currentTimerQuery = useQuery({
    queryKey: ["current-timer"],
    queryFn: () => api.timeEntries.getCurrent(),
    refetchInterval: (query: any) => {
      const data = query.state.data as TimeEntry | null | undefined;
      return data?.is_running ? 5000 : false;
    },
  });

  return {
    days,
    fromDate,
    toDate,
    gtiCertifications: gtiCertificationsQuery.data ?? [],
    entries: entriesQuery.data ?? [],
    currentTimer: currentTimerQuery.data,
    isLoading: entriesQuery.isLoading || gtiCertificationsQuery.isLoading,
  };
}

function Shell({
  title,
  subtitle,
  anchorDate,
  setAnchorDate,
  children,
  actions,
}: {
  title: string;
  subtitle: string;
  anchorDate: Date;
  setAnchorDate: (date: Date) => void;
  children: React.ReactNode;
  actions?: React.ReactNode;
}) {
  const days = useMemo(() => getWeekDays(anchorDate), [anchorDate]);
  return (
    <div className="min-h-full bg-slate-100/80 dark:bg-gray-950">
      <div className="px-6 py-5 border-b border-slate-200 dark:border-gray-800 bg-white/80 dark:bg-gray-900/80">
        <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
          <div>
            <h1 className="text-2xl font-semibold text-slate-800 dark:text-white">{title}</h1>
            <p className="text-sm text-slate-500 dark:text-gray-400 mt-1">{subtitle}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {actions}
            <div className="flex items-center border border-slate-300 dark:border-gray-700 bg-white dark:bg-gray-900">
              <button
                className="h-10 w-10 flex items-center justify-center text-slate-500 hover:bg-slate-50 dark:hover:bg-gray-800"
                onClick={() => setAnchorDate(new Date(anchorDate.getTime() - 7 * dayMs))}
                title="Semana anterior"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <div className="h-10 min-w-[190px] px-3 flex items-center justify-center gap-2 text-sm text-slate-700 dark:text-gray-200 border-x border-slate-300 dark:border-gray-700">
                <CalendarDays className="h-4 w-4 text-slate-400" />
                {weekTitle(days)}
              </div>
              <button
                className="h-10 w-10 flex items-center justify-center text-slate-500 hover:bg-slate-50 dark:hover:bg-gray-800"
                onClick={() => setAnchorDate(new Date(anchorDate.getTime() + 7 * dayMs))}
                title="Semana siguiente"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </div>
      <div className="p-5 lg:p-6">{children}</div>
    </div>
  );
}

function CertSelect({
  value,
  onChange,
  gtiCertifications,
  disabled,
}: {
  value: string;
  onChange: (value: string) => void;
  gtiCertifications: GtiCertification[];
  disabled?: boolean;
}) {
  const options = useMemo(
    () => [...gtiCertifications].sort((a, b) => a.nombre.localeCompare(b.nombre)),
    [gtiCertifications]
  );

  return (
    <select
      value={value}
      onChange={(event) => onChange(event.target.value)}
      disabled={disabled}
      className="h-10 min-w-[170px] border border-slate-300 dark:border-gray-700 bg-white dark:bg-gray-900 px-3 text-sm text-slate-700 dark:text-gray-100 disabled:opacity-50"
    >
      <option value="">Sin proyecto</option>
      {options.map((option) => (
        <option key={option.id} value={option.id}>
          {option.nombre}
        </option>
      ))}
    </select>
  );
}

function EmptyState({ icon, title, text }: { icon: React.ReactNode; title: string; text: string }) {
  return (
    <div className="py-14 text-center text-slate-500 dark:text-gray-400">
      <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center text-slate-300 dark:text-gray-600">{icon}</div>
      <p className="font-medium text-slate-700 dark:text-gray-200">{title}</p>
      <p className="mt-1 text-sm">{text}</p>
    </div>
  );
}

function TimeEntryRow({
  entry,
  onEdit,
  onDelete,
}: {
  entry: TimeEntry;
  onEdit: (entry: TimeEntry) => void;
  onDelete: (id: number) => void;
}) {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)_130px_120px_110px_70px] items-center gap-3 border-t border-slate-200 dark:border-gray-800 bg-white dark:bg-gray-900 px-5 py-3 text-sm">
      <div className="min-w-0">
        <div className="truncate font-medium text-slate-800 dark:text-white">
          {entry.description || "Sin descripcion"}
        </div>
        <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500">
          {entry.gti_certification_name && <span className="text-cyan-700 dark:text-cyan-300">{entry.gti_certification_name}</span>}
        </div>
      </div>
      <div className="text-slate-600 dark:text-gray-300">
        {timeValue(entry.start_time)} {entry.end_time ? `- ${timeValue(entry.end_time)}` : "- en curso"}
      </div>
      <div className="font-mono font-semibold text-slate-900 dark:text-white">
        {entry.is_running ? "En curso" : formatDuration(secondsForEntry(entry))}
      </div>
      <div className="text-xs text-slate-500 truncate">{entry.user}</div>
      <div className="flex justify-end gap-1">
        {!entry.is_running && (
          <>
            <button onClick={() => onEdit(entry)} className="p-2 text-slate-400 hover:text-blue-600" title="Editar">
              <Pencil className="h-4 w-4" />
            </button>
            <button onClick={() => onDelete(entry.id)} className="p-2 text-slate-400 hover:text-red-600" title="Eliminar">
              <Trash2 className="h-4 w-4" />
            </button>
          </>
        )}
      </div>
    </div>
  );
}

function EditModal({
  entry,
  onClose,
  gtiCertifications,
}: {
  entry: TimeEntry | null;
  onClose: () => void;
  gtiCertifications: GtiCertification[];
}) {
  const queryClient = useQueryClient();
  const [form, setForm] = useState({ description: "", startDate: "", startTime: "", endDate: "", endTime: "", projectValue: "" });

  useEffect(() => {
    if (!entry) return;
    const start = entry.start_time.slice(0, 16);
    const end = entry.end_time?.slice(0, 16) ?? start;
    setForm({
      description: entry.description || "",
      startDate: start.slice(0, 10),
      startTime: start.slice(11, 16),
      endDate: end.slice(0, 10),
      endTime: end.slice(11, 16),
      projectValue: entry.gti_certification_id ? String(entry.gti_certification_id) : "",
    });
  }, [entry]);

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: TimeEntryUpdate }) => api.timeEntries.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["time-entries"] });
      onClose();
    },
  });

  if (!entry) return null;

  const save = () => {
    const start = `${form.startDate}T${form.startTime}:00`;
    const end = `${form.endDate}T${form.endTime}:00`;
    const duration = Math.max(0, Math.floor((new Date(end).getTime() - new Date(start).getTime()) / 1000));
    updateMutation.mutate({
      id: entry.id,
      data: {
        gti_certification_id: form.projectValue ? Number(form.projectValue) : null,
        description: form.description || undefined,
        start_time: start,
        end_time: end,
        duration_seconds: duration,
      },
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 px-4">
      <div className="w-full max-w-lg bg-white dark:bg-gray-900 shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-200 dark:border-gray-800 px-5 py-4">
          <h3 className="font-semibold text-slate-800 dark:text-white">Editar entrada</h3>
          <button onClick={onClose} className="p-1 text-slate-400 hover:text-slate-700">
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="grid grid-cols-2 gap-4 p-5">
          <label className="col-span-2 text-sm text-slate-600 dark:text-gray-300">
            Descripcion
            <input
              value={form.description}
              onChange={(event) => setForm({ ...form, description: event.target.value })}
              className="mt-1 h-10 w-full border border-slate-300 dark:border-gray-700 bg-white dark:bg-gray-950 px-3 text-slate-900 dark:text-white"
            />
          </label>
          <label className="col-span-2 text-sm text-slate-600 dark:text-gray-300">
            Proyecto
            <CertSelect value={form.projectValue} onChange={(value) => setForm({ ...form, projectValue: value })} gtiCertifications={gtiCertifications} />
          </label>
          <label className="text-sm text-slate-600 dark:text-gray-300">
            Fecha inicio
            <input type="date" value={form.startDate} onChange={(event) => setForm({ ...form, startDate: event.target.value })} className="mt-1 h-10 w-full border border-slate-300 dark:border-gray-700 bg-white dark:bg-gray-950 px-3" />
          </label>
          <label className="text-sm text-slate-600 dark:text-gray-300">
            Hora inicio
            <input type="time" value={form.startTime} onChange={(event) => setForm({ ...form, startTime: event.target.value })} className="mt-1 h-10 w-full border border-slate-300 dark:border-gray-700 bg-white dark:bg-gray-950 px-3" />
          </label>
          <label className="text-sm text-slate-600 dark:text-gray-300">
            Fecha fin
            <input type="date" value={form.endDate} onChange={(event) => setForm({ ...form, endDate: event.target.value })} className="mt-1 h-10 w-full border border-slate-300 dark:border-gray-700 bg-white dark:bg-gray-950 px-3" />
          </label>
          <label className="text-sm text-slate-600 dark:text-gray-300">
            Hora fin
            <input type="time" value={form.endTime} onChange={(event) => setForm({ ...form, endTime: event.target.value })} className="mt-1 h-10 w-full border border-slate-300 dark:border-gray-700 bg-white dark:bg-gray-950 px-3" />
          </label>
        </div>
        <div className="flex justify-end gap-2 border-t border-slate-200 dark:border-gray-800 px-5 py-4">
          <button onClick={onClose} className="h-10 px-4 text-sm text-slate-600 hover:bg-slate-100 dark:text-gray-300 dark:hover:bg-gray-800">
            Cancelar
          </button>
          <button onClick={save} disabled={updateMutation.isPending} className="h-10 px-4 text-sm bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50">
            {updateMutation.isPending ? "Guardando..." : "Guardar"}
          </button>
        </div>
      </div>
    </div>
  );
}

export function TimeTrackerPage() {
  const queryClient = useQueryClient();
  const [anchorDate, setAnchorDate] = useState(new Date());
  const { days, gtiCertifications, entries, currentTimer, isLoading } = useTimeModuleData(anchorDate);
  const [description, setDescription] = useState("");
  const [selectedProject, setSelectedProject] = useState("");
  const [elapsed, setElapsed] = useState(0);
  const [showManual, setShowManual] = useState(false);
  const [editingEntry, setEditingEntry] = useState<TimeEntry | null>(null);
  const [manualForm, setManualForm] = useState({
    description: "",
    start_date: dateInputValue(new Date()),
    start_time: "09:00",
    end_date: dateInputValue(new Date()),
    end_time: "10:00",
    project_value: "",
  });

  useEffect(() => {
    if (!currentTimer?.is_running) {
      setElapsed(0);
      return;
    }
    const update = () => setElapsed(secondsForEntry(currentTimer));
    update();
    const interval = window.setInterval(update, 1000);
    return () => window.clearInterval(interval);
  }, [currentTimer]);

  const startMutation = useMutation({
    mutationFn: () =>
      api.timeEntries.startTimer({
        description: description || undefined,
        gti_certification_id: selectedProject ? Number(selectedProject) : undefined,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["current-timer"] });
      queryClient.invalidateQueries({ queryKey: ["time-entries"] });
      setDescription("");
      setSelectedProject("");
    },
  });

  const stopMutation = useMutation({
    mutationFn: () => api.timeEntries.stopTimer(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["current-timer"] });
      queryClient.invalidateQueries({ queryKey: ["time-entries"] });
    },
  });

  const manualMutation = useMutation({
    mutationFn: (data: ManualTimeEntry) => api.timeEntries.createManual(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["time-entries"] });
      setShowManual(false);
      setManualForm({
        description: "",
        start_date: dateInputValue(new Date()),
        start_time: "09:00",
        end_date: dateInputValue(new Date()),
        end_time: "10:00",
        project_value: "",
      });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => api.timeEntries.delete(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["time-entries"] }),
  });

  const dailySummaries = useMemo(() => buildDailySummaries(entries), [entries]);
  const weekSeconds = totalSeconds(entries);

  const createManual = () => {
    manualMutation.mutate({
      description: manualForm.description || undefined,
      start_time: `${manualForm.start_date}T${manualForm.start_time}:00`,
      end_time: `${manualForm.end_date}T${manualForm.end_time}:00`,
      gti_certification_id: manualForm.project_value ? Number(manualForm.project_value) : undefined,
    });
  };

  return (
    <Shell title="Time Tracker" subtitle="Registra y revisa tus actividades QA de la semana." anchorDate={anchorDate} setAnchorDate={setAnchorDate}>
      <div className="mb-5 bg-white dark:bg-gray-900 shadow-sm ring-1 ring-slate-200 dark:ring-gray-800">
        <div className="flex flex-col gap-3 border-b border-slate-200 dark:border-gray-800 p-4 xl:flex-row xl:items-center">
          <input
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            disabled={!!currentTimer?.is_running}
            placeholder={currentTimer?.is_running ? "Timer en curso..." : "En que estas trabajando?"}
            className="h-11 min-w-0 flex-1 border border-slate-300 dark:border-gray-700 bg-white dark:bg-gray-950 px-4 text-sm text-slate-900 dark:text-white disabled:opacity-50"
          />
          {!currentTimer?.is_running && (
            <CertSelect value={selectedProject} onChange={setSelectedProject} gtiCertifications={gtiCertifications} />
          )}
          <div className="flex items-center gap-3">
            <div className="min-w-[112px] text-right font-mono text-lg font-bold text-slate-800 dark:text-white">
              {currentTimer?.is_running ? formatDuration(elapsed) : "00:00:00"}
            </div>
            {currentTimer?.is_running ? (
              <button onClick={() => stopMutation.mutate()} disabled={stopMutation.isPending} className="h-10 px-4 bg-red-600 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-50">
                <Square className="mr-2 inline h-4 w-4" />
                Detener
              </button>
            ) : (
              <button onClick={() => startMutation.mutate()} disabled={startMutation.isPending} className="h-10 px-4 bg-blue-600 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50">
                <Play className="mr-2 inline h-4 w-4" />
                Iniciar
              </button>
            )}
          </div>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-50 dark:bg-gray-950 px-4 py-3">
          <div className="text-sm text-slate-600 dark:text-gray-300">
            Total semana: <span className="font-mono font-semibold text-slate-900 dark:text-white">{formatDuration(weekSeconds)}</span>
          </div>
          <button onClick={() => setShowManual(!showManual)} className="h-9 px-3 text-sm bg-slate-800 text-white hover:bg-slate-700 dark:bg-gray-700">
            <Plus className="mr-2 inline h-4 w-4" />
            {showManual ? "Cerrar registro manual" : "Agregar tiempo manual"}
          </button>
        </div>
        {showManual && (
          <div className="grid gap-3 border-t border-slate-200 dark:border-gray-800 p-4 md:grid-cols-2 xl:grid-cols-6">
            <input value={manualForm.description} onChange={(event) => setManualForm({ ...manualForm, description: event.target.value })} placeholder="Descripcion" className="h-10 border border-slate-300 dark:border-gray-700 bg-white dark:bg-gray-950 px-3 text-sm xl:col-span-2" />
            <input type="date" value={manualForm.start_date} onChange={(event) => setManualForm({ ...manualForm, start_date: event.target.value })} className="h-10 border border-slate-300 dark:border-gray-700 bg-white dark:bg-gray-950 px-3 text-sm" />
            <input type="time" value={manualForm.start_time} onChange={(event) => setManualForm({ ...manualForm, start_time: event.target.value })} className="h-10 border border-slate-300 dark:border-gray-700 bg-white dark:bg-gray-950 px-3 text-sm" />
            <input type="date" value={manualForm.end_date} onChange={(event) => setManualForm({ ...manualForm, end_date: event.target.value })} className="h-10 border border-slate-300 dark:border-gray-700 bg-white dark:bg-gray-950 px-3 text-sm" />
            <input type="time" value={manualForm.end_time} onChange={(event) => setManualForm({ ...manualForm, end_time: event.target.value })} className="h-10 border border-slate-300 dark:border-gray-700 bg-white dark:bg-gray-950 px-3 text-sm" />
            <CertSelect value={manualForm.project_value} onChange={(value) => setManualForm({ ...manualForm, project_value: value })} gtiCertifications={gtiCertifications} />
            <button onClick={createManual} disabled={manualMutation.isPending} className="h-10 bg-blue-600 px-4 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50">
              {manualMutation.isPending ? "Guardando..." : "Guardar"}
            </button>
          </div>
        )}
      </div>

      <div className="bg-white dark:bg-gray-900 shadow-sm ring-1 ring-slate-200 dark:ring-gray-800">
        <div className="flex items-center justify-between bg-slate-200/70 dark:bg-gray-800 px-5 py-3">
          <span className="text-sm font-medium text-slate-600 dark:text-gray-300">Esta semana</span>
          <span className="font-mono font-semibold text-slate-900 dark:text-white">{formatDuration(weekSeconds)}</span>
        </div>
        {isLoading ? (
          <div className="py-12 text-center"><Loader2 className="mx-auto h-6 w-6 animate-spin text-slate-400" /></div>
        ) : dailySummaries.length === 0 ? (
          <EmptyState icon={<Clock className="h-9 w-9" />} title="Sin registros" text="Todavia no hay entradas para esta semana." />
        ) : (
          dailySummaries.map((summary) => (
            <div key={summary.dateKey}>
              <div className="flex items-center justify-between border-t border-slate-200 dark:border-gray-800 bg-slate-100 dark:bg-gray-950 px-5 py-3">
                <span className="text-sm capitalize text-slate-500 dark:text-gray-400">{summary.label}</span>
                <span className="text-sm">
                  Total: <span className="font-mono font-semibold text-slate-900 dark:text-white">{formatDuration(summary.totalSeconds)}</span>
                </span>
              </div>
              {summary.entries.map((entry) => (
                <TimeEntryRow key={entry.id} entry={entry} onEdit={setEditingEntry} onDelete={(id) => deleteMutation.mutate(id)} />
              ))}
            </div>
          ))
        )}
      </div>
      <EditModal entry={editingEntry} onClose={() => setEditingEntry(null)} gtiCertifications={gtiCertifications} />
    </Shell>
  );
}

export function TimeCalendarPage() {
  const [anchorDate, setAnchorDate] = useState(new Date());
  const { days, entries, isLoading } = useTimeModuleData(anchorDate);
  const entriesByDay = useMemo(() => {
    const map = new Map<string, TimeEntry[]>();
    for (const entry of entries) {
      const key = toDateKey(entry.start_time);
      map.set(key, [...(map.get(key) ?? []), entry]);
    }
    return map;
  }, [entries]);
  const hours = Array.from({ length: calendarEndHour - calendarStartHour + 1 }, (_, index) => calendarStartHour + index);

  return (
    <Shell title="Calendario" subtitle="Visualiza tus tareas registradas por hora." anchorDate={anchorDate} setAnchorDate={setAnchorDate}>
      <div className="overflow-x-auto bg-white dark:bg-gray-900 shadow-sm ring-1 ring-slate-200 dark:ring-gray-800">
        <div className="min-w-[980px]">
          <div className="grid grid-cols-[80px_repeat(7,minmax(120px,1fr))] border-b border-slate-200 dark:border-gray-800 bg-slate-200/80 dark:bg-gray-800">
            <div className="p-3 text-xs text-slate-500">Hora</div>
            {days.map((day) => {
              const dayTotal = totalSeconds(entriesByDay.get(day.key) ?? []);
              return (
                <div key={day.key} className="border-l border-slate-200 dark:border-gray-700 p-3 text-center">
                  <div className="text-sm font-semibold capitalize text-slate-800 dark:text-white">{day.shortLabel}</div>
                  <div className="font-mono text-xs text-blue-600">{formatDurationShort(dayTotal)}</div>
                </div>
              );
            })}
          </div>
          <div className="relative grid grid-cols-[80px_repeat(7,minmax(120px,1fr))]">
            <div>
              {hours.map((hour) => (
                <div key={hour} className="h-20 border-b border-dashed border-slate-200 dark:border-gray-800 pr-3 pt-2 text-right text-xs text-slate-400">
                  {String(hour).padStart(2, "0")}:00
                </div>
              ))}
            </div>
            {days.map((day) => (
              <div key={day.key} className="relative border-l border-slate-200 dark:border-gray-800">
                {hours.map((hour) => (
                  <div key={hour} className="h-20 border-b border-dashed border-slate-200 dark:border-gray-800" />
                ))}
                {(entriesByDay.get(day.key) ?? []).map((entry) => {
                  const start = new Date(entry.start_time);
                  const minutes = start.getHours() * 60 + start.getMinutes() - calendarStartHour * 60;
                  const top = Math.max(0, (minutes / 60) * 80);
                  const height = Math.max(42, (secondsForEntry(entry) / 3600) * 80);
                  return (
                    <div
                      key={entry.id}
                      className="absolute left-1 right-1 overflow-hidden border-l-4 border-blue-500 bg-blue-50 px-2 py-1 text-xs text-slate-800 shadow-sm dark:bg-blue-950/50 dark:text-blue-100"
                      style={{ top, height }}
                      title={`${entry.description || "Sin descripcion"} - ${formatDuration(secondsForEntry(entry))}`}
                    >
                      <div className="truncate font-semibold">{entry.description || "Sin descripcion"}</div>
                      <div className="truncate text-blue-700 dark:text-blue-300">{entry.gti_certification_name || "Sin proyecto"}</div>
                      <div className="font-mono">{formatDuration(secondsForEntry(entry))}</div>
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
          {isLoading && <div className="py-10 text-center"><Loader2 className="mx-auto h-6 w-6 animate-spin text-slate-400" /></div>}
        </div>
      </div>
    </Shell>
  );
}

function BarRow({ label, seconds, max }: { label: string; seconds: number; max: number }) {
  return (
    <div className="flex items-center gap-3">
      <div className="w-32 truncate text-sm text-slate-600 dark:text-gray-300">{label}</div>
      <div className="h-8 flex-1 bg-slate-100 dark:bg-gray-800">
        <div className="h-full bg-blue-500" style={{ width: `${max > 0 ? (seconds / max) * 100 : 0}%` }} />
      </div>
      <div className="w-20 text-right font-mono text-sm text-slate-800 dark:text-white">{formatDurationShort(seconds)}</div>
    </div>
  );
}

export function TimeDashboardPage() {
  const [anchorDate, setAnchorDate] = useState(new Date());
  const { days, gtiCertifications, entries, isLoading } = useTimeModuleData(anchorDate);
  const projects = useMemo(() => buildProjectSummaries(gtiCertifications, entries), [gtiCertifications, entries]);
  const team = useMemo(() => buildTeamSummaries(entries), [entries]);
  const dayTotals = days.map((day) => ({ label: day.shortLabel, seconds: totalSeconds(entries.filter((entry) => toDateKey(entry.start_time) === day.key)) }));
  const maxDay = Math.max(...dayTotals.map((day) => day.seconds), 0);
  const total = totalSeconds(entries);
  const topProject = projects.find((project) => project.totalSeconds > 0);

  return (
    <Shell title="Dashboard" subtitle="Resumen semanal del tiempo QA." anchorDate={anchorDate} setAnchorDate={setAnchorDate}>
      {isLoading ? (
        <div className="py-16 text-center"><Loader2 className="mx-auto h-7 w-7 animate-spin text-slate-400" /></div>
      ) : (
        <>
          <div className="mb-5 grid gap-4 md:grid-cols-3">
            <div className="bg-white p-5 text-center shadow-sm ring-1 ring-slate-200 dark:bg-gray-900 dark:ring-gray-800">
              <div className="text-sm text-slate-400">Total tiempo</div>
              <div className="mt-2 font-mono text-3xl font-semibold text-slate-900 dark:text-white">{formatDuration(total)}</div>
            </div>
            <div className="bg-white p-5 text-center shadow-sm ring-1 ring-slate-200 dark:bg-gray-900 dark:ring-gray-800">
              <div className="text-sm text-slate-400">Top proyecto</div>
              <div className="mt-2 truncate text-2xl font-semibold text-slate-900 dark:text-white">{topProject?.name || "--"}</div>
            </div>
            <div className="bg-white p-5 text-center shadow-sm ring-1 ring-slate-200 dark:bg-gray-900 dark:ring-gray-800">
              <div className="text-sm text-slate-400">Equipo activo</div>
              <div className="mt-2 text-3xl font-semibold text-slate-900 dark:text-white">{team.length}</div>
            </div>
          </div>
          <div className="grid gap-5 xl:grid-cols-[1.4fr_1fr]">
            <div className="bg-white p-5 shadow-sm ring-1 ring-slate-200 dark:bg-gray-900 dark:ring-gray-800">
              <h2 className="mb-5 font-semibold text-slate-800 dark:text-white">Tiempo por dia</h2>
              <div className="space-y-3">
                {dayTotals.map((day) => <BarRow key={day.label} label={day.label} seconds={day.seconds} max={maxDay} />)}
              </div>
            </div>
            <div className="bg-white p-5 shadow-sm ring-1 ring-slate-200 dark:bg-gray-900 dark:ring-gray-800">
              <h2 className="mb-5 font-semibold text-slate-800 dark:text-white">Por proyecto</h2>
              <div className="space-y-3">
                {projects.filter((project) => project.totalSeconds > 0).slice(0, 6).map((project) => (
                  <BarRow key={project.id ?? "none"} label={project.name} seconds={project.totalSeconds} max={topProject?.totalSeconds || 0} />
                ))}
                {total === 0 && <EmptyState icon={<BarChart3 className="h-8 w-8" />} title="Sin datos" text="No hay tiempo registrado en esta semana." />}
              </div>
            </div>
          </div>
        </>
      )}
    </Shell>
  );
}

export function TimeReportsPage() {
  const today = dateInputValue(new Date());
  const weekStart = getWeekDays(new Date())[0].key;
  const [anchorDate, setAnchorDate] = useState(new Date());
  const [filters, setFilters] = useState({ from_date: weekStart, to_date: today, gti_certification_id: "" });
  const { gtiCertifications } = useTimeModuleData(anchorDate);
  const { data: entries = [], isLoading } = useQuery({
    queryKey: ["time-entries-report-list", filters],
    queryFn: () =>
      api.timeEntries.getList({
        from_date: `${filters.from_date}T00:00:00`,
        to_date: `${filters.to_date}T23:59:59`,
        gti_certification_id: filters.gti_certification_id || undefined,
        limit: 500,
      }),
  });
  const filteredEntries = useMemo(() => filterEntriesByDateRange(entries, filters.from_date, filters.to_date), [entries, filters.from_date, filters.to_date]);
  const projects = useMemo(() => buildProjectSummaries(gtiCertifications, filteredEntries).filter((project) => project.totalSeconds > 0), [gtiCertifications, filteredEntries]);
  const team = useMemo(() => buildTeamSummaries(filteredEntries), [filteredEntries]);
  const total = totalSeconds(filteredEntries);
  const maxProject = Math.max(...projects.map((project) => project.totalSeconds), 0);

  return (
    <Shell
      title="Reportes"
      subtitle="Filtra, resume y exporta el tiempo registrado."
      anchorDate={anchorDate}
      setAnchorDate={setAnchorDate}
      actions={
        <>
          <a href={api.timeEntries.getExportCsvUrl({ from_date: `${filters.from_date}T00:00:00`, to_date: `${filters.to_date}T23:59:59`, gti_certification_id: filters.gti_certification_id || undefined })} className="h-10 px-3 flex items-center gap-2 bg-slate-700 text-sm text-white hover:bg-slate-800">
            <Download className="h-4 w-4" /> CSV
          </a>
          <a href={api.timeEntries.getExportExcelUrl({ from_date: `${filters.from_date}T00:00:00`, to_date: `${filters.to_date}T23:59:59`, gti_certification_id: filters.gti_certification_id || undefined })} className="h-10 px-3 flex items-center gap-2 bg-emerald-600 text-sm text-white hover:bg-emerald-700">
            <FileSpreadsheet className="h-4 w-4" /> Excel
          </a>
        </>
      }
    >
      <div className="mb-5 flex flex-wrap items-end gap-3 bg-white p-4 shadow-sm ring-1 ring-slate-200 dark:bg-gray-900 dark:ring-gray-800">
        <label className="text-sm text-slate-600 dark:text-gray-300">Desde<input type="date" value={filters.from_date} onChange={(event) => setFilters({ ...filters, from_date: event.target.value })} className="mt-1 block h-10 border border-slate-300 dark:border-gray-700 bg-white dark:bg-gray-950 px-3" /></label>
        <label className="text-sm text-slate-600 dark:text-gray-300">Hasta<input type="date" value={filters.to_date} onChange={(event) => setFilters({ ...filters, to_date: event.target.value })} className="mt-1 block h-10 border border-slate-300 dark:border-gray-700 bg-white dark:bg-gray-950 px-3" /></label>
        <label className="text-sm text-slate-600 dark:text-gray-300">Proyecto<CertSelect value={filters.gti_certification_id} onChange={(value) => setFilters({ ...filters, gti_certification_id: value })} gtiCertifications={gtiCertifications} /></label>
      </div>
      {isLoading ? (
        <div className="py-16 text-center"><Loader2 className="mx-auto h-7 w-7 animate-spin text-slate-400" /></div>
      ) : (
        <div className="grid gap-5 xl:grid-cols-[1fr_1fr]">
          <div className="bg-white p-5 shadow-sm ring-1 ring-slate-200 dark:bg-gray-900 dark:ring-gray-800">
            <div className="mb-4 text-sm text-slate-500">Total: <span className="font-mono text-2xl font-semibold text-slate-900 dark:text-white">{formatDuration(total)}</span></div>
            <div className="space-y-3">
              {projects.map((project) => <BarRow key={project.id ?? "none"} label={project.name} seconds={project.totalSeconds} max={maxProject} />)}
              {projects.length === 0 && <EmptyState icon={<BarChart3 className="h-8 w-8" />} title="Sin resultados" text="No hay registros para los filtros seleccionados." />}
            </div>
          </div>
          <div className="bg-white p-5 shadow-sm ring-1 ring-slate-200 dark:bg-gray-900 dark:ring-gray-800">
            <h2 className="mb-4 font-semibold text-slate-800 dark:text-white">Por usuario</h2>
            <div className="space-y-3">
              {team.map((member) => <BarRow key={member.name} label={member.name} seconds={member.totalSeconds} max={team[0]?.totalSeconds || 0} />)}
              {team.length === 0 && <EmptyState icon={<Users className="h-8 w-8" />} title="Sin usuarios" text="No hay miembros con tiempo registrado." />}
            </div>
          </div>
        </div>
      )}
    </Shell>
  );
}

export function TimeProjectsPage() {
  const [anchorDate, setAnchorDate] = useState(new Date());
  const [search, setSearch] = useState("");
  const { gtiCertifications, entries, isLoading } = useTimeModuleData(anchorDate);
  const projects = useMemo(() => buildProjectSummaries(gtiCertifications, entries).filter((project) => project.name.toLowerCase().includes(search.toLowerCase())), [gtiCertifications, entries, search]);

  return (
    <Shell title="Proyectos" subtitle="Certificaciones usadas como proyectos de tiempo." anchorDate={anchorDate} setAnchorDate={setAnchorDate}>
      <div className="mb-5 flex items-center gap-3 bg-white p-4 shadow-sm ring-1 ring-slate-200 dark:bg-gray-900 dark:ring-gray-800">
        <Search className="h-5 w-5 text-slate-400" />
        <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Buscar por nombre" className="h-10 flex-1 border border-slate-300 dark:border-gray-700 bg-white dark:bg-gray-950 px-3 text-sm" />
      </div>
      <div className="bg-white shadow-sm ring-1 ring-slate-200 dark:bg-gray-900 dark:ring-gray-800">
        <div className="grid grid-cols-[minmax(0,1fr)_150px_120px_160px] bg-slate-200/80 px-5 py-3 text-xs uppercase tracking-wide text-slate-500 dark:bg-gray-800">
          <span>Nombre</span><span>Total</span><span>Entradas</span><span>Ultima actividad</span>
        </div>
        {isLoading ? <div className="py-12 text-center"><Loader2 className="mx-auto h-6 w-6 animate-spin text-slate-400" /></div> : projects.map((project) => (
          <div key={project.id ?? "none"} className="grid grid-cols-[minmax(0,1fr)_150px_120px_160px] border-t border-slate-200 px-5 py-3 text-sm dark:border-gray-800">
            <div className="truncate font-medium text-slate-800 dark:text-white"><span className="mr-2 inline-block h-2 w-2 rounded-full bg-cyan-600" />{project.name}</div>
            <div className="font-mono">{formatDuration(project.totalSeconds)}</div>
            <div>{project.entriesCount}</div>
            <div className="text-slate-500">{project.lastEntryAt ? new Date(project.lastEntryAt).toLocaleDateString("es-EC") : "--"}</div>
          </div>
        ))}
        {!isLoading && projects.length === 0 && <EmptyState icon={<Search className="h-8 w-8" />} title="Sin proyectos" text="No hay certificaciones que coincidan con la busqueda." />}
      </div>
    </Shell>
  );
}

export function TimeTeamPage() {
  const [anchorDate, setAnchorDate] = useState(new Date());
  const [search, setSearch] = useState("");
  const { entries, isLoading } = useTimeModuleData(anchorDate);
  const members = useMemo(() => buildTeamSummaries(entries).filter((member) => `${member.name} ${member.email}`.toLowerCase().includes(search.toLowerCase())), [entries, search]);

  return (
    <Shell title="Team" subtitle="Usuarios derivados de los registros de tiempo." anchorDate={anchorDate} setAnchorDate={setAnchorDate}>
      <div className="mb-5 flex items-center gap-3 bg-white p-4 shadow-sm ring-1 ring-slate-200 dark:bg-gray-900 dark:ring-gray-800">
        <Search className="h-5 w-5 text-slate-400" />
        <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Buscar por usuario o email" className="h-10 flex-1 border border-slate-300 dark:border-gray-700 bg-white dark:bg-gray-950 px-3 text-sm" />
      </div>
      <div className="bg-white shadow-sm ring-1 ring-slate-200 dark:bg-gray-900 dark:ring-gray-800">
        <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_150px_120px] bg-slate-200/80 px-5 py-3 text-xs uppercase tracking-wide text-slate-500 dark:bg-gray-800">
          <span>Nombre</span><span>Email</span><span>Total</span><span>Entradas</span>
        </div>
        {isLoading ? <div className="py-12 text-center"><Loader2 className="mx-auto h-6 w-6 animate-spin text-slate-400" /></div> : members.map((member) => (
          <div key={`${member.name}-${member.email}`} className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_150px_120px] border-t border-slate-200 px-5 py-3 text-sm dark:border-gray-800">
            <div className="truncate font-medium text-slate-800 dark:text-white">{member.name}</div>
            <div className="truncate text-slate-500">{member.email || "--"}</div>
            <div className="font-mono">{formatDuration(member.totalSeconds)}</div>
            <div>{member.entriesCount}</div>
          </div>
        ))}
        {!isLoading && members.length === 0 && <EmptyState icon={<Users className="h-8 w-8" />} title="Sin miembros" text="No hay usuarios con tiempo registrado en esta semana." />}
      </div>
    </Shell>
  );
}
