import type { ReactNode } from "react";
import {
  LayoutDashboard,
  Home,
  Star,
  Clock,
  Folder,
  Settings,
  Plus,
  FileText,
  BarChart3,
  Briefcase,
  Activity,
  Calendar,
  Users,
  Shield,
  Bug,
  Bell,
  Tag,
  User,
  MessageSquare,
} from "lucide-react";
import type { Space } from "@/types";

export interface ContextualSidebarItem {
  id: string;
  label: string;
  icon: ReactNode;
  route: string;
  badge?: string | number;
}

export interface ContextConfig {
  title: string;
  icon: ReactNode;
  items: ContextualSidebarItem[];
  bottomItems?: ContextualSidebarItem[];
}

function contextItems(items: ContextualSidebarItem[]) {
  return items;
}

export function getSidebarContext(pathname: string): string {
  if (pathname === "/") return "home";
  if (pathname.startsWith("/home")) return "home";
  if (pathname.startsWith("/recent")) return "home";
  if (pathname.startsWith("/for-you")) return "home"; // Changed to "home" to show Jira-like sidebar
  if (pathname.startsWith("/chat")) return "chat";
  if (pathname.startsWith("/dashboard")) return "home"; // Added to treat dashboard as home context
  if (pathname.startsWith("/favorites")) return "home";
  if (pathname.startsWith("/notifications")) return "home";
  if (pathname.startsWith("/status-updates")) return "home";
  if (pathname.startsWith("/labels")) return "home";
  if (pathname.startsWith("/spaces")) return "spaces";
  if (pathname.startsWith("/certifications") || pathname.startsWith("/test-cases"))
    return "certifications";
  if (pathname.startsWith("/defects")) return "defects";
  if (pathname.startsWith("/formats")) return "formats";
  if (
    pathname.startsWith("/time-tracker") ||
    pathname.startsWith("/time-calendar") ||
    pathname.startsWith("/time-dashboard") ||
    pathname.startsWith("/time-reports") ||
    pathname.startsWith("/time-projects") ||
    pathname.startsWith("/time-team")
  ) return "time";
  if (pathname.startsWith("/admin")) return "admin";
  if (pathname.startsWith("/profile")) return "profile";
  if (pathname.startsWith("/account-settings")) return "profile";
  if (pathname.startsWith("/notifications/settings")) return "profile";
  if (pathname.startsWith("/notifications")) return "home";
  return "home";
}

export function buildContextConfig(
  context: string,
  spaces: Space[],
  currentPath: string,
  favorites?: Set<number>,
): ContextConfig | null {
  const sortedSpaces = favorites
    ? [...spaces].sort((a, b) => {
        const aFav = favorites.has(a.id) ? 0 : 1;
        const bFav = favorites.has(b.id) ? 0 : 1;
        return aFav - bFav;
      })
    : spaces;
  switch (context) {
    case "chat":
      return {
        title: "Chat QA",
        icon: <MessageSquare className="w-4 h-4" />,
        items: contextItems([
          {
            id: "chat-conversation",
            label: "Conversación",
            icon: <MessageSquare className="w-4 h-4" />,
            route: "/chat",
          },
        ]),
      };

     case "home":
       return {
          title: "Inicio",
         icon: <Home className="w-4 h-4" />,
         items: contextItems([
           {
             id: "for-you",
             label: "Para ti",
             icon: <Star className="w-4 h-4" />,
             route: "/for-you",
           },
           {
             id: "recent",
             label: "Recientes",
             icon: <Clock className="w-4 h-4" />,
             route: "/recent",
           },
{
              id: "favorites",
              label: "Marcadas como favoritas",
              icon: <Star className="w-4 h-4" />,
              route: "/favorites",
            },
            {
              id: "notifications",
              label: "Notificaciones",
              icon: <Bell className="w-4 h-4" />,
              route: "/notifications",
            },

{
              id: "status-updates",
              label: "Actualizaciones de estado",
              icon: <Activity className="w-4 h-4" />,
              route: "/status-updates",
            },
            {
              id: "labels",
              label: "Etiquetas",
              icon: <Tag className="w-4 h-4" />,
              route: "/labels",
            },
         ]),
       };

    case "spaces": {
      const spaceMatch = currentPath.match(/\/spaces\/(\d+)/);
      const currentSpaceId = spaceMatch ? Number(spaceMatch[1]) : null;
      const currentSpace = spaces.find((s) => s.id === currentSpaceId);
      const visibleSpaces = sortedSpaces.filter((s) => s.status !== "archived" || s.id === currentSpaceId);

      return {
        title: "Espacios",
        icon: <Folder className="w-4 h-4" />,
        items: contextItems([
          ...visibleSpaces.map(
            (s): ContextualSidebarItem => ({
              id: `space-${s.id}`,
              label: s.name,
              icon: <span className="w-4 h-4 flex items-center justify-center text-sm leading-none">{s.icon || "📁"}</span>,
              route: `/spaces/${s.id}`,
            })
          ),
          {
            id: "admin-espacios",
            label: "Administrar espacios",
            icon: <Settings className="w-4 h-4" />,
            route: "/spaces/manage",
          },
          {
            id: "new-espacio",
            label: "Crear espacio",
            icon: <Plus className="w-4 h-4" />,
            route: "/spaces/new",
          },
        ]),
      };
    }

    case "certifications":
      return {
        title: "GTI Certificaciones",
        icon: <Shield className="w-4 h-4" />,
        items: contextItems([
          { id: "gcert-all", label: "Todas", icon: <FileText className="w-4 h-4" />, route: "/certifications" },
          { id: "gcert-new", label: "Nueva certificación", icon: <Plus className="w-4 h-4" />, route: "/certifications/new" },
          { id: "gcert-docs", label: "Documentacion evidencias", icon: <FileText className="w-4 h-4" />, route: "/certifications/documentation" },
          { id: "gcert-defects", label: "Defectos", icon: <Bug className="w-4 h-4" />, route: "/defects" },
          { id: "gcert-formats", label: "Formatos oficiales", icon: <FileText className="w-4 h-4" />, route: "/formats" },
        ]),
      };

    case "defects":
      return {
        title: "Defectos",
        icon: <Bug className="w-4 h-4" />,
        items: contextItems([
          { id: "def-all", label: "Todos los defectos", icon: <Bug className="w-4 h-4" />, route: "/defects" },
          { id: "def-new", label: "Nuevo defecto", icon: <Plus className="w-4 h-4" />, route: "/defects/new" },
          { id: "def-cert", label: "Ir a certificaciones", icon: <FileText className="w-4 h-4" />, route: "/certifications" },
        ]),
      };

    case "formats":
      return {
        title: "Formatos oficiales",
        icon: <FileText className="w-4 h-4" />,
        items: contextItems([
          { id: "fmt-all", label: "Generar formato", icon: <FileText className="w-4 h-4" />, route: "/formats" },
        ]),
      };

    case "time":
      return {
        title: "Time Tracker QA",
        icon: <Clock className="w-4 h-4" />,
        items: contextItems([
          {
            id: "time-tracker",
            label: "Time Tracker",
            icon: <Clock className="w-4 h-4" />,
            route: "/time-tracker",
          },
          {
            id: "time-calendar",
            label: "Calendario",
            icon: <Calendar className="w-4 h-4" />,
            route: "/time-calendar",
          },
          {
            id: "time-dashboard",
            label: "Dashboard",
            icon: <LayoutDashboard className="w-4 h-4" />,
            route: "/time-dashboard",
          },
          {
            id: "time-reports",
            label: "Reportes",
            icon: <BarChart3 className="w-4 h-4" />,
            route: "/time-reports",
          },
          {
            id: "time-projects",
            label: "Proyectos",
            icon: <Briefcase className="w-4 h-4" />,
            route: "/time-projects",
          },
          {
            id: "time-team",
            label: "Team",
            icon: <Users className="w-4 h-4" />,
            route: "/time-team",
          },
        ]),
      };

    case "admin":
      return {
        title: "Administración",
        icon: <Users className="w-4 h-4" />,
        items: contextItems([
          {
            id: "admin-users",
            label: "Usuarios",
            icon: <Users className="w-4 h-4" />,
            route: "/admin/users",
          },
          {
            id: "admin-spaces",
            label: "Espacios",
            icon: <Folder className="w-4 h-4" />,
            route: "/spaces/manage",
          },
          {
            id: "admin-qa-dashboard",
            label: "Dashboard QA",
            icon: <LayoutDashboard className="w-4 h-4" />,
            route: "/admin/qa-dashboard",
          },
        ]),
      };

    case "profile":
      return {
        title: "Mi Cuenta",
        icon: <User className="w-4 h-4" />,
        items: contextItems([
          {
            id: "profile-view",
            label: "Mi Perfil",
            icon: <User className="w-4 h-4" />,
            route: "/profile",
          },
          {
            id: "profile-settings",
            label: "Configuración",
            icon: <Settings className="w-4 h-4" />,
            route: "/account-settings",
          },
          {
            id: "profile-notifications",
            label: "Notificaciones",
            icon: <Bell className="w-4 h-4" />,
            route: "/notifications/settings",
          },
        ]),
      };

    default:
      return null;
  }
}
