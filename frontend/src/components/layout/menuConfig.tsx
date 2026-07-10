import { ReactNode } from "react";
import {
  User,
  Clock,
  Star,
  LayoutDashboard,
  Home,
  Folder,
  Settings,
  Plus,
  FileText,
  CheckCircle2,
  ClipboardList,
  BarChart3,
  Shield,
  Bug,
} from "lucide-react";
import type { Space } from "@/types";

export interface MenuItem {
  id: string;
  label: string;
  icon: ReactNode;
  route: string;
}

export interface MenuSection {
  section: string;
  items: MenuItem[];
}

interface MenuSectionConfig {
  section: string;
  items: (MenuItem | "spaces")[];
}

const BASE_SECTIONS: MenuSectionConfig[] = [
  {
    section: "Principal",
    items: [
      { id: "para-ti", label: "Para ti", icon: <User className="w-4 h-4" />, route: "/for-you" },
      { id: "recientes", label: "Recientes", icon: <Clock className="w-4 h-4" />, route: "/recent" },
      { id: "favoritos", label: "Favoritos", icon: <Star className="w-4 h-4" />, route: "/favorites" },
      { id: "dashboard", label: "Dashboard", icon: <LayoutDashboard className="w-4 h-4" />, route: "/dashboard" },
      { id: "home-page", label: "Inicio", icon: <Home className="w-4 h-4" />, route: "/home" },
    ],
  },
];

const STATIC_SECTIONS: MenuSectionConfig[] = [
  {
    section: "GTI-CPP-PRO",
    items: [
      { id: "gti-certs", label: "Certificaciones", icon: <Shield className="w-4 h-4" />, route: "/certifications" },
      { id: "gti-defects", label: "Defectos", icon: <Bug className="w-4 h-4" />, route: "/defects" },
      { id: "gti-formats", label: "Formatos oficiales", icon: <FileText className="w-4 h-4" />, route: "/formats" },
    ],
  },
  {
    section: "Time Tracker",
    items: [
      { id: "time-tracker", label: "Time Tracker", icon: <Clock className="w-4 h-4" />, route: "/time-tracker" },
      { id: "time-reports", label: "Reporte de horas", icon: <BarChart3 className="w-4 h-4" />, route: "/time-reports" },
    ],
  },
];

export function buildMenuSections(spaces: Space[]): MenuSection[] {
  const sections: MenuSection[] = [];

  for (const base of BASE_SECTIONS) {
    sections.push({
      section: base.section,
      items: base.items as MenuItem[],
    });
  }

  sections.push({
    section: "Espacios",
    items: [
      ...spaces.map(
        (s): MenuItem => ({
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
        label: "Crear nuevo espacio",
        icon: <Plus className="w-4 h-4" />,
        route: "/spaces/new",
      },
    ],
  });

  for (const staticSection of STATIC_SECTIONS) {
    sections.push({
      section: staticSection.section,
      items: staticSection.items as MenuItem[],
    });
  }

  return sections;
}
