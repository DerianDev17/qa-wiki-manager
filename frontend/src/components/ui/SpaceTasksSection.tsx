import { useNavigate } from "react-router-dom";
import {
  Clock,
  AlertCircle,
  CheckCircle2,
  Check,
  ChevronRight,
  Plus,
} from "lucide-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/services/api";
import type { TaskSummary } from "@/types";

interface SpaceTasksSectionProps {
  tasks: TaskSummary[];
  spaceName?: string;
}

const statusConfig = {
  pending: {
    icon: Clock,
    bg: "bg-gray-100 dark:bg-gray-800",
    text: "text-gray-600 dark:text-gray-400",
    label: "Pendiente",
  },
  in_progress: {
    icon: AlertCircle,
    bg: "bg-blue-100 dark:bg-blue-900/20",
    text: "text-blue-600 dark:text-blue-400",
    label: "En progreso",
  },
  completed: {
    icon: CheckCircle2,
    bg: "bg-green-100 dark:bg-green-900/20",
    text: "text-green-600 dark:text-green-400",
    label: "Completada",
  },
};

const priorityBadge: Record<string, { bg: string; text: string; label: string }> = {
  low: { bg: "bg-green-100 dark:bg-green-900/20", text: "text-green-700 dark:text-green-400", label: "Baja" },
  medium: { bg: "bg-yellow-100 dark:bg-yellow-900/20", text: "text-yellow-700 dark:text-yellow-400", label: "Media" },
  high: { bg: "bg-red-100 dark:bg-red-900/20", text: "text-red-700 dark:text-red-400", label: "Alta" },
};

export function SpaceTasksSection({ tasks, spaceName }: SpaceTasksSectionProps) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const toggleMutation = useMutation({
    mutationFn: (id: number) => api.tasks.toggleStatus(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["space-dashboard"] });
    },
  });

  const pending = tasks.filter((t) => t.status === "pending").length;
  const inProgress = tasks.filter((t) => t.status === "in_progress").length;
  const completed = tasks.filter((t) => t.status === "completed").length;

  const handleNewTask = () => {
    navigate("/certifications/new");
  };

  return (
    <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 overflow-hidden">
      <div className="flex items-center justify-between p-4 border-b border-gray-200 dark:border-gray-800">
        <div>
          <h2 className="font-semibold text-gray-900 dark:text-white">
            Tareas recientes ({tasks.length})
          </h2>
          <p className="text-xs text-gray-500 mt-0.5">Actividades pendientes, en progreso y completadas</p>
          <div className="flex gap-3 mt-1 text-xs text-gray-500 dark:text-gray-400">
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-gray-500" />
              {pending} pendientes
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-blue-500" />
              {inProgress} en progreso
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-green-500" />
              {completed} completadas
            </span>
          </div>
        </div>
        <button
          onClick={handleNewTask}
          className="flex items-center gap-1 px-3 py-1.5 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700"
        >
          <Plus className="w-4 h-4" />
          Nueva
        </button>
      </div>

      {tasks.length > 0 ? (
        <div className="divide-y divide-gray-100 dark:divide-gray-800">
          {tasks.map((task) => {
            const st = statusConfig[task.status as keyof typeof statusConfig] || statusConfig.pending;
            const pri = priorityBadge[task.priority] || priorityBadge.medium;
            const StatusIcon = st.icon;

            return (
              <div
                key={task.id}
                className="flex items-center gap-3 p-4 hover:bg-gray-50 dark:hover:bg-gray-800/50"
              >
                <button
                  onClick={() => toggleMutation.mutate(task.id)}
                  className={`flex-shrink-0 w-5 h-5 rounded-full border-2 flex items-center justify-center transition-colors ${
                    task.status === "completed"
                      ? "bg-green-500 border-green-500 text-white"
                      : task.status === "in_progress"
                      ? "border-blue-500 bg-blue-500/20"
                      : "border-gray-300 dark:border-gray-600 hover:border-blue-500"
                  }`}
                >
                  {task.status === "completed" && <Check className="w-3 h-3" />}
                </button>

                <div className="flex-1 min-w-0">
                  <p
                    className={`text-sm font-medium text-gray-900 dark:text-white ${
                      task.status === "completed" ? "line-through opacity-60" : ""
                    }`}
                  >
                    {task.title}
                  </p>
                  <button
                    onClick={() => navigate(`/certifications`)}
                    className="text-xs text-blue-600 hover:text-blue-700 dark:text-blue-400 hover:underline"
                  >
                    {task.certification_name}
                  </button>
                </div>

                <span
                  className={`hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium ${pri.bg} ${pri.text}`}
                >
                  {pri.label}
                </span>

                <span
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium ${st.bg} ${st.text}`}
                >
                  <StatusIcon className="w-3 h-3" />
                  <span className="hidden sm:inline">{st.label}</span>
                </span>

                <button
                  onClick={() => navigate(`/certifications`)}
                  className="p-1 text-gray-400 hover:text-gray-600"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="p-8 text-center">
          <Clock className="w-10 h-10 mx-auto text-gray-300 dark:text-gray-600 mb-2" />
          <p className="text-gray-900 dark:text-white font-medium mb-1">Este espacio no tiene tareas</p>
          <p className="text-sm text-gray-500 dark:text-gray-400 mb-4 max-w-sm mx-auto">
            Las tareas representan actividades específicas para completar dentro de las certificaciones
            {spaceName ? ` de ${spaceName}` : ""}. Crea una certificación para empezar a agregar tareas.
          </p>
          <button
            onClick={() => navigate("/certifications/new")}
            className="inline-flex items-center gap-1 px-4 py-2 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            <Plus className="w-4 h-4" />
            Crear certificación
          </button>
        </div>
      )}
    </div>
  );
}
