import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Clock,
  Eye,
  UserCheck,
  Star,
  LayoutDashboard,
  FileText,
  CheckCircle2,
  AlertCircle,
  ChevronRight,
  Briefcase,
  CalendarClock,
  Flag,
  Columns3,
} from "lucide-react";
import { useAppStore } from "@/store/appStore";
import { useGtiStore } from "@/store/gtiStore";
import { useVisitedItems } from "@/hooks/useVisitedItems";
import { useFavorites } from "@/hooks/useFavorites";
import { useAssignments } from "@/hooks/useAssignments";
import { cn } from "@/utils/cn";
import type { Assignment } from "@/hooks/useAssignments";

const TABS = [
  { id: "recent", label: "Con trabajo reciente", icon: Clock },
  { id: "viewed", label: "Visto", icon: Eye },
  { id: "assignments", label: "Mis asignaciones", icon: UserCheck },
  { id: "starred", label: "Marcado", icon: Star },
  { id: "boards", label: "Tableros", icon: Columns3 },
] as const;

type TabId = (typeof TABS)[number]["id"];

const STATUS_COLORS: Record<string, string> = {
  "Tareas por hacer": "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300",
  "En progreso": "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400",
  "En revisión": "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400",
  Bloqueado: "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400",
  Aprobado: "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400",
  Rechazado: "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400",
};

const PRIORITY_COLORS: Record<string, string> = {
  alta: "text-red-600 dark:text-red-400",
  media: "text-yellow-600 dark:text-yellow-400",
  baja: "text-green-600 dark:text-green-400",
};

const BOARDS = [
  {
    id: 1,
    name: "Certificación VCAS",
    description: "Seguimiento de casos de prueba para certificación VCAS",
    items: [
      { title: "Validación de montos", status: "Finalizado" },
      { title: "Prueba de tasas de interés", status: "En progreso" },
      { title: "Verificación de plazos", status: "Tareas por hacer" },
      { title: "Cálculo de comisiones", status: "En revisión" },
    ],
  },
  {
    id: 2,
    name: "Sprint QA",
    description: "Actividades del sprint actual de QA",
    items: [
      { title: "Revisión de casos legacy", status: "Finalizado" },
      { title: "Automatización de regresión", status: "En progreso" },
      { title: "Pruebas de humo", status: "Tareas por hacer" },
    ],
  },
  {
    id: 3,
    name: "Defectos Pendientes",
    description: "Defectos reportados y pendientes de resolución",
    items: [
      { title: "Error en cálculo de IVA", status: "Bloqueado" },
      { title: "Campo fecha no válido", status: "En progreso" },
    ],
  },
  {
    id: 4,
    name: "Actividades QA",
    description: "Tareas generales del equipo QA",
    items: [
      { title: "Actualizar plan de pruebas", status: "Finalizado" },
      { title: "Revisar evidencias pendientes", status: "En progreso" },
      { title: "Preparar reporte semanal", status: "Tareas por hacer" },
    ],
  },
];

function StatusBadge({ status }: { status: string }) {
  return (
    <span
      className={cn(
        "px-2 py-0.5 rounded text-xs font-medium",
        STATUS_COLORS[status] ||
          "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300"
      )}
    >
      {status}
    </span>
  );
}

function AssignmentCard({ assignment }: { assignment: Assignment }) {
  const navigate = useNavigate();
  const { updateStatus } = useAssignments();

  return (
    <div className="bg-white dark:bg-gray-900 rounded-lg border border-gray-200 dark:border-gray-800 p-4 hover:shadow-sm transition-shadow">
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <h4 className="text-sm font-medium text-gray-900 dark:text-white truncate">
              {assignment.title}
            </h4>
            <StatusBadge status={assignment.status} />
          </div>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1 line-clamp-2">
            {assignment.description}
          </p>
          <div className="flex items-center gap-3 mt-2 text-xs text-gray-400 dark:text-gray-500">
            <span className="flex items-center gap-1">
              <FileText className="w-3 h-3" />
              {assignment.type}
            </span>
            <span className={cn("flex items-center gap-1", PRIORITY_COLORS[assignment.priority])}>
              <Flag className="w-3 h-3" />
              {assignment.priority}
            </span>
            {assignment.dueDate && (
              <span className="flex items-center gap-1">
                <CalendarClock className="w-3 h-3" />
                {new Date(assignment.dueDate).toLocaleDateString()}
              </span>
            )}
            <span>por {assignment.assignedBy}</span>
          </div>
        </div>
        <select
          value={assignment.status}
          onChange={(e) => updateStatus(assignment.id, e.target.value as any)}
          className="text-xs bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded px-2 py-1 text-gray-700 dark:text-gray-300"
        >
          <option value="Tareas por hacer">Tareas por hacer</option>
          <option value="En progreso">En progreso</option>
          <option value="En revisión">En revisión</option>
          <option value="Bloqueado">Bloqueado</option>
          <option value="Aprobado">Aprobado</option>
          <option value="Rechazado">Rechazado</option>
        </select>
      </div>
      {assignment.certificationName && (
        <button
          onClick={() => {
            if (assignment.certificationId)
              navigate(`/certifications/${assignment.certificationId}`);
          }}
          className="mt-2 text-xs text-blue-600 hover:text-blue-700 dark:text-blue-400 hover:underline"
        >
          {assignment.certificationName}
        </button>
      )}
    </div>
  );
}

function BoardCard({ board }: { board: (typeof BOARDS)[number] }) {
  const columns = ["Tareas por hacer", "En progreso", "En revisión", "Finalizado"];

  return (
    <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 overflow-hidden">
      <div className="px-4 py-3 border-b border-gray-100 dark:border-gray-800">
        <h3 className="text-sm font-semibold text-gray-900 dark:text-white">{board.name}</h3>
        <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">{board.description}</p>
      </div>
      <div className="grid grid-cols-4 gap-0">
        {columns.map((col) => (
          <div
            key={col}
            className="px-2 py-3 border-r border-gray-100 dark:border-gray-800 last:border-r-0"
          >
            <p className="text-[10px] font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wider text-center mb-2">
              {col}
            </p>
            <div className="space-y-1">
              {board.items
                .filter((i) => i.status === col)
                .map((item) => (
                  <div
                    key={item.title}
                    className="px-2 py-1.5 bg-gray-50 dark:bg-gray-800 rounded text-xs text-gray-700 dark:text-gray-300 truncate text-center"
                  >
                    {item.title}
                  </div>
                ))}
              {board.items.filter((i) => i.status === col).length === 0 && (
                <p className="text-[10px] text-gray-300 dark:text-gray-600 text-center">--</p>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function RecentTab() {
  const certifications = useGtiStore((s) => s.certifications);

  const recent = certifications
    .sort(
      (a, b) =>
        new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
    )
    .slice(0, 10);

  return (
    <div className="space-y-3">
      {recent.length > 0 ? (
        recent.map((cert) => (
          <RecentItem key={cert.id} cert={cert} />
        ))
      ) : (
        <EmptyState icon={Clock} message="No hay trabajo reciente todavía" />
      )}
    </div>
  );
}

function RecentItem({ cert }: { cert: any }) {
  const navigate = useNavigate();

  return (
    <button
      onClick={() => navigate(`/certifications/${cert.id}`)}
      className="w-full flex items-center gap-3 p-3 bg-white dark:bg-gray-900 rounded-lg border border-gray-200 dark:border-gray-800 hover:border-blue-200 dark:hover:border-blue-800 transition-all text-left"
    >
      <div className="w-9 h-9 rounded-lg bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center shrink-0">
        <FileText className="w-4 h-4 text-blue-600 dark:text-blue-400" />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-gray-900 dark:text-white truncate">{cert.nombre}</p>
        <p className="text-xs text-gray-500 dark:text-gray-400">
          {cert.codigoRequerimiento} · {cert.estado.replace(/_/g, " ")}
        </p>
      </div>
      <span className="text-xs text-gray-400 shrink-0">
        {new Date(cert.updatedAt).toLocaleDateString()}
      </span>
      <ChevronRight className="w-4 h-4 text-gray-400 shrink-0" />
    </button>
  );
}

function ViewedTab() {
  const loadFromApi = useGtiStore((s) => s.loadFromApi);
  const { visitedItems, pruneVisitedItems } = useVisitedItems();

  useEffect(() => {
    let cancelled = false;

    loadFromApi().then(() => {
      if (cancelled) return;
      const certificationIds = new Set(
        useGtiStore.getState().certifications.map((cert) => cert.id)
      );
      pruneVisitedItems({ certificationIds });
    });

    return () => {
      cancelled = true;
    };
  }, [loadFromApi, pruneVisitedItems]);

  return (
    <div className="space-y-2">
      {visitedItems.length > 0 ? (
        visitedItems.map((item) => (
          <ViewedItem
            key={`${item.type}-${item.id}`}
            item={item}
          />
        ))
      ) : (
        <EmptyState icon={Eye} message="No has visto ningún elemento todavía" />
      )}
    </div>
  );
}

function ViewedItem({ item }: { item: any }) {
  const navigate = useNavigate();
  const typeLabel =
    item.type === "certification"
      ? "Certificación"
      : item.type === "space"
      ? "Espacio"
      : "Página";

  return (
    <button
      onClick={() => navigate(item.href)}
      className="w-full flex items-center gap-3 p-3 bg-white dark:bg-gray-900 rounded-lg border border-gray-200 dark:border-gray-800 hover:border-blue-200 dark:hover:border-blue-800 transition-all text-left"
    >
      <span className="text-lg shrink-0">{item.icon || "📄"}</span>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-gray-900 dark:text-white truncate">{item.name}</p>
        <p className="text-xs text-gray-500 dark:text-gray-400">
          {typeLabel}
          {item.parentName && ` · ${item.parentName}`}
        </p>
      </div>
      <span className="text-xs text-gray-400 shrink-0">
        {new Date(item.timestamp).toLocaleDateString()}
      </span>
    </button>
  );
}

function AssignmentsTab() {
  const { assignments, updateStatus } = useAssignments();
  const myAssignments = assignments.filter((a) => a.assignedTo === "Yo" || a.assignedTo === "Automático");

  return (
    <div>
      {myAssignments.length > 0 ? (
        <div className="space-y-3">
          {myAssignments.map((a) => (
            <AssignmentCard key={a.id} assignment={a} />
          ))}
        </div>
      ) : (
        <EmptyState
          icon={UserCheck}
          message="No tienes asignaciones pendientes"
          submessage="Cuando una jefa o líder QA te asigne una actividad, aparecerá aquí."
        />
      )}
    </div>
  );
}

function StarredTab() {
  const { favorites } = useFavorites();
  const navigate = useNavigate();

  return (
    <div className="space-y-2">
      {favorites.length > 0 ? (
        favorites.map((fav) => (
          <button
            key={`${fav.type}-${fav.id}`}
            onClick={() => fav.href && navigate(fav.href)}
            className="w-full flex items-center gap-3 p-3 bg-white dark:bg-gray-900 rounded-lg border border-gray-200 dark:border-gray-800 hover:border-blue-200 dark:hover:border-blue-800 transition-all text-left"
          >
            <Star className="w-4 h-4 text-yellow-500 shrink-0" />
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-gray-900 dark:text-white truncate">
                {fav.name}
              </p>
              <p className="text-xs text-gray-500 dark:text-gray-400 capitalize">{fav.type}</p>
            </div>
            <ChevronRight className="w-4 h-4 text-gray-400 shrink-0" />
          </button>
        ))
      ) : (
        <EmptyState
          icon={Star}
          message="No tienes elementos marcados"
          submessage="Marca certificaciones, casos o reportes como favoritos para acceder rápido."
        />
      )}
    </div>
  );
}

function BoardsTab() {
  return (
    <div className="space-y-4">
      {BOARDS.map((board) => (
        <BoardCard key={board.id} board={board} />
      ))}
    </div>
  );
}

function EmptyState({
  icon: Icon,
  message,
  submessage,
}: {
  icon: React.ElementType;
  message: string;
  submessage?: string;
}) {
  return (
    <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 p-10 text-center">
      <Icon className="w-10 h-10 mx-auto text-gray-300 dark:text-gray-600 mb-3" />
      <p className="text-gray-900 dark:text-white font-medium mb-1">{message}</p>
      {submessage && (
        <p className="text-sm text-gray-500 dark:text-gray-400 max-w-md mx-auto">{submessage}</p>
      )}
    </div>
  );
}

export function ForYouPage() {
  const [activeTab, setActiveTab] = useState<TabId>("recent");

  const renderTab = () => {
    switch (activeTab) {
      case "recent":
        return <RecentTab />;
      case "viewed":
        return <ViewedTab />;
      case "assignments":
        return <AssignmentsTab />;
      case "starred":
        return <StarredTab />;
      case "boards":
        return <BoardsTab />;
    }
  };

  return (
    <div className="p-8 max-w-5xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Para ti</h1>
        <p className="text-gray-500 dark:text-gray-400 mt-1">
          Tu espacio de trabajo personalizado
        </p>
      </div>

      <div className="border-b border-gray-200 dark:border-gray-800 mb-6">
        <div className="flex gap-1 -mb-px overflow-x-auto">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  "flex items-center gap-2 px-4 py-2.5 text-sm font-medium whitespace-nowrap border-b-2 transition-colors",
                  activeTab === tab.id
                    ? "border-blue-600 text-blue-600 dark:border-blue-400 dark:text-blue-400"
                    : "border-transparent text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-300"
                )}
              >
                <Icon className="w-4 h-4" />
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {renderTab()}
    </div>
  );
}
