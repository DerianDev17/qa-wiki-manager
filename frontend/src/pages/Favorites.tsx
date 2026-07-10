import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Star,
  Search,
  Shield,
  Bug,
  FileText,
  CheckCircle2,
  Trash2,
  X,
} from "lucide-react";
import { useFavorites, type FavoriteItem } from "@/hooks/useFavorites";
import { cn } from "@/utils/cn";

type FilterType = "all" | FavoriteItem["type"];

const TYPE_FILTERS: { id: FilterType; label: string }[] = [
  { id: "all", label: "Todos" },
  { id: "certification", label: "Certificaciones" },
  { id: "test-case", label: "Casos de prueba" },
  { id: "evidence", label: "Evidencias" },
  { id: "report", label: "Reportes" },
  { id: "board", label: "Tableros" },
  { id: "template", label: "Plantillas" },
];

const TYPE_ICONS: Record<string, React.ElementType> = {
  certification: Shield,
  "test-case": CheckCircle2,
  evidence: FileText,
  report: FileText,
  board: Star,
  template: FileText,
};

const TYPE_LABELS: Record<string, string> = {
  certification: "Certificación",
  "test-case": "Caso de prueba",
  evidence: "Evidencia",
  report: "Reporte",
  board: "Tablero",
  template: "Plantilla",
};

function formatRelativeTime(ts: number) {
  const diff = Date.now() - ts;
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "Ahora";
  if (mins < 60) return `Hace ${mins} min`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `Hace ${hours}h`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `Hace ${days}d`;
  return new Intl.DateTimeFormat("es-EC", {
    day: "numeric",
    month: "short",
  }).format(new Date(ts));
}

export function FavoritesPage() {
  const navigate = useNavigate();
  const { favorites, toggleFavorite, clearFavorites } = useFavorites();
  const [filter, setFilter] = useState<FilterType>("all");
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    let items = favorites;
    if (filter !== "all") {
      items = items.filter((f) => f.type === filter);
    }
    if (query.trim()) {
      const q = query.toLowerCase();
      items = items.filter(
        (f) =>
          f.name.toLowerCase().includes(q) ||
          f.type.toLowerCase().includes(q) ||
          (f.parentName && f.parentName.toLowerCase().includes(q))
      );
    }
    return items;
  }, [favorites, filter, query]);

  const grouped = useMemo(() => {
    const groups: Record<string, FavoriteItem[]> = {};
    for (const item of filtered) {
      const type = TYPE_LABELS[item.type] || item.type;
      if (!groups[type]) groups[type] = [];
      groups[type].push(item);
    }
    return groups;
  }, [filtered]);

  return (
    <div className="min-h-full bg-white dark:bg-gray-950">
      <div className="px-8 pt-8 pb-0 border-b border-gray-200 dark:border-gray-800">
        <div className="max-w-5xl flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
              Marcadas como favoritas
            </h1>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
              {favorites.length} elemento{favorites.length !== 1 ? "s" : ""} guardado{favorites.length !== 1 ? "s" : ""}
            </p>
          </div>
          {favorites.length > 0 && (
            <button
              onClick={clearFavorites}
              className="flex items-center gap-1.5 px-3 py-1.5 text-sm text-red-600 hover:text-red-700 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/30 rounded-lg transition-colors"
            >
              <Trash2 className="w-4 h-4" />
              Limpiar todo
            </button>
          )}
        </div>

        <div className="flex items-center gap-6 mt-6">
          {TYPE_FILTERS.map((tab) => {
            const count =
              tab.id === "all"
                ? favorites.length
                : favorites.filter((f) => f.type === tab.id).length;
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
                  <span className="ml-1.5 text-xs text-gray-400">
                    {count}
                  </span>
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
            placeholder="Buscar en favoritos"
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
                    {items.map((item) => {
                      const Icon = TYPE_ICONS[item.type] || FileText;
                      return (
                        <div
                          key={`${item.type}-${item.id}`}
                          className="group grid grid-cols-[40px_minmax(0,1fr)_auto] items-center gap-3 px-4 py-3 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-900/70 transition-colors cursor-pointer"
                          onClick={() => item.href && navigate(item.href)}
                        >
                          <div className="w-10 h-10 rounded-lg bg-blue-50 dark:bg-blue-900/30 flex items-center justify-center shrink-0">
                            <Icon className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                          </div>
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-gray-900 dark:text-white truncate group-hover:text-blue-600 dark:group-hover:text-blue-400">
                              {item.name}
                            </p>
                            <div className="flex items-center gap-2 mt-0.5">
                              {item.parentName && (
                                <span className="text-xs text-gray-500 dark:text-gray-400 truncate">
                                  {item.parentName}
                                </span>
                              )}
                              <span className="text-xs text-gray-400 dark:text-gray-500">
                                {item.createdAt ? formatRelativeTime(item.createdAt) : ""}
                              </span>
                            </div>
                          </div>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleFavorite(item);
                            }}
                            className="p-1.5 text-yellow-500 hover:text-yellow-600 hover:bg-yellow-50 dark:hover:bg-yellow-900/20 rounded-lg transition-colors opacity-0 group-hover:opacity-100"
                            title="Quitar de favoritos"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="max-w-lg py-14 text-center border border-dashed border-gray-300 dark:border-gray-800 rounded-lg">
              <Star className="w-10 h-10 mx-auto text-gray-300 dark:text-gray-600 mb-3" />
              <p className="text-sm font-medium text-gray-900 dark:text-white">
                {favorites.length === 0
                  ? "No tienes elementos favoritos"
                  : "Sin resultados"}
              </p>
              <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                {favorites.length === 0
                  ? "Marca certificaciones, casos o reportes como favoritos para acceder rapido."
                  : "Intenta con otro filtro o busqueda."}
              </p>
              {favorites.length === 0 && (
                <Link
                  to="/certifications"
                  className="inline-flex items-center gap-2 mt-4 px-3 py-2 rounded bg-blue-600 text-white text-sm font-medium hover:bg-blue-700"
                >
                  <Shield className="w-4 h-4" />
                  Explorar certificaciones
                </Link>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}