import { useEffect, useMemo, useRef, useState, type ElementType } from "react";
import { Link } from "react-router-dom";
import {
  BarChart3,
  CheckSquare2,
  ChevronRight,
  Clock3,
  FileText,
  Files,
  Folder,
  LayoutDashboard,
  List,
  Search,
  ShieldCheck,
  Star,
  X,
} from "lucide-react";
import type { FavoriteItem } from "@/hooks/useFavorites";
import type { VisitedItem } from "@/hooks/useVisitedItems";

export type SidebarQuickPanelKind = "recent" | "favorites";

interface SidebarQuickPanelProps {
  kind: SidebarQuickPanelKind;
  visitedItems: VisitedItem[];
  favorites: FavoriteItem[];
  onClose: () => void;
  onNavigate: () => void;
}

const FAVORITE_ICONS: Record<FavoriteItem["type"], ElementType> = {
  certification: ShieldCheck,
  "test-case": CheckSquare2,
  evidence: FileText,
  report: BarChart3,
  board: LayoutDashboard,
  template: Files,
  space: Folder,
};

function normalize(value: string) {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

function formatRelativeTime(timestamp?: number) {
  if (!timestamp) return "Guardado";
  const minutes = Math.max(0, Math.floor((Date.now() - timestamp) / 60000));
  if (minutes < 1) return "Ahora";
  if (minutes < 60) return `Hace ${minutes} min`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `Hace ${hours} h`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `Hace ${days} d`;
  return new Intl.DateTimeFormat("es-EC", { day: "numeric", month: "short" }).format(new Date(timestamp));
}

function recentGroup(timestamp: number) {
  const date = new Date(timestamp);
  const today = new Date();
  if (date.toDateString() === today.toDateString()) return "Hoy";
  if (date.getMonth() === today.getMonth() && date.getFullYear() === today.getFullYear()) return "Este mes";
  return "Anteriores";
}

function RecentIcon({ item }: { item: VisitedItem }) {
  if (item.icon) return <span className="text-base leading-none">{item.icon}</span>;
  if (item.type === "space") return <Folder className="h-4 w-4" />;
  if (item.type === "certification") return <ShieldCheck className="h-4 w-4" />;
  return <FileText className="h-4 w-4" />;
}

function EmptyPanel({ kind, hasSearch }: { kind: SidebarQuickPanelKind; hasSearch: boolean }) {
  const Icon = kind === "recent" ? Clock3 : Star;
  return (
    <div className="flex min-h-56 flex-col items-center justify-center px-8 py-10 text-center">
      <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-muted text-muted-foreground">
        <Icon className="h-5 w-5" />
      </span>
      <p className="mt-3 text-sm font-semibold text-foreground">
        {hasSearch ? "No encontramos coincidencias" : kind === "recent" ? "Todavía no hay actividad reciente" : "Todavía no tienes favoritos"}
      </p>
      <p className="mt-1 max-w-64 text-xs leading-5 text-muted-foreground">
        {hasSearch ? "Prueba con otro nombre o contexto." : kind === "recent" ? "Los espacios, páginas y certificaciones que abras aparecerán aquí." : "Marca elementos con una estrella para acceder a ellos rápidamente."}
      </p>
    </div>
  );
}

export function SidebarQuickPanel({ kind, visitedItems, favorites, onClose, onNavigate }: SidebarQuickPanelProps) {
  const [query, setQuery] = useState("");
  const searchRef = useRef<HTMLInputElement>(null);
  const title = kind === "recent" ? "Recientes" : "Marcadas como favoritas";
  const normalizedQuery = normalize(query.trim());

  useEffect(() => {
    searchRef.current?.focus();
  }, []);

  const filteredRecent = useMemo(() => {
    if (!normalizedQuery) return visitedItems;
    return visitedItems.filter((item) => normalize(`${item.name} ${item.parentName || ""}`).includes(normalizedQuery));
  }, [normalizedQuery, visitedItems]);

  const groupedRecent = useMemo(() => {
    const groups = new Map<string, VisitedItem[]>();
    for (const item of filteredRecent) {
      const group = recentGroup(item.timestamp);
      groups.set(group, [...(groups.get(group) || []), item]);
    }
    return [...groups.entries()];
  }, [filteredRecent]);

  const filteredFavorites = useMemo(() => {
    if (!normalizedQuery) return favorites;
    return favorites.filter((item) => normalize(`${item.name} ${item.subtitle || ""} ${item.parentName || ""}`).includes(normalizedQuery));
  }, [favorites, normalizedQuery]);

  const hasItems = kind === "recent" ? filteredRecent.length > 0 : filteredFavorites.length > 0;
  const destination = kind === "recent" ? "/recent" : "/favorites";
  const footerLabel = kind === "recent" ? "Ver todos los elementos recientes" : "Ver todos los favoritos";

  return (
    <section
      id={`sidebar-${kind}-panel`}
      role="dialog"
      aria-labelledby={`sidebar-${kind}-panel-title`}
      className="fixed inset-x-3 bottom-3 top-14 z-[60] flex min-w-0 flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-2xl shadow-slate-950/30 lg:inset-auto lg:left-[15.5rem] lg:top-14 lg:h-[min(42rem,calc(100dvh-4rem))] lg:w-[24rem]"
    >
      <header className="border-b border-border px-4 pb-3 pt-4">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h2 id={`sidebar-${kind}-panel-title`} className="truncate text-base font-semibold text-foreground">{title}</h2>
            <p className="mt-0.5 text-xs text-muted-foreground">Acceso rápido sin salir de tu vista</p>
          </div>
          <button type="button" onClick={onClose} className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground" aria-label={`Cerrar ${title}`}>
            <X className="h-4 w-4" />
          </button>
        </div>
        <label className="relative mt-3 block">
          <span className="sr-only">Buscar en {title.toLowerCase()}</span>
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            ref={searchRef}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={kind === "recent" ? "Buscar elementos recientes" : "Buscar en favoritos"}
            className="h-10 w-full rounded-lg border border-border bg-background pl-9 pr-3 text-sm text-foreground outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/15"
          />
        </label>
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-2 sidebar-scroll">
        {!hasItems ? (
          <EmptyPanel kind={kind} hasSearch={Boolean(normalizedQuery)} />
        ) : kind === "recent" ? (
          <div className="space-y-4 py-1">
            {groupedRecent.map(([group, items]) => (
              <div key={group}>
                <p className="px-2 pb-1 text-[11px] font-semibold uppercase tracking-[0.1em] text-muted-foreground">{group}</p>
                <div className="space-y-0.5">
                  {items.map((item) => (
                    <Link key={`${item.type}-${item.id}`} to={item.href} onClick={onNavigate} className="group flex min-w-0 items-center gap-3 rounded-xl px-2.5 py-2.5 transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary"><RecentIcon item={item} /></span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-medium text-foreground group-hover:text-primary">{item.name}</span>
                        <span className="mt-0.5 block truncate text-xs text-muted-foreground">{item.parentName || (item.type === "space" ? "Espacio" : item.type === "page" ? "Página" : "Certificación")} · {formatRelativeTime(item.timestamp)}</span>
                      </span>
                      <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground/70" />
                    </Link>
                  ))}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="space-y-0.5 py-1">
            <p className="px-2 pb-1 text-[11px] font-semibold uppercase tracking-[0.1em] text-muted-foreground">Guardados</p>
            {filteredFavorites.map((item) => {
              const Icon = FAVORITE_ICONS[item.type] || Star;
              const href = item.href || item.route || "/favorites";
              return (
                <Link key={`${item.type}-${item.id}`} to={href} onClick={onNavigate} className="group flex min-w-0 items-center gap-3 rounded-xl px-2.5 py-2.5 transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-amber-500/10 text-amber-600 dark:text-amber-400">
                    {item.icon ? <span className="text-base leading-none">{item.icon}</span> : <Icon className="h-4 w-4" />}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium text-foreground group-hover:text-primary">{item.name}</span>
                    <span className="mt-0.5 block truncate text-xs text-muted-foreground">{item.subtitle || item.parentName || "Favorito"} · {formatRelativeTime(item.createdAt)}</span>
                  </span>
                  <Star className="h-4 w-4 shrink-0 fill-amber-400 text-amber-500" />
                </Link>
              );
            })}
          </div>
        )}
      </div>

      <footer className="border-t border-border bg-muted/35 p-2">
        <Link to={destination} onClick={onNavigate} className="flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-semibold text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40">
          <List className="h-4 w-4 text-muted-foreground" />
          <span className="flex-1">{footerLabel}</span>
          <ChevronRight className="h-4 w-4 text-muted-foreground" />
        </Link>
      </footer>
    </section>
  );
}
