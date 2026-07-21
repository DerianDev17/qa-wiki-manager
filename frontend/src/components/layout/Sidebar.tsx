import { useState, useEffect, useRef, useMemo } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import {
  FileText,
  ChevronRight,
  ChevronDown,
  Menu,
  PanelLeftClose,
  Home,
  History,
} from "lucide-react";
import { cn } from "@/utils/cn";
import { useAppStore } from "@/store/appStore";
import { getSidebarContext, buildContextConfig, type ContextualSidebarItem } from "./contextualSidebarConfig";
import { useVisitedItems } from "@/hooks/useVisitedItems";
import { useFavorites } from "@/hooks/useFavorites";
import { AppSwitcher } from "./AppSwitcher";
import { SidebarQuickPanel, type SidebarQuickPanelKind } from "./SidebarQuickPanel";

interface PageTreeItemProps {
  page: any;
  level?: number;
  onSelect: (page: any) => void;
}

function PageTreeItem({ page, level = 0, onSelect }: PageTreeItemProps) {
  const [expanded, setExpanded] = useState(true);
  const hasChildren = page.children && page.children.length > 0;
  const location = useLocation();

  const isActive = location.pathname.includes(`/pages/${page.id}`);

  return (
    <div>
      <button
        type="button"
        onClick={() => onSelect(page)}
        className={cn(
          "flex items-center gap-1.5 py-1.5 text-sm rounded-r-md cursor-pointer transition-colors border-l-[3px] w-full text-left",
          isActive
            ? "bg-primary/10 border-l-primary text-primary"
            : "border-l-transparent text-muted-foreground hover:bg-muted/50"
        )}
        style={{ paddingLeft: `${level * 16 + 12}px`, paddingRight: "8px" }}
      >
        {hasChildren ? (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setExpanded(!expanded);
            }}
            className="p-0.5 hover:bg-gray-200 dark:hover:bg-gray-700 rounded shrink-0"
            aria-label={expanded ? `Collapse ${page.title}` : `Expand ${page.title}`}
          >
            {expanded ? (
              <ChevronDown className="w-3.5 h-3.5" />
            ) : (
              <ChevronRight className="w-3.5 h-3.5" />
            )}
          </button>
        ) : (
          <div className="w-4 shrink-0" />
        )}
        <FileText className="w-4 h-4 shrink-0" />
        <span className="truncate">{page.title}</span>
      </button>
      {hasChildren && expanded && (
        <div>
          {page.children.map((child: any) => (
            <PageTreeItem
              key={child.id}
              page={child}
              level={level + 1}
              onSelect={onSelect}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function ContextItem({
  item,
  active,
  onNavigate,
}: {
  item: ContextualSidebarItem;
  active: boolean;
  onNavigate: () => void;
}) {
  return (
    <Link
      to={item.route}
      onClick={onNavigate}
        className={cn(
          "flex items-center gap-3 px-3 py-2 rounded-r-md text-sm transition-colors border-l-[3px]",
          active
            ? "bg-primary/10 border-l-primary text-primary"
            : "border-l-transparent text-foreground/70 hover:bg-muted/50"
        )}
    >
      <span className={cn("w-4 h-4 flex items-center justify-center shrink-0", active ? "text-primary" : "text-muted-foreground")}>
        {item.icon}
      </span>
      <span className="truncate flex-1">{item.label}</span>
      {item.badge !== undefined && (
        <span className="px-1.5 py-0.5 text-[10px] font-medium bg-muted text-muted-foreground rounded-full">
          {item.badge}
        </span>
      )}
    </Link>
  );
}

function QuickPanelTrigger({
  item,
  active,
  expanded,
  onToggle,
}: {
  item: ContextualSidebarItem;
  active: boolean;
  expanded: boolean;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-expanded={expanded}
      aria-controls={`sidebar-${item.id}-panel`}
      aria-label={item.label}
      className={cn(
        "flex w-full items-center gap-3 rounded-r-md border-l-[3px] px-3 py-2 text-left text-sm transition-colors",
        active || expanded
          ? "border-l-primary bg-primary/10 text-primary"
          : "border-l-transparent text-foreground/70 hover:bg-muted/50"
      )}
    >
      <span className={cn("flex h-4 w-4 shrink-0 items-center justify-center", active || expanded ? "text-primary" : "text-muted-foreground")}>{item.icon}</span>
      <span className="min-w-0 flex-1 truncate">{item.label}</span>
      <ChevronRight className={cn("h-4 w-4 shrink-0 transition-transform", expanded && "rotate-90")} aria-hidden="true" />
    </button>
  );
}

export function Sidebar() {
  const navigate = useNavigate();
  const location = useLocation();
  const {
    spaces,
    currentSpace,
    pages,
    favoriteSpaces,
    setCurrentSpace,
    sidebarOpen,
    setSidebarOpen,
    fetchSpaces,
  } = useAppStore();
  const { visitedItems } = useVisitedItems();
  const { favorites } = useFavorites();
  const [quickPanel, setQuickPanel] = useState<SidebarQuickPanelKind | null>(null);
  const sidebarRef = useRef<HTMLElement>(null);

  const fetchedRef = useRef(false);

  useEffect(() => {
    if (spaces.length === 0 && !fetchedRef.current) {
      fetchedRef.current = true;
      fetchSpaces();
    }
  }, [spaces.length, fetchSpaces]);

  const handleSelectSpace = (space: any) => {
    setCurrentSpace(space);
    navigate(`/spaces/${space.id}`);
    if (window.matchMedia("(max-width: 1023px)").matches) setSidebarOpen(false);
  };

  const handleSelectPage = (page: any) => {
    navigate(`/pages/${page.id}/edit`);
    if (window.matchMedia("(max-width: 1023px)").matches) setSidebarOpen(false);
  };

  const isActive = (path: string) => location.pathname === path;

  const context = useMemo(() => getSidebarContext(location.pathname), [location.pathname]);
  const config = useMemo(() => buildContextConfig(context, spaces, location.pathname, favoriteSpaces), [context, spaces, location.pathname, favoriteSpaces]);

  const handleNavigate = () => {
    setQuickPanel(null);
    if (window.matchMedia("(max-width: 1023px)").matches) setSidebarOpen(false);
  };

  useEffect(() => {
    setQuickPanel(null);
  }, [location.pathname]);

  useEffect(() => {
    if (!sidebarOpen) setQuickPanel(null);
  }, [sidebarOpen]);

  useEffect(() => {
    if (!quickPanel) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setQuickPanel(null);
    };
    const handlePointerDown = (event: PointerEvent) => {
      if (!sidebarRef.current?.contains(event.target as Node)) setQuickPanel(null);
    };
    document.addEventListener("keydown", handleKeyDown);
    document.addEventListener("pointerdown", handlePointerDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("pointerdown", handlePointerDown);
    };
  }, [quickPanel]);

  return (
    <>
      {!sidebarOpen && (
        <button
          onClick={() => setSidebarOpen(true)}
          className="fixed left-2 top-2 z-50 hidden h-8 w-8 items-center justify-center rounded-lg bg-white text-muted-foreground shadow-md transition-colors hover:bg-muted hover:text-foreground dark:bg-gray-900 lg:flex"
          aria-label="Expandir barra lateral"
        >
          <Menu className="w-5 h-5" aria-hidden="true" />
        </button>
      )}

      {sidebarOpen && (
        <button
          type="button"
          className="fixed inset-0 z-30 bg-slate-950/45 backdrop-blur-[1px] lg:hidden"
          onClick={() => setSidebarOpen(false)}
          aria-label="Cerrar navegación"
        />
      )}

      {sidebarOpen && (
        <aside ref={sidebarRef} className="fixed inset-y-0 left-0 z-40 flex w-[min(18rem,calc(100vw-3rem))] shrink-0 flex-col border-r border-border bg-card shadow-2xl shadow-slate-950/20 lg:static lg:z-auto lg:w-60 lg:shadow-none">
      {/* subtle glow on the right edge */}
      <div className="absolute right-0 top-0 bottom-0 w-px bg-gradient-to-b from-primary/30 via-primary/10 to-transparent pointer-events-none" />

      {/* Header */}
      <div className="h-12 px-3 border-b border-border flex items-center relative">
        <div className="flex items-center gap-2 w-full min-w-0">
          <AppSwitcher />
          <Link
            to="/"
            className="flex items-center gap-2 min-w-0 rounded px-1.5 py-1 hover:bg-muted transition-colors"
          >
            <div className="w-8 h-8 bg-primary rounded-md flex items-center justify-center shrink-0 shadow-sm shadow-primary/20">
              <Home className="w-4 h-4 text-primary-foreground" />
            </div>
            <span className="font-semibold text-sm text-foreground truncate">
              QA Wiki
            </span>
          </Link>
          <button
            onClick={() => setSidebarOpen(false)}
            className="ml-auto w-8 h-8 rounded flex items-center justify-center text-muted-foreground hover:bg-muted transition-colors"
            aria-label="Cerrar navegación"
          >
            <PanelLeftClose className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Contextual nav */}
      {config && (
        <div className="flex-1 overflow-y-auto sidebar-scroll">
          {/* Context section title */}
          {context !== "home" && (
            <div className="px-3 pt-3 pb-1">
              <div className="flex items-center gap-2 text-xs font-semibold text-muted-foreground uppercase tracking-[0.08em]">
                {config.icon}
                <span>{config.title}</span>
              </div>
            </div>
          )}

          {/* Context items */}
          <nav className={cn("px-1.5 pb-2 space-y-0.5", context === "home" && "pt-3")}>
            {config.items.map((item) => {
              const panelKind = item.id === "recent" ? "recent" : item.id === "favorites" ? "favorites" : null;
              if (panelKind) {
                return (
                  <QuickPanelTrigger
                    key={item.id}
                    item={item}
                    active={isActive(item.route)}
                    expanded={quickPanel === panelKind}
                    onToggle={() => setQuickPanel((current) => current === panelKind ? null : panelKind)}
                  />
                );
              }
              return (
                <ContextItem
                  key={item.id}
                  item={item}
                  active={isActive(item.route)}
                  onNavigate={handleNavigate}
                />
              );
            })}
          </nav>

          {/* Space pages sub-tree */}
          {context === "spaces" && currentSpace && pages.length > 0 && (
            <div className="px-1.5 pb-3">
              <div className="border-t border-border pt-3 mt-1">
                <div className="flex items-center gap-2 px-3 py-1 mb-1">
                  <FileText className="w-3.5 h-3.5 text-muted-foreground" />
                  <span className="text-xs font-semibold text-muted-foreground uppercase tracking-[0.08em]">
                    Páginas
                  </span>
                </div>
                {pages.map((page) => (
                  <PageTreeItem
                    key={page.id}
                    page={page}
                    onSelect={handleSelectPage}
                  />
                ))}
              </div>
            </div>
          )}

          {/* Acceso rápido dinámico */}
          <div className="px-1.5 pb-3 pt-1 border-t border-border mt-1">
            <div className="px-2 py-1.5 mb-0.5 flex items-center gap-2">
              <History className="w-3 h-3 text-muted-foreground" />
              <span className="text-xs font-semibold text-muted-foreground uppercase tracking-[0.08em]">
                Acceso rápido
              </span>
            </div>
            {visitedItems.length > 0 ? (
              <nav className="space-y-0.5">
                {visitedItems.slice(0, 20).map((item) => (
                  <ContextItem
                    key={`${item.type}-${item.id}`}
                    item={{
                      id: `${item.type}-${item.id}`,
                      label: item.name,
                      icon: <span className="text-xs">{item.icon || "📄"}</span>,
                      route: item.href,
                    }}
                    active={isActive(item.href)}
                    onNavigate={handleNavigate}
                  />
                ))}
              </nav>
            ) : (
              <p className="px-3 py-2 text-xs text-muted-foreground italic">
                Aún no has visitado nada
              </p>
            )}
          </div>
        </div>
      )}

      {/* Fallback when no config */}
      {!config && (
        <div className="flex-1 flex items-center justify-center px-4">
          <p className="text-xs text-muted-foreground text-center">
            Selecciona un módulo para ver sus opciones
          </p>
        </div>
      )}
        {quickPanel && (
          <SidebarQuickPanel
            key={quickPanel}
            kind={quickPanel}
            visitedItems={visitedItems}
            favorites={favorites}
            onClose={() => setQuickPanel(null)}
            onNavigate={handleNavigate}
          />
        )}
        </aside>
      )}
    </>
  );
}
