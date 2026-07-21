import { useState, useRef } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import {
  LayoutGrid,
  Home,
  FileText,
  Folder,
  Clock,
  BarChart3,
  Settings,
  Shield,
  Bug,
  ScrollText,
  MessageSquare,
} from "lucide-react";
import { cn } from "@/utils/cn";
import { useClickOutside } from "@/hooks/useClickOutside";

interface AppItem {
  id: string;
  label: string;
  icon: React.ReactNode;
  route: string;
  description: string;
}

const APPS: AppItem[] = [
  {
    id: "inicio",
    label: "Inicio",
    icon: <Home className="w-5 h-5" />,
    route: "/",
    description: "Página de inicio",
  },
  {
    id: "for-you",
    label: "QA Wiki",
    icon: <LayoutGrid className="w-5 h-5" />,
    route: "/for-you",
    description: "Tu espacio personal",
  },
  {
    id: "chat",
    label: "Chat QA",
    icon: <MessageSquare className="w-5 h-5" />,
    route: "/chat",
    description: "Asistente de trabajo QA",
  },
  {
    id: "certifications",
    label: "Certificaciones GTI",
    icon: <Shield className="w-5 h-5" />,
    route: "/certifications",
    description: "Gestión de certificaciones QA",
  },
  {
    id: "doc-evidences",
    label: "Doc. Evidencias",
    icon: <ScrollText className="w-5 h-5" />,
    route: "/certifications/documentation",
    description: "Generar Word de evidencias QA",
  },
  {
    id: "defects",
    label: "Defectos",
    icon: <Bug className="w-5 h-5" />,
    route: "/defects",
    description: "BUG-XXXXX Matriz de defectos",
  },
  {
    id: "formats",
    label: "Formatos",
    icon: <FileText className="w-5 h-5" />,
    route: "/formats",
    description: "FOR-1 a FOR-5 oficiales",
  },
  {
    id: "spaces",
    label: "Espacios QA",
    icon: <Folder className="w-5 h-5" />,
    route: "/spaces/manage",
    description: "Documentación y wikis",
  },
  {
    id: "time-tracker",
    label: "Time Tracker",
    icon: <Clock className="w-5 h-5" />,
    route: "/time-tracker",
    description: "Control de tiempo trabajado",
  },
  {
    id: "reports",
    label: "Reportes",
    icon: <BarChart3 className="w-5 h-5" />,
    route: "/time-reports",
    description: "Estadísticas y reportes",
  },
  {
    id: "admin",
    label: "Administración",
    icon: <Shield className="w-5 h-5" />,
    route: "/admin/users",
    description: "Gestión de usuarios y roles",
  },
];

export function AppSwitcher() {
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const menuRef = useRef<HTMLDivElement>(null);
  useClickOutside(menuRef, () => setOpen(false));

  const currentApp = APPS.find((app) => {
    if (app.route === "/") return location.pathname === "/";
    return location.pathname.startsWith(app.route);
  });

  return (
    <div ref={menuRef} className="relative">
      <button
        onClick={() => setOpen((prev) => !prev)}
        className={cn(
          "p-2 rounded-lg transition-colors",
          open
            ? "bg-primary/10 text-primary"
            : "text-muted-foreground hover:bg-muted"
        )}
        aria-label="Cambiar sitios o aplicaciones"
        aria-expanded={open}
      >
        <LayoutGrid className="w-5 h-5" aria-hidden="true" />
      </button>

      {open && (
        <div className="absolute left-0 top-full mt-2 w-[min(320px,calc(100vw-4rem))] bg-card border border-border rounded-xl shadow-lg z-50 overflow-hidden">
          <div className="px-4 py-3 border-b border-border">
            <h3 className="text-sm font-semibold text-foreground">
              Cambiar sitios o aplicaciones
            </h3>
            <p className="text-xs text-muted-foreground mt-0.5">
              Selecciona un módulo para navegar
            </p>
          </div>

          <div className="p-2 max-h-80 overflow-y-auto">
            <div className="grid grid-cols-2 gap-1">
              {APPS.map((app) => {
                const isActive =
                  app.route === "/"
                    ? location.pathname === "/"
                    : location.pathname.startsWith(app.route);
                return (
                  <button
                    key={app.id}
                    onClick={() => {
                      navigate(app.route);
                      setOpen(false);
                    }}
                    className={cn(
                      "flex flex-col items-center gap-1.5 p-3 rounded-lg text-center transition-colors",
                      isActive
                        ? "bg-primary/10 text-primary ring-1 ring-primary/20"
                        : "text-foreground/70 hover:bg-muted"
                    )}
                  >
                    <div
                      className={cn(
                        "w-10 h-10 rounded-lg flex items-center justify-center",
                        isActive
                          ? "bg-primary/15"
                          : "bg-muted"
                      )}
                    >
                      {app.icon}
                    </div>
                    <span className="text-xs font-medium">{app.label}</span>
                    <span className="text-[10px] text-muted-foreground leading-tight">
                      {app.description}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
