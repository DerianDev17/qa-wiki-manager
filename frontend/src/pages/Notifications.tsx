import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Bell,
  Shield,
  Bug,
  Clock,
  AlertTriangle,
  CheckCircle2,
  Search,
  CheckCheck,
  RefreshCw,
} from "lucide-react";
import { useNotifications, type NotificationType } from "@/hooks/useNotifications";
import { getNotificationIcon } from "@/utils/notificationIcons";
import { cn } from "@/utils/cn";

type FilterGroup = "all" | "unread" | "certifications" | "defects" | "deadlines";

const GROUP_LABELS: Record<string, string> = {
  "cert-pending": "Certificaciones pendientes",
  "cert-overdue": "Certificaciones vencidas",
  "cert-completed": "Certificaciones completadas",
  "defect-new": "Defectos nuevos",
  "defect-critical": "Defectos cr\u00edticos",
  "deadline-approaching": "Fechas proximas",
  "case-assigned": "Casos asignados",
};

const TYPE_ICONS: Record<string, typeof Bell> = {
  certification: Shield,
  defect: Bug,
  "test-case": CheckCircle2,
  deadline: Clock,
};

function getNotificationColor(type: NotificationType): string {
  switch (type) {
    case "cert-pending":
      return "bg-yellow-100 text-yellow-600 dark:bg-yellow-900/30 dark:text-yellow-400";
    case "cert-completed":
      return "bg-green-100 text-green-600 dark:bg-green-900/30 dark:text-green-400";
    case "cert-overdue":
      return "bg-red-100 text-red-600 dark:bg-red-900/30 dark:text-red-400";
    case "defect-new":
      return "bg-orange-100 text-orange-600 dark:bg-orange-900/30 dark:text-orange-400";
    case "defect-critical":
      return "bg-red-100 text-red-600 dark:bg-red-900/30 dark:text-red-400";
    case "deadline-approaching":
      return "bg-amber-100 text-amber-600 dark:bg-amber-900/30 dark:text-amber-400";
    case "case-assigned":
      return "bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400";
    default:
      return "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400";
  }
}

function formatTimestamp(ts: string) {
  const date = new Date(ts);
  const now = new Date();
  const diff = now.getTime() - date.getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "Ahora";
  if (mins < 60) return `Hace ${mins} min`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `Hace ${hours}h`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `Hace ${days}d`;
  return new Intl.DateTimeFormat("es-EC", {
    day: "numeric",
    month: "short",
  }).format(date);
}

function getCategoryGroup(
  type: NotificationType
): "certifications" | "defects" | "deadlines" {
  if (type.startsWith("cert") || type === "case-assigned")
    return "certifications";
  if (type.startsWith("defect")) return "defects";
  return "deadlines";
}

const FILTER_TABS: { id: FilterGroup; label: string }[] = [
  { id: "all", label: "Todas" },
  { id: "unread", label: "No leidas" },
  { id: "certifications", label: "Certificaciones" },
  { id: "defects", label: "Defectos" },
  { id: "deadlines", label: "Fechas" },
];

export function NotificationsPage() {
  const navigate = useNavigate();
  const { notifications, unreadCount, markAsRead, markAllAsRead, refresh } =
    useNotifications();
  const [filter, setFilter] = useState<FilterGroup>("all");
  const [query, setQuery] = useState("");
  const [refreshing, setRefreshing] = useState(false);

  const filtered = useMemo(() => {
    let items = notifications;
    if (filter === "unread") {
      items = items.filter((n) => !n.read);
    } else if (filter === "certifications") {
      items = items.filter(
        (n) => getCategoryGroup(n.type) === "certifications"
      );
    } else if (filter === "defects") {
      items = items.filter((n) => getCategoryGroup(n.type) === "defects");
    } else if (filter === "deadlines") {
      items = items.filter((n) => getCategoryGroup(n.type) === "deadlines");
    }
    if (query.trim()) {
      const q = query.toLowerCase();
      items = items.filter(
        (n) =>
          n.title.toLowerCase().includes(q) ||
          n.description.toLowerCase().includes(q)
      );
    }
    return items;
  }, [notifications, filter, query]);

  const grouped = useMemo(() => {
    const groups: Record<string, typeof filtered> = {};
    for (const item of filtered) {
      const group = GROUP_LABELS[item.type] || "Otras";
      if (!groups[group]) groups[group] = [];
      groups[group].push(item);
    }
    return groups;
  }, [filtered]);

  return (
    <div className="min-h-full bg-white dark:bg-gray-950">
      <div className="px-8 pt-8 pb-0 border-b border-gray-200 dark:border-gray-800">
        <div className="max-w-5xl flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
              Notificaciones
            </h1>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
              {unreadCount > 0
                ? `${unreadCount} sin leer`
                : "Todo al dia"}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={async () => {
                setRefreshing(true);
                refresh();
                await new Promise((r) => setTimeout(r, 500));
                setRefreshing(false);
              }}
              className="p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-800 rounded-lg transition-colors"
              title="Actualizar notificaciones"
            >
              <RefreshCw className={`w-4 h-4 ${refreshing ? "animate-spin" : ""}`} />
            </button>
            {unreadCount > 0 && (
              <button
                onClick={markAllAsRead}
                className="flex items-center gap-1.5 px-3 py-1.5 text-sm text-blue-600 hover:text-blue-700 hover:bg-blue-50 dark:text-blue-400 dark:hover:bg-blue-950/30 rounded-lg transition-colors"
              >
                <CheckCheck className="w-4 h-4" />
                Marcar todas como leidas
              </button>
            )}
          </div>
        </div>

        <div className="flex items-center gap-6 mt-6">
          {FILTER_TABS.map((tab) => {
            const count =
              tab.id === "all"
                ? notifications.length
                : tab.id === "unread"
                  ? unreadCount
                  : notifications.filter(
                      (n) => getCategoryGroup(n.type) === tab.id
                    ).length;
            if (tab.id !== "all" && count === 0) return null;
            return (
              <button
                key={tab.id}
                onClick={() => setFilter(tab.id)}
                className={cn(
                  "pb-2 text-sm font-medium border-b-2 transition-colors",
                  filter === tab.id
                    ? "border-blue-600 text-blue-600"
                    : "border-transparent text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-gray-200"
                )}
              >
                {tab.label}
                {count > 0 && (
                  <span className="ml-1.5 text-xs text-gray-400">{count}</span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      <div className="max-w-5xl px-8 py-6">
        <label className="relative block w-full max-w-xs">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar notificaciones"
            className="w-full h-10 pl-9 pr-3 rounded border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 text-sm text-gray-900 dark:text-white placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </label>

        <div className="mt-6">
          {filtered.length > 0 ? (
            <div className="space-y-6">
              {Object.entries(grouped).map(([group, items]) => (
                <div key={group}>
                  <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">
                    {group}
                  </h3>
                  <div className="space-y-1">
                    {items.map((notif) => {
                      const Icon = getNotificationIcon(notif.type);
                      const colorClass = getNotificationColor(notif.type);
                      return (
                        <div
                          key={notif.id}
                          onClick={() => {
                            markAsRead(notif.id);
                            navigate(notif.href);
                          }}
                          className={cn(
                            "group flex items-start gap-3 px-4 py-3 rounded-lg cursor-pointer transition-all duration-200",
                            notif.read
                              ? "bg-white dark:bg-gray-950 hover:bg-gray-50 dark:hover:bg-gray-900/70"
                              : "bg-blue-50/50 dark:bg-blue-950/20 hover:bg-blue-50 dark:hover:bg-blue-950/30 border-l-2 border-l-blue-500"
                          )}
                        >
                          <div
                            className={cn(
                              "w-9 h-9 rounded-lg flex items-center justify-center shrink-0",
                              colorClass
                            )}
                          >
                            <Icon className="w-4.5 h-4.5" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2">
                              <p
                                className={cn(
                                  "text-sm truncate",
                                  notif.read
                                    ? "font-medium text-gray-700 dark:text-gray-300"
                                    : "font-semibold text-gray-900 dark:text-white"
                                )}
                              >
                                {notif.title}
                              </p>
                              {!notif.read && (
                                <span className="w-2 h-2 rounded-full bg-blue-500 shrink-0" />
                              )}
                            </div>
                            <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5 line-clamp-2">
                              {notif.description}
                            </p>
                          </div>
                          <span className="text-xs text-gray-400 dark:text-gray-500 whitespace-nowrap shrink-0 pt-0.5">
                            {formatTimestamp(notif.timestamp)}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="max-w-lg py-14 text-center border border-dashed border-gray-300 dark:border-gray-800 rounded-lg">
              <Bell className="w-10 h-10 mx-auto text-gray-300 dark:text-gray-600 mb-3" />
              <p className="text-sm font-medium text-gray-900 dark:text-white">
                {notifications.length === 0
                  ? "No tienes notificaciones"
                  : "Sin resultados"}
              </p>
              <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                {notifications.length === 0
                  ? "Las notificaciones de certificaciones, defectos y fechas apareceran aqui."
                  : "Intenta con otro filtro o busqueda."}
              </p>
              {notifications.length === 0 && (
                <button
                  onClick={() => navigate("/certifications")}
                  className="inline-flex items-center gap-2 mt-4 px-3 py-2 rounded bg-blue-600 text-white text-sm font-medium hover:bg-blue-700"
                >
                  <Shield className="w-4 h-4" />
                  Ver certificaciones
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}