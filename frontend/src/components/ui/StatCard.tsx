interface StatCardProps {
  icon: React.ReactNode;
  title: string;
  value: string | number;
  color?: "blue" | "green" | "yellow" | "purple" | "orange" | "indigo";
  subtitle?: string;
}

const colorClasses: Record<Required<StatCardProps>["color"], string> = {
  blue: "bg-primary/10 text-primary",
  green: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400",
  yellow: "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400",
  purple: "bg-violet-100 text-violet-700 dark:bg-violet-900/30 dark:text-violet-400",
  orange: "bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400",
  indigo: "bg-indigo-100 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-400",
};

const borderAccents: Record<Required<StatCardProps>["color"], string> = {
  blue: "border-l-primary/30",
  green: "border-l-emerald-500/30",
  yellow: "border-l-amber-500/30",
  purple: "border-l-violet-500/30",
  orange: "border-l-orange-500/30",
  indigo: "border-l-indigo-500/30",
};

export function StatCard({ icon, title, value, color = "blue", subtitle }: StatCardProps) {
  return (
    <div className={`bg-card rounded-xl border border-border border-l-[3px] ${borderAccents[color]} p-5 transition-all hover:border-l-primary/60`}>
      <div className="flex items-start justify-between">
        <div className="space-y-1">
          <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">{title}</p>
          <p className="text-3xl font-bold font-mono tracking-tight text-foreground">{value}</p>
          {subtitle && <p className="text-xs text-muted-foreground">{subtitle}</p>}
        </div>
        <div className={`p-2.5 rounded-xl ${colorClasses[color]}`}>{icon}</div>
      </div>
    </div>
  );
}
