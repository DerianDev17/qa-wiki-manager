import { useNavigate } from "react-router-dom";
import { FileText, Clock } from "lucide-react";
import type { SpaceDashboard } from "@/types";

function QuickActions({
  spaceDashboard,
  onCreatePage,
}: {
  spaceDashboard: SpaceDashboard | undefined;
  onCreatePage: () => void;
}) {
  const navigate = useNavigate();

  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
      <button
        onClick={onCreatePage}
        className="flex flex-col gap-2 p-4 bg-card border border-border rounded-xl hover:border-primary/30 hover:shadow-sm transition-all text-left group"
      >
        <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
          <FileText className="w-5 h-5 text-primary" />
        </div>
        <div className="space-y-0.5">
          <div className="text-sm font-medium text-foreground">Nueva página</div>
          <div className="text-xs text-muted-foreground leading-relaxed">Documentación del espacio</div>
        </div>
      </button>
      <button
        onClick={() => navigate("/certifications/new")}
        className="flex flex-col gap-2 p-4 bg-card border border-border rounded-xl hover:border-emerald-500/30 hover:shadow-sm transition-all text-left group"
      >
        <div className="w-10 h-10 rounded-xl bg-emerald-100 dark:bg-emerald-900/30 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
          <FileText className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
        </div>
        <div className="space-y-0.5">
          <div className="text-sm font-medium text-foreground">Nueva certificación</div>
          <div className="text-xs text-muted-foreground leading-relaxed">Plan de pruebas y casos</div>
        </div>
      </button>
      <button
        onClick={() => navigate("/certifications")}
        className="flex flex-col gap-2 p-4 bg-card border border-border rounded-xl hover:border-violet-500/30 hover:shadow-sm transition-all text-left group"
      >
        <div className="w-10 h-10 rounded-xl bg-violet-100 dark:bg-violet-900/30 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
          <Clock className="w-5 h-5 text-violet-600 dark:text-violet-400" />
        </div>
        <div className="space-y-0.5">
          <div className="text-sm font-medium text-foreground">Ver certificaciones</div>
          <div className="text-xs text-muted-foreground leading-relaxed">Gestión de pruebas GTI</div>
        </div>
      </button>
      <button
        onClick={() => {
          const btn = document.querySelector("[data-start-timer]") as HTMLButtonElement;
          if (btn) btn.click();
        }}
        className="flex flex-col gap-2 p-4 bg-card border border-border rounded-xl hover:border-emerald-500/30 hover:shadow-sm transition-all text-left group"
      >
        <div className="w-10 h-10 rounded-xl bg-emerald-100 dark:bg-emerald-900/30 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
          <Clock className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
        </div>
        <div className="space-y-0.5">
          <div className="text-sm font-medium text-foreground">Iniciar timer</div>
          <div className="text-xs text-muted-foreground leading-relaxed">Control de tiempo</div>
        </div>
      </button>
    </div>
  );
}

export { QuickActions };
