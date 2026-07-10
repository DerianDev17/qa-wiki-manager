import { useMemo } from "react";
import { useGtiStore } from "@/store/gtiStore";
import { User, CheckCircle, Bug, Clock } from "lucide-react";

export function SpaceTeamMetrics({ spaceId }: { spaceId: number }) {
  const certifications = useGtiStore((s) => s.certifications);
  const testCases = useGtiStore((s) => s.testCases);
  const defects = useGtiStore((s) => s.defects);

  const metrics = useMemo(() => {
    const spaceCerts = certifications.filter((c) => c.space_id === spaceId);
    const spaceCases = testCases.filter((tc) => spaceCerts.some((c) => c.id === tc.certificationId));
    const spaceDefects = defects.filter((d) => spaceCerts.some((c) => c.id === d.certificationId));

    const testerMap = new Map<string, { cases: number; completed: number; defects: number }>();

    for (const cert of spaceCerts) {
      const tester = cert.testerQA?.trim();
      if (!tester) continue;
      if (!testerMap.has(tester)) {
        testerMap.set(tester, { cases: 0, completed: 0, defects: 0 });
      }
    }

    for (const tc of spaceCases) {
      const cert = spaceCerts.find((c) => c.id === tc.certificationId);
      const tester = cert?.testerQA?.trim();
      if (!tester || !testerMap.has(tester)) continue;
      const entry = testerMap.get(tester)!;
      entry.cases++;
      if (["completo", "no_aplica", "cerrado_con_observacion"].includes(tc.estado)) {
        entry.completed++;
      }
    }

    for (const d of spaceDefects) {
      const cert = spaceCerts.find((c) => c.id === d.certificationId);
      const tester = cert?.testerQA?.trim();
      if (!tester || !testerMap.has(tester)) continue;
      testerMap.get(tester)!.defects++;
    }

    return Array.from(testerMap.entries())
      .map(([tester, stats]) => ({
        tester,
        ...stats,
        progress: stats.cases > 0 ? Math.round((stats.completed / stats.cases) * 100) : 0,
      }))
      .sort((a, b) => b.cases - a.cases);
  }, [certifications, testCases, defects, spaceId]);

  if (metrics.length === 0) return null;

  return (
    <div className="bg-card rounded-xl border border-border p-4">
      <h3 className="text-sm font-semibold text-foreground/80 mb-4 flex items-center gap-2">
        <User className="h-4 w-4" />
        Métricas del equipo
      </h3>
      <div className="space-y-3">
        {metrics.map((m) => (
          <div key={m.tester} className="rounded-lg border border-border p-3">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-semibold text-foreground">{m.tester}</span>
              <span className="text-xs text-muted-foreground">{m.cases} casos</span>
            </div>
            <div className="h-2 w-full bg-muted rounded-full overflow-hidden mb-2">
              <div
                className="h-full rounded-full bg-primary transition-all"
                style={{ width: `${m.progress}%` }}
              />
            </div>
            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="flex flex-col items-center">
                <CheckCircle className="h-3.5 w-3.5 text-emerald-500 mb-0.5" />
                <span className="text-lg font-bold font-mono text-foreground">{m.completed}</span>
                <span className="text-[10px] text-muted-foreground">Completados</span>
              </div>
              <div className="flex flex-col items-center">
                <Bug className="h-3.5 w-3.5 text-red-500 mb-0.5" />
                <span className="text-lg font-bold font-mono text-foreground">{m.defects}</span>
                <span className="text-[10px] text-muted-foreground">Defectos</span>
              </div>
              <div className="flex flex-col items-center">
                <Clock className="h-3.5 w-3.5 text-amber-500 mb-0.5" />
                <span className="text-lg font-bold font-mono text-foreground">{m.progress}%</span>
                <span className="text-[10px] text-muted-foreground">Avance</span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
