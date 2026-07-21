import { useQuery } from "@tanstack/react-query";
import { api } from "@/services/api";
import { useAppStore } from "@/store/appStore";
import { useGtiStore } from "@/store/gtiStore";
import { StatCard } from "@/components/ui/StatCard";
import { useVisitedItems } from "@/hooks/useVisitedItems";
import { useEffect, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Folder, FileText, Clock, BarChart3, Bug, Star, Sparkles,
  LayoutDashboard, ChevronRight, CheckCircle2, MessageSquare,
  Search, ArrowRight,
} from "lucide-react";

const APP_CARDS = [
  {
    icon: Folder,
    label: "Espacios",
    description: "Administra tus espacios y páginas de documentación",
    href: "/spaces/manage",
    color: "bg-primary/10 text-primary",
  },
  {
    icon: FileText,
    label: "Certificaciones",
    description: "Planes de prueba, casos y revisión de resultados",
    href: "/certifications",
    color: "bg-violet-100 text-violet-700 dark:bg-violet-900/30 dark:text-violet-400",
  },
  {
    icon: Clock,
    label: "Time Tracker",
    description: "Control de tiempo trabajado en certificaciones",
    href: "/time-tracker",
    color: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400",
  },
  {
    icon: BarChart3,
    label: "Reportes",
    description: "Salud de certificaciones, calidad y esfuerzo",
    href: "/time-reports",
    color: "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400",
  },
  {
    icon: FileText,
    label: "Formatos oficiales",
    description: "FOR-1 a FOR-5 del proceso GTI-CPP-PRO",
    href: "/formats",
    color: "bg-indigo-100 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-400",
  },
  {
    icon: Bug,
    label: "Defectos",
    description: "Matriz de defectos BUG-XXXXX",
    href: "/defects",
    color: "bg-rose-100 text-rose-700 dark:bg-rose-900/30 dark:text-rose-400",
  },
];

function VisitedCard({
  item,
}: {
  item: {
    type: string;
    name: string;
    href: string;
    icon?: string;
    parentName?: string;
  };
}) {
  const typeLabel =
    item.type === "space"
      ? "Espacio"
      : item.type === "certification"
      ? "Certificación"
      : "Página";
  const typeColor =
    item.type === "space"
      ? "text-primary bg-primary/10"
      : item.type === "certification"
      ? "text-violet-600 bg-violet-100 dark:text-violet-400 dark:bg-violet-900/30"
      : "text-muted-foreground bg-muted";

  return (
    <Link
      to={item.href}
      className="flex items-center gap-3 p-3 bg-card rounded-lg border border-border hover:shadow-md hover:border-primary/30 dark:hover:border-primary/40 transition-all group"
    >
      <div className="w-9 h-9 rounded-lg bg-muted flex items-center justify-center text-lg shrink-0">
        {item.icon || "📄"}
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-foreground truncate">
          {item.name}
        </p>
        <p className="text-xs text-muted-foreground">
          {item.parentName ? `${item.parentName} · ` : ""}
          <span
            className={`inline-block px-1.5 py-0.5 rounded text-[10px] font-medium ${typeColor}`}
          >
            {typeLabel}
          </span>
        </p>
      </div>
      <ChevronRight className="w-4 h-4 text-muted-foreground shrink-0 opacity-0 group-hover:opacity-100 transition-opacity" />
    </Link>
  );
}

export function HomePage() {
  const { fetchSpaces } = useAppStore();
  const loadFromApi = useGtiStore((s) => s.loadFromApi);
  const fetchedRef = useRef(false);

  const { visitedItems } = useVisitedItems();

  const { data: stats, isLoading } = useQuery({
    queryKey: ["dashboard-stats"],
    queryFn: () => api.dashboard.getStats(),
  });

  useEffect(() => {
    if (!fetchedRef.current) {
      fetchedRef.current = true;
      fetchSpaces();
      loadFromApi();
    }
  }, [fetchSpaces, loadFromApi]);

  const recentItems = visitedItems.slice(0, 8);

  return (
    <div className="p-8 max-w-7xl mx-auto">
      <div className="mb-8 animate-fade-in-up">
        <div className="flex items-center gap-3 mb-1">
          <div className="w-1 h-6 bg-primary rounded-full" />
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Home
          </h1>
        </div>
        <p className="text-muted-foreground ml-4">
          Resumen general y acceso rápido a tus herramientas QA
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <div className="animate-fade-in-up stagger-1"><StatCard
          icon={<Folder className="w-6 h-6" />}
          title="Espacios"
          value={stats?.total_spaces || 0}
          color="blue"
        /></div>
        <div className="animate-fade-in-up stagger-2"><StatCard
          icon={<FileText className="w-6 h-6" />}
          title="Páginas"
          value={stats?.total_pages || 0}
          color="purple"
        /></div>
        <div className="animate-fade-in-up stagger-3"><StatCard
          icon={<CheckCircle2 className="w-6 h-6" />}
          title="Casos Aprobados"
          value={stats?.approved_cases || 0}
          color="green"
          subtitle={`${stats?.approval_rate || 0}% de aprobación`}
        /></div>
        <div className="animate-fade-in-up stagger-4"><StatCard
          icon={<Clock className="w-6 h-6" />}
          title="Casos Pendientes"
          value={stats?.pending_cases || 0}
          color="yellow"
          subtitle={`Total: ${stats?.total_test_cases || 0} casos`}
        /></div>
      </div>

      {/* Visitados con frecuencia */}
      <section className="mb-8 animate-fade-in-up stagger-3">
        <div className="flex items-center gap-2 mb-4">
          <div className="w-1 h-5 bg-amber-500 rounded-full" />
          <h2 className="text-lg font-semibold text-foreground">
            Visitados con frecuencia
          </h2>
        </div>
        {recentItems.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {recentItems.map((item) => (
              <VisitedCard key={`${item.type}-${item.id}`} item={item} />
            ))}
          </div>
        ) : (
          <div className="bg-card rounded-xl border border-border p-10 text-center">
            <Sparkles className="w-10 h-10 mx-auto text-muted-foreground/30 mb-3" />
            <p className="text-foreground font-medium mb-1">
              Aún no has visitado nada
            </p>
            <p className="text-sm text-muted-foreground mb-4 max-w-md mx-auto">
              Los espacios, certificaciones y páginas que visites aparecerán aquí
              para que puedas acceder rápidamente.
            </p>
            <Link
              to="/spaces/manage"
              className="inline-flex items-center gap-1 px-4 py-2 text-sm bg-primary text-primary-foreground rounded-lg hover:brightness-110 transition-all"
            >
              <Folder className="w-4 h-4" />
              Explorar espacios
            </Link>
          </div>
        )}
      </section>

      {/* Aplicaciones */}
      <section className="mb-8 animate-fade-in-up stagger-4">
        <div className="flex items-center gap-2 mb-4">
          <div className="w-1 h-5 bg-primary rounded-full" />
          <h2 className="text-lg font-semibold text-foreground">
            Aplicaciones
          </h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {APP_CARDS.map((app) => {
            const Icon = app.icon;
            return (
              <Link
                key={app.label}
                to={app.href}
                className="flex items-start gap-4 p-4 bg-card rounded-xl border border-border hover:shadow-md hover:border-primary/20 transition-all group"
              >
                <div className={`p-3 rounded-xl ${app.color} shrink-0`}>
                  <Icon className="w-5 h-5" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-foreground group-hover:text-primary transition-colors">
                    {app.label}
                  </p>
                  <p className="text-sm text-muted-foreground mt-0.5">
                    {app.description}
                  </p>
                </div>
                <ChevronRight className="w-4 h-4 text-muted-foreground shrink-0 mt-1 opacity-0 group-hover:opacity-100 transition-opacity" />
              </Link>
            );
          })}
        </div>
      </section>

      {/* Chat placeholder */}
      <section className="animate-fade-in-up stagger-5">
        <div className="flex items-center gap-2 mb-4">
          <div className="w-1 h-5 bg-accent rounded-full" />
          <h2 className="text-lg font-semibold text-foreground">
            Chat
          </h2>
        </div>
        <div className="bg-card rounded-xl border border-border p-8">
          <div className="max-w-lg mx-auto">
            <div className="flex flex-col gap-3 mb-6">
              <div className="flex justify-start">
                <div className="bg-muted rounded-2xl rounded-bl-sm px-4 py-2.5 max-w-[80%]">
                  <p className="text-sm text-foreground/80">
                    ¡Hola! ¿En qué puedo ayudarte hoy?
                  </p>
                </div>
              </div>
              <div className="flex justify-end">
                <div className="bg-primary/10 rounded-2xl rounded-br-sm px-4 py-2.5 max-w-[80%]">
                  <p className="text-sm text-foreground/80">
                    Necesito revisar el estado de las certificaciones
                  </p>
                </div>
              </div>
              <div className="flex justify-start">
                <div className="bg-muted rounded-2xl rounded-bl-sm px-4 py-2.5 max-w-[80%]">
                  <p className="text-sm text-muted-foreground italic">
                    Esta funcionalidad estará disponible próximamente...
                  </p>
                </div>
              </div>
            </div>
            <div className="text-center">
              <div className="inline-flex items-center gap-2 px-4 py-2 bg-muted rounded-full text-sm text-muted-foreground">
                <MessageSquare className="w-4 h-4" />
                Chat integrado — Próximamente
              </div>
              <p className="text-xs text-muted-foreground/60 mt-2">
                Colabora en tiempo real con tu equipo desde un solo lugar
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
