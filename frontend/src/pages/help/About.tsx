import { useState } from "react";
import {
  Terminal, Shield, BookOpen, Cpu, GitBranch, ArrowLeft, Mail,
  Globe, ExternalLink, Calendar, Tag, ChevronDown, ChevronUp,
} from "lucide-react";
import { Link } from "react-router-dom";

const TECH_STACK = [
  { label: "Frontend", value: "React 18 + TypeScript + Vite 5" },
  { label: "UI", value: "Tailwind CSS 3 + shadcn/ui" },
  { label: "Backend", value: "FastAPI (Python 3.12)" },
  { label: "Base de datos", value: "SQLite 3" },
  { label: "Editor", value: "TipTap v2 (ProseMirror)" },
  { label: "Iconos", value: "Lucide React" },
  { label: "Testing E2E", value: "Playwright" },
  { label: "PDF", value: "LibreOffice + DOCX templates" },
];

const SYSTEM_REQUIREMENTS = [
  { label: "Navegador", value: "Chrome 90+, Firefox 88+, Edge 90+, Safari 15+" },
  { label: "Resolución", value: "Mínimo 1280×720, recomendado 1920×1080" },
  { label: "Conexión", value: "Internet estable (mínimo 2 Mbps)" },
  { label: "Roles", value: "Autenticación por usuario y contraseña" },
];

const CHANGELOG = [
  {
    version: "1.0.0",
    date: "Mayo 2026",
    changes: [
      "Lanzamiento oficial del sistema QA Wiki Manager",
      "Gestión completa de certificaciones GTI-CPP-PRO",
      "Importación de casos desde Excel (FOR-2)",
      "Editor de páginas TipTap con texto enriquecido",
      "Matriz de defectos BUG-XXXXX",
      "Time Tracker con timer y registro manual",
      "Reportes de tiempo con gráficos",
      "Generación de PDF (FOR-1 a FOR-5)",
      "Gestión de usuarios y roles",
      "Dashboard administrativo con KPIs",
      "Centro de ayuda y documentación integrada",
      "Atajos de teclado globales",
      "Modo oscuro completo",
      "Notificaciones en tiempo real",
    ],
  },
  {
    version: "0.9.0",
    date: "Marzo 2026",
    changes: [
      "Beta cerrada — pruebas internas",
      "Flujo básico de certificaciones",
      "CRUD de espacios y páginas",
      "Autenticación de usuarios",
    ],
  },
];

export function AboutPage() {
  const [showChangelog, setShowChangelog] = useState(false);

  return (
    <div className="p-6 max-w-3xl mx-auto animate-fade-in">
      <Link
        to="/help"
        className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground mb-6 transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        Volver al centro de ayuda
      </Link>

      {/* Hero */}
      <div className="bg-card rounded-2xl border border-border p-8 mb-6 text-center">
        <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center mx-auto mb-4 border border-primary/20">
          <Terminal className="w-7 h-7 text-primary" />
        </div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">QA Wiki Manager</h1>
        <p className="text-muted-foreground mt-1 font-mono text-sm">
          v1.0.0 &mdash; GTI-CPP-PRO Certification Platform
        </p>
        <div className="flex items-center justify-center gap-4 mt-4 text-xs text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <GitBranch className="w-3.5 h-3.5" /> main
          </span>
          <span className="flex items-center gap-1.5">
            <Calendar className="w-3.5 h-3.5" /> Mayo 2026
          </span>
        </div>
      </div>

      {/* About */}
      <div className="bg-card rounded-2xl border border-border p-6 mb-6">
        <div className="flex items-center gap-3 mb-3">
          <BookOpen className="w-5 h-5 text-primary" />
          <h2 className="font-semibold text-foreground">Acerca de</h2>
        </div>
        <p className="text-sm text-muted-foreground leading-relaxed">
          QA Wiki Manager es una herramienta diseñada para gestionar el proceso de certificación
          GTI-CPP-PRO. Proporciona un flujo de trabajo completo desde la solicitud de certificación
          hasta la generación de informes, incluyendo la gestión de casos de prueba, defectos y
          control de tiempo.
        </p>
      </div>

      {/* Tech stack */}
      <div className="bg-card rounded-2xl border border-border p-6 mb-6">
        <div className="flex items-center gap-3 mb-4">
          <Cpu className="w-5 h-5 text-primary" />
          <h2 className="font-semibold text-foreground">Stack tecnológico</h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {TECH_STACK.map((tech) => (
            <div
              key={tech.label}
              className="flex items-center justify-between p-3 rounded-xl bg-muted/30 border border-border/50"
            >
              <span className="text-xs text-muted-foreground font-medium">{tech.label}</span>
              <span className="text-xs text-foreground font-mono text-right ml-2">{tech.value}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Requirements */}
      <div className="bg-card rounded-2xl border border-border p-6 mb-6">
        <div className="flex items-center gap-3 mb-4">
          <Globe className="w-5 h-5 text-primary" />
          <h2 className="font-semibold text-foreground">Requisitos del sistema</h2>
        </div>
        <div className="space-y-2">
          {SYSTEM_REQUIREMENTS.map((req) => (
            <div
              key={req.label}
              className="flex items-start gap-3 p-3 rounded-xl bg-muted/30 border border-border/50"
            >
              <span className="text-xs text-muted-foreground font-medium w-24 shrink-0">{req.label}</span>
              <span className="text-xs text-foreground">{req.value}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Changelog */}
      <div className="bg-card rounded-2xl border border-border p-6 mb-6">
        <button
          onClick={() => setShowChangelog(!showChangelog)}
          className="flex items-center justify-between w-full text-left"
        >
          <div className="flex items-center gap-3">
            <Tag className="w-5 h-5 text-primary" />
            <h2 className="font-semibold text-foreground">Historial de versiones</h2>
          </div>
          {showChangelog ? (
            <ChevronUp className="w-4 h-4 text-muted-foreground" />
          ) : (
            <ChevronDown className="w-4 h-4 text-muted-foreground" />
          )}
        </button>
        {showChangelog && (
          <div className="mt-4 space-y-4">
            {CHANGELOG.map((release) => (
              <div key={release.version} className="border-l-2 border-primary/30 pl-4">
                <div className="flex items-center gap-3 mb-2">
                  <span className="text-sm font-bold font-mono text-foreground">v{release.version}</span>
                  <span className="text-[10px] text-muted-foreground bg-muted px-2 py-0.5 rounded-full">
                    {release.date}
                  </span>
                </div>
                <ul className="space-y-1">
                  {release.changes.map((change, i) => (
                    <li key={i} className="text-xs text-muted-foreground flex items-start gap-2">
                      <span className="text-primary mt-1.5 shrink-0">•</span>
                      {change}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Support */}
      <div className="bg-card rounded-2xl border border-border p-6 mb-6">
        <div className="flex items-center gap-3 mb-4">
          <Mail className="w-5 h-5 text-primary" />
          <h2 className="font-semibold text-foreground">Soporte y contacto</h2>
        </div>
        <p className="text-sm text-muted-foreground mb-4 leading-relaxed">
          Si encuentras algún problema o tienes sugerencias de mejora, contáctanos a través de los
          siguientes canales:
        </p>
        <div className="space-y-2">
          <a
            href="mailto:soporte@qawiki.com"
            className="flex items-center gap-3 p-3 rounded-xl bg-muted/30 border border-border/50 hover:bg-muted/50 transition-colors text-sm"
          >
            <Mail className="w-4 h-4 text-primary" />
            <span className="text-foreground">soporte@qawiki.com</span>
            <ExternalLink className="w-3 h-3 text-muted-foreground ml-auto" />
          </a>
          <a
            href="#"
            className="flex items-center gap-3 p-3 rounded-xl bg-muted/30 border border-border/50 hover:bg-muted/50 transition-colors text-sm"
          >
            <Globe className="w-4 h-4 text-primary" />
            <span className="text-foreground">Portal de soporte interno</span>
            <ExternalLink className="w-3 h-3 text-muted-foreground ml-auto" />
          </a>
        </div>
      </div>

      {/* License */}
      <div className="bg-card rounded-2xl border border-border p-6">
        <div className="flex items-center gap-3 mb-3">
          <Shield className="w-5 h-5 text-primary" />
          <h2 className="font-semibold text-foreground">Licencia</h2>
        </div>
        <p className="text-sm text-muted-foreground leading-relaxed">
          &copy; {new Date().getFullYear()} QA Wiki Manager. Todos los derechos reservados.
          Este software es propiedad de la organización y su uso está restringido al personal
          autorizado del equipo de aseguramiento de calidad.
        </p>
        <p className="text-xs text-muted-foreground/60 mt-3">
          Última actualización: Mayo 2026
        </p>
      </div>
    </div>
  );
}
