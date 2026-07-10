import { useMemo } from "react";
import { useGtiStore } from "@/store/gtiStore";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
} from "recharts";

const PIE_COLORS = ["#22c55e", "#f59e0b", "#ef4444", "#3b82f6", "#8b5cf6", "#06b6d4"];

export function SpaceAnalytics({ spaceId }: { spaceId: number }) {
  const certifications = useGtiStore((s) => s.certifications);
  const testCases = useGtiStore((s) => s.testCases);
  const defects = useGtiStore((s) => s.defects);

  const spaceCerts = useMemo(
    () => certifications.filter((c) => c.space_id === spaceId),
    [certifications, spaceId]
  );
  const spaceCases = useMemo(
    () => testCases.filter((tc) => spaceCerts.some((c) => c.id === tc.certificationId)),
    [testCases, spaceCerts]
  );
  const spaceDefects = useMemo(
    () => defects.filter((d) => spaceCerts.some((c) => c.id === d.certificationId)),
    [defects, spaceCerts]
  );

  const defectsByState = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const d of spaceDefects) {
      counts[d.estado] = (counts[d.estado] || 0) + 1;
    }
    return Object.entries(counts).map(([name, value]) => ({ name: name.replace(/_/g, " "), value }));
  }, [spaceDefects]);

  const defectsBySeverity = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const d of spaceDefects) {
      counts[d.clasificacion] = (counts[d.clasificacion] || 0) + 1;
    }
    return Object.entries(counts).map(([name, value]) => ({ name: name || "sin clasificar", value }));
  }, [spaceDefects]);

  const certsByState = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const c of spaceCerts) {
      const label = c.estado.replace(/_/g, " ");
      counts[label] = (counts[label] || 0) + 1;
    }
    return Object.entries(counts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8)
      .map(([name, value]) => ({ name, value }));
  }, [spaceCerts]);

  if (spaceCerts.length === 0) return null;

  return (
    <div className="bg-card rounded-xl border border-border p-4">
      <h3 className="text-sm font-semibold text-foreground/80 mb-4">Analytics</h3>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {certsByState.length > 0 && (
          <div>
            <h4 className="text-xs font-medium text-muted-foreground mb-3 uppercase tracking-wider">
              Certificaciones por estado
            </h4>
            <ResponsiveContainer width="100%" height={180}>
              <BarChart data={certsByState} layout="vertical" margin={{ left: 80, right: 10 }}>
                <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                <XAxis type="number" tick={{ fontSize: 10 }} />
                <YAxis type="category" dataKey="name" tick={{ fontSize: 9 }} width={80} />
                <Tooltip />
                <Bar dataKey="value" fill="hsl(var(--primary))" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}

        {defectsBySeverity.length > 0 && (
          <div>
            <h4 className="text-xs font-medium text-muted-foreground mb-3 uppercase tracking-wider">
              Defectos por clasificación
            </h4>
            <ResponsiveContainer width="100%" height={180}>
              <PieChart>
                <Pie
                  data={defectsBySeverity}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  outerRadius={70}
                  innerRadius={35}
                  label={({ name, value }) => `${name} (${value})`}
                  labelLine={false}
                >
                  {defectsBySeverity.map((_, i) => (
                    <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        )}

        {defectsByState.length > 0 && (
          <div className="lg:col-span-2">
            <h4 className="text-xs font-medium text-muted-foreground mb-3 uppercase tracking-wider">
              Distribución de defectos
            </h4>
            <ResponsiveContainer width="100%" height={160}>
              <BarChart data={defectsByState}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 9 }} angle={-20} textAnchor="end" height={50} />
                <YAxis tick={{ fontSize: 10 }} allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="value" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]}>
                  {defectsByState.map((_, i) => (
                    <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
    </div>
  );
}
