import { useQuery } from "@tanstack/react-query";
import { Clock, Shield, Bug, CheckCircle, FileText, User, AlertTriangle } from "lucide-react";
import { api } from "@/services/api";

const ACTION_ICONS: Record<string, React.ReactNode> = {
  created_cert: <Shield className="w-3.5 h-3.5 text-blue-500" />,
  updated_status: <AlertTriangle className="w-3.5 h-3.5 text-yellow-500" />,
  completed_case: <CheckCircle className="w-3.5 h-3.5 text-green-500" />,
  created_defect: <Bug className="w-3.5 h-3.5 text-red-500" />,
  created_page: <FileText className="w-3.5 h-3.5 text-purple-500" />,
};

function timeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "ahora";
  if (mins < 60) return `hace ${mins} min`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `hace ${hours}h`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `hace ${days}d`;
  return new Date(dateStr).toLocaleDateString("es-EC", { day: "2-digit", month: "short" });
}

export function SpaceActivityFeed({ spaceId }: { spaceId: number }) {
  const { data: activities = [], isLoading } = useQuery({
    queryKey: ["space-activities", spaceId],
    queryFn: () => api.spaces.getActivities(spaceId, 20),
    refetchInterval: 30000,
  });

  if (isLoading) return null;

  return (
    <div className="bg-card rounded-xl border border-border p-4">
      <div className="flex items-center gap-2 mb-3">
        <Clock className="w-4 h-4 text-muted-foreground" />
        <h3 className="text-sm font-semibold text-foreground/80">Actividad reciente</h3>
      </div>
      {activities.length === 0 ? (
        <p className="text-xs text-muted-foreground py-3 text-center">Sin actividad reciente</p>
      ) : (
        <div className="space-y-2.5">
          {activities.map((act) => (
            <div key={act.id} className="flex items-start gap-2.5 text-xs">
              <div className="mt-0.5 shrink-0">
                {ACTION_ICONS[act.action] || <User className="w-3.5 h-3.5 text-muted-foreground" />}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-foreground/70 leading-relaxed">
                  <span className="font-medium text-foreground">{act.user_name}</span>
                  {" "}{act.description || act.action.replace(/_/g, " ")}
                </p>
                <p className="text-[10px] text-muted-foreground/60 mt-0.5">{timeAgo(act.created_at)}</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
