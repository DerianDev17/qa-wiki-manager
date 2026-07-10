import { useState, useMemo, useEffect } from "react";
import { useLocation, Link } from "react-router-dom";
import {
  Search,
  BookOpen,
  Folder,
  FileText,
  Shield,
  TestTube,
  Bug,
  Clock,
  FileSpreadsheet,
  Settings,
  HelpCircle,
  ChevronRight,
  Keyboard,
  ExternalLink,
  ThumbsUp,
  ThumbsDown,
  Sparkles,
  BookMarked,
  ArrowUp,
} from "lucide-react";

interface HelpSection {
  id: string;
  icon: React.ReactNode;
  title: string;
  description: string;
  color: string;
  badges?: string[];
  relatedIds?: string[];
  content: {
    title: string;
    text: string;
    steps?: string[];
    linkTo?: { href: string; label: string };
    shortcut?: string;
  }[];
}

const HELP_SECTIONS: HelpSection[] = [
  {
    id: "quickstart",
    icon: <Sparkles className="w-5 h-5" />,
    title: "Inicio rápido",
    description: "Primeros pasos en 5 minutos",
    color: "text-amber-600 bg-amber-100 dark:bg-amber-900/30 dark:text-amber-400",
    badges: ["Nuevo"],
    relatedIds: ["intro", "spaces"],
    content: [
      {
        title: "Bienvenido",
        text: "Esta guía te llevará paso a paso por las funciones esenciales para empezar a trabajar.",
        steps: [
          "Inicia sesión con tus credenciales",
          "Explora el panel lateral para navegar entre módulos",
          "Visita el Dashboard para ver métricas generales",
          "Crea o únete a un Espacio de documentación",
          "Revisa las certificaciones activas asignadas",
        ],
        linkTo: { href: "/dashboard", label: "Ir al Dashboard" },
      },
      {
        title: "Tu primer día como tester",
        text: "Flujo típico: revisa certificaciones, ejecuta casos, reporta defectos y registra tiempo.",
        steps: [
          "Ve a Certificaciones y filtra por tu nombre",
          "Selecciona una en ejecución de pruebas",
          "Importa o crea casos de prueba",
          "Ejecuta cada caso y registra resultados",
          "Reporta defectos si encuentras fallos",
          "Usa el Time Tracker para registrar horas",
        ],
        linkTo: { href: "/certifications", label: "Ver certificaciones" },
        shortcut: "Ctrl+3",
      },
      {
        title: "Atajos esenciales",
        text: "Te ahorrarán tiempo en tu uso diario:",
        steps: [
          "Ctrl+K: Búsqueda global",
          "Ctrl+T: Iniciar/detener timer",
          "Ctrl+Shift+N: Nueva certificación",
          "Alt+←: Navegar atrás",
        ],
        linkTo: { href: "/help/shortcuts", label: "Ver todos los atajos" },
      },
    ],
  },
  {
    id: "intro",
    icon: <BookOpen className="w-5 h-5" />,
    title: "Introducción",
    description: "Visión general del sistema y el proceso GTI-CPP-PRO",
    color: "text-sky-600 bg-sky-100 dark:bg-sky-900/30 dark:text-sky-400",
    badges: ["General"],
    relatedIds: ["quickstart", "certifications"],
    content: [
      {
        title: "¿Qué es QA Wiki Manager?",
        text: "Plataforma integral para gestionar el proceso de certificación GTI-CPP-PRO. Administra espacios de documentación, certificaciones, casos de prueba, defectos y tiempo de trabajo en un solo lugar con trazabilidad completa.",
        linkTo: { href: "/home", label: "Ir al inicio" },
      },
      {
        title: "Flujo de trabajo general",
        text: "El proceso sigue esta secuencia:",
        steps: [
          "Creación de certificación con datos del requerimiento",
          "Asignación de tester(s) QA y administrador",
          "Importación o creación de casos de prueba (FOR-2)",
          "Ejecución de pruebas y registro de resultados",
          "Reporte y seguimiento de defectos",
          "Generación de informes (FOR-3, FOR-4, FOR-5)",
          "Certificación o no-certificación",
        ],
      },
      {
        title: "Estructura del sistema",
        text: "Módulos interconectados: Espacios (wiki), Certificaciones GTI, Casos de Prueba, Defectos, Time Tracker y Formatos Oficiales. Cada uno proporciona trazabilidad completa del proceso de calidad.",
      },
    ],
  },
  {
    id: "spaces",
    icon: <Folder className="w-5 h-5" />,
    title: "Espacios y Páginas",
    description: "Gestión de documentación y wikis por proyecto",
    color: "text-primary bg-primary/10",
    badges: ["Wiki"],
    relatedIds: ["intro", "certifications"],
    content: [
      {
        title: "Crear un espacio",
        text: "Los espacios son contenedores de documentación organizados por proyecto o área.",
        steps: [
          "Ve a 'Espacios' > 'Crear nuevo espacio'",
          "Asigna nombre y clave única (ej: PROD-001)",
          "Selecciona icono y color representativos",
          "Configura visibilidad: público o privado",
          "Agrega miembros con sus roles",
        ],
        linkTo: { href: "/spaces/new", label: "Crear nuevo espacio" },
      },
      {
        title: "Administrar páginas",
        text: "Dentro de cada espacio crea páginas con el editor TipTap. Soporta texto enriquecido, listas, tablas, imágenes y enlaces. Se organizan en árbol jerárquico.",
        steps: [
          "Desde la vista del espacio, haz clic en 'Nueva página'",
          "Escribe el título y confirma",
          "Usa el editor para dar formato",
          "Crea sub-páginas anidadas para mejor organización",
        ],
        linkTo: { href: "/spaces/manage", label: "Administrar espacios" },
      },
      {
        title: "Miembros del espacio",
        text: "Roles: Administrador QA (gestión total), Tester QA (ejecución), Responsable Funcional (validación) y Solicitante. Se gestionan desde la vista del espacio.",
      },
    ],
  },
  {
    id: "certifications",
    icon: <Shield className="w-5 h-5" />,
    title: "Certificaciones GTI",
    description: "Gestión completa del ciclo de certificación",
    color: "text-blue-600 bg-blue-100 dark:bg-blue-900/30 dark:text-blue-400",
    badges: ["GTI-CPP-PRO"],
    relatedIds: ["test-cases", "defects", "time", "formats"],
    content: [
      {
        title: "Crear una certificación",
        text: "Núcleo del proceso GTI-CPP-PRO. Cada certificación valida un requerimiento o funcionalidad.",
        steps: [
          "Navega a 'Certificaciones' > 'Nueva certificación'",
          "Ingresa código de requerimiento (ej: REQ-2024-001)",
          "Selecciona tipo: funcional, seguridad, humn, usabilidad, rendimiento",
          "Define fechas planificadas de inicio y fin",
          "Asigna solicitante, responsable funcional y admin QA",
          "Selecciona el espacio al que pertenece",
        ],
        linkTo: { href: "/certifications/new", label: "Nueva certificación" },
        shortcut: "Ctrl+Shift+N",
      },
      {
        title: "Estados del ciclo de vida",
        text: "Cada certificación atraviesa estados que reflejan su avance:",
        steps: [
          "Nueva solicitud → Tester asignado → Plan aprobado",
          "Guion aprobado → Autorizado → Validación ambiente",
          "Ejecución de pruebas → Con defectos / Re-testing",
          "Pendiente de cierre → Informe → Certificada ✅ o No ❌",
        ],
      },
      {
        title: "Suspensiones",
        text: "Si hay bloqueos, la certificación se suspende con un motivo. Al reanudar, restaura el estado previo. Todo queda registrado en el historial.",
        steps: [
          "Usa 'Suspender' desde el detalle de certificación",
          "Indica el motivo de la suspensión",
          "Para reanudar, usa 'Reanudar'",
        ],
      },
    ],
  },
  {
    id: "test-cases",
    icon: <TestTube className="w-5 h-5" />,
    title: "Casos de Prueba",
    description: "Creación, importación y ejecución de casos",
    color: "text-emerald-600 bg-emerald-100 dark:bg-emerald-900/30 dark:text-emerald-400",
    badges: ["GTI-CPP-PRO"],
    relatedIds: ["certifications", "defects"],
    content: [
      {
        title: "Importar desde Excel",
        text: "Carga casos desde archivos FOR-2 (.xlsx). El sistema detecta columnas y permite mapear campos.",
        steps: [
          "Desde la certificación, ve a 'Casos' > 'Importar'",
          "Selecciona tu archivo .xlsx",
          "Revisa el mapeo automático de columnas",
          "Confirma la importación",
        ],
        linkTo: { href: "/certifications", label: "Ir a certificaciones" },
        shortcut: "Ctrl+Shift+I",
      },
      {
        title: "Resultados de ejecución",
        text: "Cada caso puede tener estos resultados:",
        steps: [
          "Pendiente: no ejecutado",
          "Completo: pasó exitosamente ✅",
          "No Aplica: no corresponde al contexto",
          "Cerrado con Observación: pasó con notas ⚠️",
          "Fallido: no pasó ❌ — vincular a defecto",
        ],
      },
      {
        title: "Evidencia",
        text: "Arrastra y suelta imágenes en el visor de evidencias. Se asocian al caso para trazabilidad.",
      },
    ],
  },
  {
    id: "defects",
    icon: <Bug className="w-5 h-5" />,
    title: "Defectos",
    description: "Registro y seguimiento de defectos",
    color: "text-rose-600 bg-rose-100 dark:bg-rose-900/30 dark:text-rose-400",
    badges: ["GTI-CPP-PRO"],
    relatedIds: ["test-cases", "certifications"],
    content: [
      {
        title: "Reportar un defecto",
        text: "Se crean desde una certificación o desde el módulo global de defectos.",
        steps: [
          "Ve a la pestaña 'Defectos' de la certificación",
          "Haz clic en 'Reportar defecto'",
          "Describe el defecto con detalle",
          "Clasifica: Alto (crítico), Medio, Bajo",
          "Adjunta evidencia si está disponible",
        ],
        linkTo: { href: "/defects", label: "Ver matriz de defectos" },
        shortcut: "Ctrl+Shift+D",
      },
      {
        title: "Matriz de defectos",
        text: "Vista general con filtros por estado, clasificación y certificación. Muestra métricas de defectos abiertos, en análisis, resueltos y cerrados.",
        linkTo: { href: "/defects", label: "Matriz de defectos" },
      },
      {
        title: "Ciclo de vida",
        text: "Abierto → En análisis → En reparación → Resuelto → Cerrado. Pueden reabrirse si la solución no es satisfactoria.",
      },
    ],
  },
  {
    id: "time",
    icon: <Clock className="w-5 h-5" />,
    title: "Time Tracker",
    description: "Control de tiempo trabajado en certificaciones",
    color: "text-cyan-600 bg-cyan-100 dark:bg-cyan-900/30 dark:text-cyan-400",
    badges: ["Módulo"],
    relatedIds: ["certifications"],
    content: [
      {
        title: "Iniciar timer",
        text: "Disponible desde la barra superior o el widget flotante en la esquina inferior derecha.",
        steps: [
          "Haz clic en el icono de reloj en la barra superior",
          "Selecciona una certificación activa",
          "Presiona 'Iniciar' — corre en segundo plano",
          "Presiona 'Detener' al terminar",
        ],
        shortcut: "Ctrl+T",
      },
      {
        title: "Registrar tiempo manual",
        text: "Si olvidaste el timer, registra manualmente: fecha, certificación, horas y descripción. El sistema valida solapamientos.",
        linkTo: { href: "/time-tracker", label: "Ir a Time Tracker" },
        shortcut: "Ctrl+Shift+T",
      },
      {
        title: "Reportes",
        text: "Horas registradas con gráficos filtrables por certificación, tester y período. Incluye exportación de datos.",
        linkTo: { href: "/time-reports", label: "Ver reportes" },
      },
    ],
  },
  {
    id: "formats",
    icon: <FileSpreadsheet className="w-5 h-5" />,
    title: "Formatos Oficiales",
    description: "FOR-1 a FOR-5 del proceso GTI-CPP-PRO",
    color: "text-indigo-600 bg-indigo-100 dark:bg-indigo-900/30 dark:text-indigo-400",
    badges: ["PDF"],
    relatedIds: ["certifications"],
    content: [
      {
        title: "Formatos disponibles",
        text: "El sistema genera los cinco formatos oficiales en PDF:",
        steps: [
          "FOR-1: Plan de pruebas — alcance y cronograma",
          "FOR-2: Guion de pruebas — casos detallados",
          "FOR-3: Informe de ejecución — resultados",
          "FOR-4: Informe de certificación — dictamen final",
          "FOR-5: Matriz de defectos — registro de defectos",
        ],
        linkTo: { href: "/formats", label: "Ver formatos" },
      },
      {
        title: "Generar PDF",
        text: "Selecciona el formato desde la certificación o el módulo de Formatos. Requiere LibreOffice en el servidor para conversión DOCX a PDF.",
      },
    ],
  },
  {
    id: "admin",
    icon: <Settings className="w-5 h-5" />,
    title: "Administración",
    description: "Gestión de usuarios y configuración",
    color: "text-slate-600 bg-slate-100 dark:bg-slate-900/30 dark:text-slate-400",
    badges: ["Admin"],
    relatedIds: ["intro"],
    content: [
      {
        title: "Usuarios y roles",
        text: "Los administradores crean, editan y desactivan usuarios. Roles:",
        steps: [
          "Administrador: acceso total y gestión de usuarios",
          "Tester QA: ejecución de pruebas y reporte de defectos",
          "Responsable Funcional: validación de requerimientos",
          "Solicitante: solicita certificaciones",
        ],
        linkTo: { href: "/admin/users", label: "Gestionar usuarios" },
      },
      {
        title: "Dashboard QA",
        text: "KPIs globales: certificaciones activas, avance por tester, defectos pendientes, casos completados.",
        linkTo: { href: "/admin/qa-dashboard", label: "Ir al Dashboard QA" },
      },
    ],
  },
  {
    id: "glossary",
    icon: <BookMarked className="w-5 h-5" />,
    title: "Glosario",
    description: "Términos, roles y estados del sistema",
    color: "text-purple-600 bg-purple-100 dark:bg-purple-900/30 dark:text-purple-400",
    badges: ["Referencia"],
    relatedIds: ["intro", "certifications"],
    content: [
      {
        title: "Roles del sistema",
        text: "Administrador QA: gestiona espacios, usuarios y certificaciones. Tester QA: ejecuta casos y reporta defectos. Responsable Funcional: valida requerimientos. Solicitante: inicia solicitudes.",
      },
      {
        title: "Estados de certificación",
        text: "Desde 'nueva_solicitud' hasta 'certificada' o 'no_certificada'. Cada estado refleja un paso en el proceso GTI-CPP-PRO.",
      },
      {
        title: "Clasificación de defectos",
        text: "Alto: impacto crítico, bloquea la certificación. Medio: impacto moderado, debe corregirse. Bajo: impacto menor, puede postergarse.",
      },
      {
        title: "Términos comunes",
        text: "FOR-1 a FOR-5: formatos oficiales. GTI-CPP-PRO: proceso de certificación. BUG-XXXXX: ID único de defecto. REQ-XXXXX: código de requerimiento. HUMN: Humanización (tipo de certificación).",
      },
    ],
  },
  {
    id: "faq",
    icon: <HelpCircle className="w-5 h-5" />,
    title: "Preguntas Frecuentes",
    description: "Respuestas a dudas comunes",
    color: "text-orange-600 bg-orange-100 dark:bg-orange-900/30 dark:text-orange-400",
    badges: ["FAQ"],
    relatedIds: ["quickstart", "admin"],
    content: [
      {
        title: "¿Cómo recuperar mi contraseña?",
        text: "Contacta al administrador del sistema. No hay recuperación automática disponible.",
        linkTo: { href: "/admin/users", label: "Contactar administrador" },
      },
      {
        title: "¿Puedo editar una certificación después de crearla?",
        text: "Sí, desde el detalle de la certificación puedes editar campos mientras no esté certificada o cerrada.",
      },
      {
        title: "¿Qué formato de Excel se acepta?",
        text: "Archivos .xlsx con formato FOR-2 oficial. La detección de columnas es automática pero puedes ajustar el mapeo.",
      },
      {
        title: "¿Cómo se calcula el avance?",
        text: "(Casos Completos + No Aplica) / Total de Casos × 100. No incluye pendientes ni fallidos.",
      },
      {
        title: "¿Puedo tener múltiples testers?",
        text: "Sí, una certificación puede tener múltiples testers QA. Todos pueden ejecutar casos y reportar defectos.",
      },
      {
        title: "¿Hay notificaciones de defectos?",
        text: "Sí, al reportar o cambiar estado de un defecto se generan notificaciones para los involucrados.",
        linkTo: { href: "/notifications", label: "Ver notificaciones" },
      },
      {
        title: "¿Cómo exportar un informe?",
        text: "Desde el detalle de certificación, ve a 'Documentación' y selecciona el formato deseado. El sistema genera un PDF automáticamente.",
      },
    ],
  },
];

function scrollToHash(hash: string) {
  if (!hash) return;
  const id = hash.replace("#", "");
  const el = document.getElementById(id);
  if (el) {
    setTimeout(() => el.scrollIntoView({ behavior: "smooth", block: "start" }), 100);
  }
}

export function HelpCenterPage() {
  const location = useLocation();
  const [search, setSearch] = useState("");
  const [activeSection, setActiveSection] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<Record<string, "up" | "down" | null>>({});
  const [showBackToTop, setShowBackToTop] = useState(false);

  useEffect(() => {
    scrollToHash(location.hash);
  }, [location.hash]);

  useEffect(() => {
    const handleScroll = () => setShowBackToTop(window.scrollY > 400);
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const filtered = useMemo(() => {
    if (!search.trim()) return HELP_SECTIONS;
    const q = search.toLowerCase();
    return HELP_SECTIONS.filter(
      (s) =>
        s.title.toLowerCase().includes(q) ||
        s.description.toLowerCase().includes(q) ||
        s.badges?.some((b) => b.toLowerCase().includes(q)) ||
        s.content.some((c) => c.title.toLowerCase().includes(q) || c.text.toLowerCase().includes(q))
    );
  }, [search]);

  return (
    <div className="p-6 max-w-6xl mx-auto animate-fade-in">
      <nav className="flex items-center gap-2 text-xs text-muted-foreground mb-6">
        <Link to="/" className="hover:text-primary transition-colors">Inicio</Link>
        <ChevronRight className="w-3 h-3" />
        <span className="text-foreground">Centro de ayuda</span>
      </nav>

      <div className="mb-8">
        <div className="flex items-center gap-3 mb-2">
          <div className="w-1 h-6 bg-primary rounded-full" />
          <h1 className="text-2xl font-bold tracking-tight text-foreground">Centro de ayuda</h1>
        </div>
        <p className="text-muted-foreground ml-4">
          Documentación, guías y referencia del sistema QA Wiki Manager
        </p>
      </div>

      <div className="relative mb-8 max-w-lg">
        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Buscar en la documentación..."
          className="w-full pl-10 pr-16 py-2.5 bg-card border border-border rounded-xl text-sm text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all"
        />
        {search && (
          <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[10px] text-muted-foreground font-mono">
            {filtered.length}
          </span>
        )}
      </div>

      {filtered.length === 0 ? (
        <div className="bg-card rounded-2xl border border-border p-12 text-center">
          <Search className="w-10 h-10 mx-auto text-muted-foreground/30 mb-3" />
          <p className="text-foreground font-medium mb-1">Sin resultados</p>
          <p className="text-sm text-muted-foreground">
            No encontramos documentación para &ldquo;{search}&rdquo;
          </p>
        </div>
      ) : (
        <>
          {!search && (
            <div
              id="quickstart"
              className="bg-gradient-to-br from-amber-500/5 to-amber-600/5 dark:from-amber-500/10 dark:to-amber-600/5 rounded-2xl border border-amber-500/20 p-6 mb-6"
            >
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-xl bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center shrink-0">
                  <Sparkles className="w-6 h-6 text-amber-600 dark:text-amber-400" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <h2 className="text-lg font-bold text-foreground">Inicio rápido</h2>
                    <span className="px-2 py-0.5 text-[10px] font-medium rounded-full bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400">
                      Nuevo
                    </span>
                  </div>
                  <p className="text-sm text-muted-foreground mb-4">Primeros pasos en QA Wiki Manager en 5 minutos</p>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {HELP_SECTIONS[0].content.map((item, i) => (
                      <div key={i} className="bg-background/50 rounded-xl p-4 border border-amber-500/10">
                        <h4 className="text-sm font-semibold text-foreground mb-2 flex items-center gap-2">
                          <span className="w-5 h-5 rounded-full bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400 flex items-center justify-center text-[10px] font-bold shrink-0">
                            {i + 1}
                          </span>
                          {item.title}
                        </h4>
                        <p className="text-xs text-muted-foreground leading-relaxed mb-2">{item.text}</p>
                        {item.steps && (
                          <ul className="space-y-1 mb-2">
                            {item.steps.slice(0, 3).map((s, j) => (
                              <li key={j} className="text-[11px] text-muted-foreground flex items-start gap-1.5">
                                <span className="text-amber-500 mt-0.5">•</span>
                                {s}
                              </li>
                            ))}
                          </ul>
                        )}
                        {item.linkTo && (
                          <Link
                            to={item.linkTo.href}
                            className="inline-flex items-center gap-1 text-[11px] text-amber-600 dark:text-amber-400 hover:underline font-medium"
                          >
                            {item.linkTo.label}
                            <ExternalLink className="w-3 h-3" />
                          </Link>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filtered
              .filter((s) => s.id !== "quickstart")
              .map((section) => (
                <div
                  key={section.id}
                  id={section.id}
                  className="bg-card rounded-2xl border border-border overflow-hidden transition-all hover:border-primary/20 hover:shadow-sm"
                >
                  <button
                    onClick={() => setActiveSection(activeSection === section.id ? null : section.id)}
                    className="w-full text-left p-5 flex items-start gap-4"
                  >
                    <div className={`w-10 h-10 rounded-xl ${section.color} flex items-center justify-center shrink-0 mt-0.5`}>
                      <span>{section.icon}</span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap mb-1">
                        <h3 className="font-semibold text-foreground">{section.title}</h3>
                        {section.badges?.map((b) => (
                          <span
                            key={b}
                            className="px-1.5 py-0.5 text-[9px] font-medium rounded-full bg-muted text-muted-foreground"
                          >
                            {b}
                          </span>
                        ))}
                      </div>
                      <p className="text-sm text-muted-foreground leading-relaxed">{section.description}</p>
                    </div>
                    <ChevronRight
                      className={`w-4 h-4 text-muted-foreground shrink-0 mt-2 transition-transform duration-200 ${
                        activeSection === section.id ? "rotate-90" : ""
                      }`}
                    />
                  </button>

                  {activeSection === section.id && (
                    <div className="px-5 pb-5 space-y-5 border-t border-border pt-4">
                      {section.content.map((item, i) => (
                        <div key={i}>
                          <h4 className="text-sm font-semibold text-foreground mb-2 flex items-center gap-2">
                            {item.title}
                            {item.shortcut && (
                              <kbd className="px-1.5 py-0.5 text-[9px] font-mono bg-muted border border-border rounded text-muted-foreground">
                                {item.shortcut}
                              </kbd>
                            )}
                          </h4>
                          <p className="text-xs text-muted-foreground leading-relaxed mb-2">{item.text}</p>
                          {item.steps && (
                            <ol className="space-y-1.5 mb-3">
                              {item.steps.map((s, j) => (
                                <li key={j} className="text-xs text-muted-foreground flex items-start gap-2">
                                  <span className="w-4 h-4 rounded-full bg-primary/10 text-primary flex items-center justify-center text-[9px] font-bold shrink-0 mt-0.5">
                                    {j + 1}
                                  </span>
                                  {s}
                                </li>
                              ))}
                            </ol>
                          )}
                          {item.linkTo && (
                            <Link
                              to={item.linkTo.href}
                              className="inline-flex items-center gap-1.5 text-xs text-primary hover:underline font-medium"
                            >
                              {item.linkTo.label}
                              <ExternalLink className="w-3 h-3" />
                            </Link>
                          )}

                          <div className="flex items-center gap-3 mt-3 pt-3 border-t border-border/50">
                            <span className="text-[10px] text-muted-foreground">¿Te fue útil?</span>
                            <button
                              onClick={() =>
                                setFeedback((prev) => ({
                                  ...prev,
                                  [`${section.id}-${i}`]: prev[`${section.id}-${i}`] === "up" ? null : "up",
                                }))
                              }
                              className={`p-1 rounded transition-colors ${
                                feedback[`${section.id}-${i}`] === "up"
                                  ? "text-emerald-500 bg-emerald-100 dark:bg-emerald-900/30"
                                  : "text-muted-foreground hover:text-emerald-500 hover:bg-muted"
                              }`}
                            >
                              <ThumbsUp className="w-3 h-3" />
                            </button>
                            <button
                              onClick={() =>
                                setFeedback((prev) => ({
                                  ...prev,
                                  [`${section.id}-${i}`]: prev[`${section.id}-${i}`] === "down" ? null : "down",
                                }))
                              }
                              className={`p-1 rounded transition-colors ${
                                feedback[`${section.id}-${i}`] === "down"
                                  ? "text-rose-500 bg-rose-100 dark:bg-rose-900/30"
                                  : "text-muted-foreground hover:text-rose-500 hover:bg-muted"
                              }`}
                            >
                              <ThumbsDown className="w-3 h-3" />
                            </button>
                          </div>
                        </div>
                      ))}

                      {section.relatedIds && section.relatedIds.length > 0 && (
                        <div className="pt-3 border-t border-border/50">
                          <p className="text-[10px] text-muted-foreground uppercase tracking-wider font-semibold mb-2">
                            Artículos relacionados
                          </p>
                          <div className="flex flex-wrap gap-2">
                            {section.relatedIds.map((relId) => {
                              const rel = HELP_SECTIONS.find((s) => s.id === relId);
                              if (!rel) return null;
                              return (
                                <button
                                  key={relId}
                                  onClick={() => setActiveSection(relId)}
                                  className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] rounded-lg bg-muted hover:bg-primary/10 hover:text-primary transition-colors text-muted-foreground"
                                >
                                  {rel.icon}
                                  {rel.title}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              ))}
          </div>
        </>
      )}

      <div className="mt-10 flex flex-wrap items-center gap-4 justify-center">
        <Link
          to="/help/shortcuts"
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-card border border-border rounded-xl text-sm text-foreground hover:border-primary/30 hover:bg-muted/50 transition-all"
        >
          <Keyboard className="w-4 h-4 text-primary" />
          Atajos de teclado
        </Link>
        <Link
          to="/help/about"
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-card border border-border rounded-xl text-sm text-foreground hover:border-primary/30 hover:bg-muted/50 transition-all"
        >
          <BookOpen className="w-4 h-4 text-primary" />
          Acerca de QA Wiki
        </Link>
      </div>

      {showBackToTop && (
        <button
          onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
          className="fixed bottom-6 right-6 z-40 w-10 h-10 rounded-xl bg-primary text-primary-foreground shadow-lg shadow-primary/20 flex items-center justify-center hover:brightness-110 transition-all animate-fade-in"
        >
          <ArrowUp className="w-4 h-4" />
        </button>
      )}
    </div>
  );
}
