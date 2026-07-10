import { useMemo } from "react";
import { FileText, Shield, TestTube, TrendingUp } from "lucide-react";
import { useGtiStore } from "@/store/gtiStore";

function SpaceStats({
  pageCount,
  spaceId,
}: {
  pageCount: number;
  spaceId: number;
}) {
  const spaceCerts = useGtiStore((s) => s.getCertsBySpace(spaceId));
  const allTestCases = useGtiStore((s) => s.testCases);
  const allDefects = useGtiStore((s) => s.defects);

  const stats = useMemo(() => {
    const certsConDatos = spaceCerts.map((cert) => {
      const cases = allTestCases.filter((tc) => tc.certificationId === cert.id);
      const completados = cases.filter(
        (tc) => tc.estado === "completo" || tc.estado === "no_aplica"
      ).length;
      const certDefects = allDefects.filter((d) => d.certificationId === cert.id);
      return { completados, totalCases: cases.length, defectCount: certDefects.length };
    });

    const totalCasos = certsConDatos.reduce((sum, c) => sum + c.totalCases, 0);
    const totalCompletados = certsConDatos.reduce((sum, c) => sum + c.completados, 0);
    const totalDefectos = certsConDatos.reduce((sum, c) => sum + c.defectCount, 0);
    const porcentaje = totalCasos > 0 ? Math.round((totalCompletados / totalCasos) * 100) : 0;
    const certsOk = spaceCerts.filter((c) => c.estado === "certificada").length;
    const certsActivas = spaceCerts.filter((c) => c.estado !== "certificada" && c.estado !== "suspendida").length;

    return { totalCasos, totalCompletados, totalDefectos, porcentaje, certsOk, certsActivas };
  }, [spaceCerts, allTestCases, allDefects]);

  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
      <div className="bg-card rounded-xl border border-border border-t-[3px] border-t-primary/40 p-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
            <FileText className="w-5 h-5 text-primary" />
          </div>
          <div className="min-w-0">
            <p className="text-2xl font-bold font-mono tracking-tight text-foreground">{pageCount}</p>
            <p className="text-[11px] text-muted-foreground">Páginas</p>
          </div>
        </div>
      </div>
      <div className="bg-card rounded-xl border border-border border-t-[3px] border-t-blue-500/40 p-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center shrink-0">
            <Shield className="w-5 h-5 text-blue-600 dark:text-blue-400" />
          </div>
          <div className="min-w-0">
            <p className="text-2xl font-bold font-mono tracking-tight text-foreground">{spaceCerts.length}</p>
            <p className="text-[11px] text-muted-foreground">Certs GTI</p>
          </div>
        </div>
        {spaceCerts.length > 0 && (
          <div className="flex items-center gap-3 mt-2 text-[10px] font-medium">
            <span className="text-emerald-600 dark:text-emerald-400">{stats.certsOk} OK</span>
            <span className="text-amber-600 dark:text-amber-400">{stats.certsActivas} activas</span>
          </div>
        )}
      </div>
      <div className="bg-card rounded-xl border border-border border-t-[3px] border-t-emerald-500/40 p-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-100 dark:bg-emerald-900/30 flex items-center justify-center shrink-0">
            <TestTube className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
          </div>
          <div className="min-w-0">
            <p className="text-2xl font-bold font-mono tracking-tight text-foreground">{stats.totalCasos}</p>
            <p className="text-[11px] text-muted-foreground">Casos</p>
          </div>
        </div>
        {stats.totalCasos > 0 && (
          <div className="flex items-center gap-3 mt-2 text-[10px] font-medium">
            <span className="text-emerald-600 dark:text-emerald-400">{stats.totalCompletados} OK</span>
            <span className="text-muted-foreground">{stats.totalCasos - stats.totalCompletados} pend.</span>
          </div>
        )}
      </div>
      <div className="bg-card rounded-xl border border-border border-t-[3px] border-t-cyan-500/40 p-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-cyan-100 dark:bg-cyan-900/30 flex items-center justify-center shrink-0">
            <TrendingUp className="w-5 h-5 text-cyan-600 dark:text-cyan-400" />
          </div>
          <div className="min-w-0">
            <p className="text-2xl font-bold font-mono tracking-tight text-foreground">
              {stats.totalCasos > 0 ? `${stats.porcentaje}%` : "—"}
            </p>
            <p className="text-[11px] text-muted-foreground">Avance</p>
          </div>
        </div>
        {stats.totalDefectos > 0 && (
          <div className="mt-2 text-[10px] font-medium text-orange-600 dark:text-orange-400">
            {stats.totalDefectos} defectos
          </div>
        )}
      </div>
    </div>
  );
}

export { SpaceStats };
