import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/services/api";
import type { Task, TaskCreate, TaskStatus, TaskPriority } from "@/types";
import { Plus, Check, Trash2, Clock, AlertCircle, CheckCircle2, X, Calendar } from "lucide-react";

interface TasksSectionProps {
  certificationId: number;
}

const priorityColors: Record<TaskPriority, { bg: string; text: string; label: string }> = {
  low: { bg: "bg-green-100 dark:bg-green-900/20", text: "text-green-700 dark:text-green-400", label: "Baja" },
  medium: { bg: "bg-yellow-100 dark:bg-yellow-900/20", text: "text-yellow-700 dark:text-yellow-400", label: "Media" },
  high: { bg: "bg-red-100 dark:bg-red-900/20", text: "text-red-700 dark:text-red-400", label: "Alta" },
};

const statusColors: Record<TaskStatus, { bg: string; text: string; icon: any }> = {
  pending: { bg: "bg-gray-100 dark:bg-gray-800", text: "text-gray-600 dark:text-gray-400", icon: Clock },
  in_progress: { bg: "bg-blue-100 dark:bg-blue-900/20", text: "text-blue-600 dark:text-blue-400", icon: AlertCircle },
  completed: { bg: "bg-green-100 dark:bg-green-900/20", text: "text-green-600 dark:text-green-400", icon: CheckCircle2 },
};

export function TasksSection({ certificationId }: TasksSectionProps) {
  const queryClient = useQueryClient();
  const [showAddForm, setShowAddForm] = useState(false);
  const [newTask, setNewTask] = useState<{ title: string; description: string; priority: TaskPriority }>({
    title: "",
    description: "",
    priority: "medium",
  });

  const { data: tasks = [], isLoading } = useQuery({
    queryKey: ["tasks", certificationId],
    queryFn: () => api.tasks.getByCert(certificationId),
  });

  const createMutation = useMutation({
    mutationFn: (data: TaskCreate) => api.tasks.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["tasks", certificationId] });
      setShowAddForm(false);
      setNewTask({ title: "", description: "", priority: "medium" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => api.tasks.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["tasks", certificationId] });
    },
  });

  const toggleMutation = useMutation({
    mutationFn: (id: number) => api.tasks.toggleStatus(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["tasks", certificationId] });
    },
  });

  const handleCreate = () => {
    if (!newTask.title.trim()) return;
    createMutation.mutate({
      certification_id: certificationId,
      title: newTask.title,
      description: newTask.description || undefined,
      priority: newTask.priority,
      status: "pending",
    });
  };

  const pendingTasks = tasks.filter((t) => t.status === "pending").length;
  const inProgressTasks = tasks.filter((t) => t.status === "in_progress").length;
  const completedTasks = tasks.filter((t) => t.status === "completed").length;

  return (
    <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl overflow-hidden">
      <div className="flex items-center justify-between p-4 border-b border-gray-200 dark:border-gray-800">
        <div>
          <h2 className="font-semibold text-gray-900 dark:text-white">Tareas ({tasks.length})</h2>
          <div className="flex gap-3 mt-1 text-xs text-gray-500 dark:text-gray-400">
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-gray-500" />
              {pendingTasks} pendientes
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-blue-500" />
              {inProgressTasks} en progreso
            </span>
            <span className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-green-500" />
              {completedTasks} completadas
            </span>
          </div>
        </div>
        <button
          onClick={() => setShowAddForm(!showAddForm)}
          className="flex items-center gap-1 px-3 py-1.5 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700"
        >
          <Plus className="w-4 h-4" />
          Agregar
        </button>
      </div>

      {showAddForm && (
        <div className="p-4 bg-gray-50 dark:bg-gray-800/50 border-b border-gray-200 dark:border-gray-800">
          <div className="space-y-3">
            <input
              type="text"
              placeholder="Título de la tarea..."
              value={newTask.title}
              onChange={(e) => setNewTask({ ...newTask, title: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-900 text-gray-900 dark:text-white"
            />
            <textarea
              placeholder="Descripción (opcional)..."
              value={newTask.description}
              onChange={(e) => setNewTask({ ...newTask, description: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-900 text-gray-900 dark:text-white resize-none"
              rows={2}
            />
            <div className="flex items-center gap-3">
              <select
                value={newTask.priority}
                onChange={(e) => setNewTask({ ...newTask, priority: e.target.value as TaskPriority })}
                className="px-3 py-1.5 text-sm border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-900 text-gray-900 dark:text-white"
              >
                <option value="low">Baja</option>
                <option value="medium">Media</option>
                <option value="high">Alta</option>
              </select>
              <div className="flex gap-2 ml-auto">
                <button
                  onClick={() => setShowAddForm(false)}
                  className="px-3 py-1.5 text-sm text-gray-500 hover:text-gray-700 dark:text-gray-400"
                >
                  Cancelar
                </button>
                <button
                  onClick={handleCreate}
                  disabled={createMutation.isPending || !newTask.title.trim()}
                  className="px-3 py-1.5 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
                >
                  {createMutation.isPending ? "Creando..." : "Crear"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {isLoading ? (
        <div className="p-8 text-center text-gray-500">Cargando tareas...</div>
      ) : tasks.length > 0 ? (
        <div className="divide-y divide-gray-100 dark:divide-gray-800">
          {tasks.map((task) => {
            const priorityInfo = priorityColors[task.priority];
            const statusInfo = statusColors[task.status];
            const StatusIcon = statusInfo.icon;

            return (
              <div key={task.id} className="flex items-center gap-3 p-4 hover:bg-gray-50 dark:hover:bg-gray-800/50">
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
                  <p className={`text-sm font-medium text-gray-900 dark:text-white ${task.status === "completed" ? "line-through opacity-60" : ""}`}>
                    {task.title}
                  </p>
                  {task.description && (
                    <p className="text-xs text-gray-500 dark:text-gray-400 truncate">{task.description}</p>
                  )}
                </div>

                <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium ${priorityInfo.bg} ${priorityInfo.text}`}>
                  {priorityInfo.label}
                </span>

                <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium ${statusInfo.bg} ${statusInfo.text}`}>
                  <StatusIcon className="w-3 h-3" />
                  {task.status === "pending" && "Pendiente"}
                  {task.status === "in_progress" && "En progreso"}
                  {task.status === "completed" && "Completada"}
                </span>

                <button
                  onClick={() => deleteMutation.mutate(task.id)}
                  className="p-1 text-gray-400 hover:text-red-600 dark:text-gray-500 dark:hover:text-red-400"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="p-8 text-center">
          <Clock className="w-10 h-10 mx-auto text-gray-300 dark:text-gray-600 mb-2" />
          <p className="text-sm text-gray-500 dark:text-gray-400">No hay tareas</p>
          <button
            onClick={() => setShowAddForm(true)}
            className="mt-2 text-sm text-blue-600 hover:text-blue-700 dark:text-blue-400"
          >
            Crear primera tarea
          </button>
        </div>
      )}
    </div>
  );
}