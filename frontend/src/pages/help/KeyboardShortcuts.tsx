import { useState, useMemo } from "react";
import { Keyboard, ArrowLeft, Search, Monitor, Smartphone } from "lucide-react";
import { Link } from "react-router-dom";

interface Shortcut {
  keys: string[];
  keysMac: string[];
  description: string;
  scope: "global" | "page" | "editor";
}

interface ShortcutGroup {
  title: string;
  icon: string;
  shortcuts: Shortcut[];
}

const SHORTCUT_GROUPS: ShortcutGroup[] = [
  {
    title: "Navegación general",
    icon: "🌐",
    shortcuts: [
      { keys: ["Ctrl", "K"], keysMac: ["⌘", "K"], description: "Búsqueda global", scope: "global" },
      { keys: ["Ctrl", "1"], keysMac: ["⌘", "1"], description: "Ir a Home", scope: "global" },
      { keys: ["Ctrl", "2"], keysMac: ["⌘", "2"], description: "Ir a Dashboard", scope: "global" },
      { keys: ["Ctrl", "3"], keysMac: ["⌘", "3"], description: "Ir a Certificaciones", scope: "global" },
      { keys: ["Ctrl", "4"], keysMac: ["⌘", "4"], description: "Ir a Defectos", scope: "global" },
      { keys: ["Ctrl", "5"], keysMac: ["⌘", "5"], description: "Ir a Time Tracker", scope: "global" },
      { keys: ["Alt", "←"], keysMac: ["⌘", "←"], description: "Volver atrás", scope: "global" },
      { keys: ["Escape"], keysMac: ["Esc"], description: "Cerrar modal / menú", scope: "global" },
      { keys: ["?"], keysMac: ["?"], description: "Mostrar ayuda de atajos", scope: "global" },
    ],
  },
  {
    title: "Páginas y editor",
    icon: "📝",
    shortcuts: [
      { keys: ["Ctrl", "N"], keysMac: ["⌘", "N"], description: "Nueva página", scope: "page" },
      { keys: ["Ctrl", "S"], keysMac: ["⌘", "S"], description: "Guardar página", scope: "editor" },
      { keys: ["Ctrl", "B"], keysMac: ["⌘", "B"], description: "Negrita", scope: "editor" },
      { keys: ["Ctrl", "I"], keysMac: ["⌘", "I"], description: "Itálica", scope: "editor" },
      { keys: ["Ctrl", "U"], keysMac: ["⌘", "U"], description: "Subrayado", scope: "editor" },
      { keys: ["Ctrl", "Shift", "K"], keysMac: ["⌘", "⇧", "K"], description: "Insertar enlace", scope: "editor" },
      { keys: ["Ctrl", "Z"], keysMac: ["⌘", "Z"], description: "Deshacer", scope: "editor" },
      { keys: ["Ctrl", "Shift", "Z"], keysMac: ["⌘", "⇧", "Z"], description: "Rehacer", scope: "editor" },
    ],
  },
  {
    title: "Certificaciones",
    icon: "🛡️",
    shortcuts: [
      { keys: ["Ctrl", "Shift", "N"], keysMac: ["⌘", "⇧", "N"], description: "Nueva certificación", scope: "page" },
      { keys: ["Ctrl", "Shift", "I"], keysMac: ["⌘", "⇧", "I"], description: "Importar casos desde Excel", scope: "page" },
      { keys: ["Ctrl", "Shift", "D"], keysMac: ["⌘", "⇧", "D"], description: "Reportar defecto", scope: "page" },
      { keys: ["Ctrl", "Shift", "E"], keysMac: ["⌘", "⇧", "E"], description: "Exportar a PDF", scope: "page" },
    ],
  },
  {
    title: "Time Tracker",
    icon: "⏱️",
    shortcuts: [
      { keys: ["Ctrl", "T"], keysMac: ["⌘", "T"], description: "Iniciar / Detener timer", scope: "global" },
      { keys: ["Ctrl", "Shift", "T"], keysMac: ["⌘", "⇧", "T"], description: "Registrar tiempo manual", scope: "page" },
      { keys: ["Ctrl", "R"], keysMac: ["⌘", "R"], description: "Ir a reportes de tiempo", scope: "page" },
    ],
  },
];

const SCOPE_LABELS: Record<string, string> = {
  global: "Global",
  page: "Página",
  editor: "Editor",
};

const SCOPE_COLORS: Record<string, string> = {
  global: "bg-primary/10 text-primary",
  page: "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400",
  editor: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400",
};

export function KeyboardShortcutsPage() {
  const [search, setSearch] = useState("");
  const [isMac, setIsMac] = useState(() => navigator.platform.includes("Mac"));
  const [scopeFilter, setScopeFilter] = useState<string | null>(null);

  const filtered = useMemo(() => {
    let groups = SHORTCUT_GROUPS;
    if (search.trim()) {
      const q = search.toLowerCase();
      groups = groups
        .map((g) => ({
          ...g,
          shortcuts: g.shortcuts.filter(
            (s) =>
              s.description.toLowerCase().includes(q) ||
              s.keys.join("+").toLowerCase().includes(q) ||
              s.keysMac.join("").toLowerCase().includes(q)
          ),
        }))
        .filter((g) => g.shortcuts.length > 0);
    }
    if (scopeFilter) {
      groups = groups
        .map((g) => ({
          ...g,
          shortcuts: g.shortcuts.filter((s) => s.scope === scopeFilter),
        }))
        .filter((g) => g.shortcuts.length > 0);
    }
    return groups;
  }, [search, scopeFilter]);

  return (
    <div className="p-6 max-w-5xl mx-auto animate-fade-in">
      <Link
        to="/help"
        className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground mb-6 transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        Volver al centro de ayuda
      </Link>

      <div className="mb-8">
        <div className="flex items-center gap-4 mb-2">
          <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center">
            <Keyboard className="w-6 h-6 text-primary" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-foreground">Atajos de teclado</h1>
            <p className="text-sm text-muted-foreground mt-0.5">
              Accede rápidamente a las funciones del sistema
            </p>
          </div>
        </div>
      </div>

      {/* Search + filters row */}
      <div className="flex flex-wrap items-center gap-3 mb-6">
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar atajo..."
            className="w-full pl-9 pr-3 py-2 bg-card border border-border rounded-xl text-sm text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all"
          />
        </div>

        <div className="flex items-center gap-1 bg-card border border-border rounded-xl p-1">
          {[null, "global", "page", "editor"].map((scope) => (
            <button
              key={scope ?? "all"}
              onClick={() => setScopeFilter(scope)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors ${
                scopeFilter === scope
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground hover:bg-muted"
              }`}
            >
              {scope ? SCOPE_LABELS[scope] : "Todas"}
            </button>
          ))}
        </div>

        {/* Mac/Win toggle */}
        <button
          onClick={() => setIsMac((prev) => !prev)}
          className="flex items-center gap-2 px-3 py-2 bg-card border border-border rounded-xl text-xs text-muted-foreground hover:text-foreground hover:border-primary/30 transition-all"
        >
          {isMac ? (
            <>
              <Monitor className="w-3.5 h-3.5" />
              Modo Windows
            </>
          ) : (
            <>
              <Smartphone className="w-3.5 h-3.5" />
              Modo Mac
            </>
          )}
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {filtered.map((group) => (
          <div key={group.title} className="bg-card rounded-2xl border border-border p-5">
            <div className="flex items-center gap-2 mb-4">
              <span className="text-base">{group.icon}</span>
              <h3 className="text-sm font-semibold text-foreground">{group.title}</h3>
            </div>
            <div className="space-y-2">
              {group.shortcuts.map((shortcut) => (
                <div
                  key={shortcut.description}
                  className="flex items-center justify-between gap-3 p-2 rounded-xl hover:bg-muted/50 transition-colors"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-sm text-muted-foreground truncate">{shortcut.description}</span>
                    <span className={`px-1.5 py-0.5 text-[9px] font-medium rounded-full shrink-0 ${SCOPE_COLORS[shortcut.scope]}`}>
                      {SCOPE_LABELS[shortcut.scope]}
                    </span>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    {(isMac ? shortcut.keysMac : shortcut.keys).map((key, i) => (
                      <span key={i} className="inline-flex items-center">
                        <kbd className="px-1.5 py-0.5 text-[10px] font-mono font-semibold bg-muted border border-border rounded-md text-foreground min-w-[22px] text-center">
                          {key}
                        </kbd>
                        {i < shortcut.keys.length - 1 && (
                          <span className="text-muted-foreground/50 mx-0.5 text-xs">+</span>
                        )}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      {filtered.length === 0 && (
        <div className="bg-card rounded-2xl border border-border p-12 text-center">
          <Keyboard className="w-10 h-10 mx-auto text-muted-foreground/30 mb-3" />
          <p className="text-foreground font-medium mb-1">Sin resultados</p>
          <p className="text-sm text-muted-foreground">
            No encontramos atajos para &ldquo;{search}&rdquo;
          </p>
        </div>
      )}

      <div className="mt-8 bg-card rounded-2xl border border-border p-5">
        <h3 className="text-sm font-semibold text-foreground mb-2">Nota</h3>
        <p className="text-sm text-muted-foreground leading-relaxed">
          Los atajos funcionan en la mayoría de las vistas del sistema. Algunos pueden no estar
          disponibles si el navegador los intercepta (ej: Ctrl+N para nueva ventana).
          Los atajos marcados como <span className="text-primary font-medium">Global</span> funcionan
          en cualquier pantalla. Los de <span className="text-amber-600 dark:text-amber-400 font-medium">Página</span>
          requieren estar en la vista correspondiente. Los de <span className="text-emerald-600 dark:text-emerald-400 font-medium">Editor</span>
          funcionan solo dentro del editor de páginas.
        </p>
      </div>
    </div>
  );
}
