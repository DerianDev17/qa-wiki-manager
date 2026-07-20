import { useQuery } from "@tanstack/react-query";
import { api } from "@/services/api";
import { useAppStore } from "@/store/appStore";
import { useGtiStore } from "@/store/gtiStore";
import { useState, useEffect, useRef, useMemo } from "react";
import {
  LayoutDashboard,
  Folder,
  FileText,
  CheckCircle2,
  Clock,
  Plus,
  Bug,
  TestTube,
  Users,
  Shield,
  BarChart3,
} from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { StatCard } from "@/components/ui/StatCard";
import type { GtiCertificationStatus } from "@/types";

const CERT_STATUS_LABELS: Partial<Record<GtiCertificationStatus, string>> = {
  ejecucion_pruebas: "En ejecución",
  certificada: "Certificada",
  suspendida: "Suspendida",
  nueva_solicitud: "Nueva solicitud",
  con_defectos: "Con defectos",
  pendiente_cierre: "Pendiente cierre",
  plan_pruebas_aprobado: "Plan aprobado",
  guion_pruebas_aprobado: "Guion aprobado",
  tester_qa_asignado: "Tester asignado",
  autorizado_para_qa: "Autorizado",
  validando_ambiente_qa: "Validando ambiente",
  validando_documentacion: "Validando docs",
  informe_revision: "Informe en revisión",
};

export function Dashboard() {
  const navigate = useNavigate();
  const { fetchSpaces } = useAppStore();
  const { certifications, testCases, defects, getDashboardKPI, loadFromApi } = useGtiStore();
  const kpi = useMemo(() => getDashboardKPI(), [certifications, testCases, defects]);
  const fetchedRef = useRef(false);

  const { data: stats, isLoading } = useQuery({
    queryKey: ["dashboard-stats"],
    queryFn: api.dashboard.getStats,
  });

  useEffect(() => {
    if (!fetchedRef.current) {
      fetchedRef.current = true;
      fetchSpaces();
      loadFromApi();
    }
  }, [fetchSpaces, loadFromApi]);

  const statusList = Object.entries(kpi.certificacionesPorEstado).sort(([, a], [, b]) => b - a);
  const casosEstados = Object.entries(kpi.casosPorEstado).sort(([, a], [, b]) => b - a);
  const defectosClasif = Object.entries(kpi.defectosPorClasificacion);

  return (
    <div className="mx-auto max-w-7xl p-4 sm:p-6 lg:p-8">
      {/* Header */}
      <div className="mb-6 animate-fade-in-up sm:mb-8">
        <div className="flex items-center gap-3 mb-1">
          <div className="w-1 h-6 bg-primary rounded-full" />
          <h1 className="text-2xl font-bold tracking-tight text-foreground">Dashboard</h1>
        </div>
        <p className="text-muted-foreground ml-4">Vista general del wiki y proceso GTI-CPP-PRO</p>
      </div>

      {/* Wiki Stats */}
      <div className="animate-fade-in-up stagger-1 mb-6">
        <h2 className="text-sm font-semibold text-foreground mb-4 flex items-center gap-2">
          <LayoutDashboard className="w-4 h-4 text-primary" /> Wiki
        </h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 lg:gap-6">
          <div className="animate-fade-in-up stagger-2"><StatCard icon={<Folder className="w-6 h-6" />} title="Espacios" value={stats?.total_spaces || 0} color="blue" /></div>
          <div className="animate-fade-in-up stagger-3"><StatCard icon={<FileText className="w-6 h-6" />} title="Páginas" value={stats?.total_pages || 0} color="purple" /></div>
          <div className="animate-fade-in-up stagger-4"><StatCard icon={<CheckCircle2 className="w-6 h-6" />} title="Casos Aprobados" value={stats?.approved_cases || 0} color="green" subtitle={`${stats?.approval_rate || 0}% de aprobación`} /></div>
          <div className="animate-fade-in-up stagger-5"><StatCard icon={<Clock className="w-6 h-6" />} title="Casos Pendientes" value={stats?.pending_cases || 0} color="yellow" subtitle={`Total: ${stats?.total_test_cases || 0} casos`} /></div>
        </div>
      </div>

      {/* GTI KPIs */}
      {certifications.length > 0 && (
        <>
          <div className="animate-fade-in-up stagger-3">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm font-semibold text-foreground flex items-center gap-2">
                <Shield className="w-4 h-4 text-primary" /> GTI-CPP-PRO
              </h2>
              <Link to="/certifications" className="text-sm text-primary hover:underline">Ver todas las certificaciones</Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
              <div className="bg-card rounded-xl border border-border border-l-[3px] border-l-primary/30 p-5">
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-10 h-10 bg-primary/10 rounded-xl flex items-center justify-center">
                    <FileText className="w-5 h-5 text-primary" />
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground font-mono uppercase tracking-wider">Certificaciones</p>
                    <p className="text-2xl font-bold font-mono text-foreground">{kpi.totalCertificaciones}</p>
                  </div>
                </div>
                <span className="text-xs text-emerald-600 dark:text-emerald-400 font-medium">{kpi.certificacionesEnPlazo} certificadas ({kpi.porcentajeEnPlazo}%)</span>
              </div>
              <div className="bg-card rounded-xl border border-border border-l-[3px] border-l-emerald-500/30 p-5">
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-10 h-10 bg-emerald-100 dark:bg-emerald-900/30 rounded-xl flex items-center justify-center">
                    <TestTube className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground font-mono uppercase tracking-wider">Casos totales</p>
                    <p className="text-2xl font-bold font-mono text-foreground">{kpi.totalCasos}</p>
                  </div>
                </div>
                <span className="text-xs text-muted-foreground">{kpi.casosCompletos} completos ({kpi.totalCasos > 0 ? Math.round(kpi.casosCompletos / kpi.totalCasos * 100) : 0}%)</span>
              </div>
              <div className="bg-card rounded-xl border border-border border-l-[3px] border-l-orange-500/30 p-5">
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-10 h-10 bg-orange-100 dark:bg-orange-900/30 rounded-xl flex items-center justify-center">
                    <Bug className="w-5 h-5 text-orange-600 dark:text-orange-400" />
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground font-mono uppercase tracking-wider">Defectos pendientes</p>
                    <p className="text-2xl font-bold font-mono text-foreground">{kpi.defectosPendientes}</p>
                  </div>
                </div>
                <span className="text-xs text-destructive font-medium">{kpi.porcentajeDefectosPendientes}% del total ({kpi.totalDefectos})</span>
              </div>
              <div className="bg-card rounded-xl border border-border border-l-[3px] border-l-indigo-500/30 p-5">
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-10 h-10 bg-indigo-100 dark:bg-indigo-900/30 rounded-xl flex items-center justify-center">
                    <Users className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground font-mono uppercase tracking-wider">Testers QA</p>
                    <p className="text-2xl font-bold font-mono text-foreground">{kpi.avancePorTester.length}</p>
                  </div>
                </div>
                <span className="text-xs text-muted-foreground">con certificaciones activas</span>
              </div>
            </div>
          </div>

          {/* Charts row */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8 animate-fade-in-up stagger-4">
            {/* Certs by status */}
            <div className="bg-card rounded-xl border border-border p-5">
              <h3 className="text-sm font-semibold text-foreground mb-4">Certificaciones por estado</h3>
              {statusList.length === 0 ? (
                <p className="text-sm text-muted-foreground">Sin datos</p>
              ) : <div className="space-y-2">{[...statusList].slice(0, 8).map(([estado, count]) => {
                const maxCount = Math.max(...statusList.map(([, c]) => c));
                return (
                  <div key={estado} className="flex items-center gap-3">
                    <span className="w-32 text-xs text-muted-foreground truncate">
                      {CERT_STATUS_LABELS[estado as GtiCertificationStatus] || estado.replace(/_/g, " ")}
                    </span>
                    <div className="flex-1 h-5 bg-muted rounded-full overflow-hidden">
                      <div className="h-full bg-primary rounded-full transition-all" style={{ width: `${maxCount > 0 ? (count / maxCount) * 100 : 0}%` }} />
                    </div>
                    <span className="text-sm font-medium font-mono text-foreground w-8 text-right">{count}</span>
                  </div>);
              })}</div>}
            </div>

            {/* Cases by status */}
            <div className="bg-card rounded-xl border border-border p-5">
              <h3 className="text-sm font-semibold text-foreground mb-4">Casos de prueba por estado</h3>
              {casosEstados.length === 0 ? (
                <p className="text-sm text-muted-foreground">Sin datos</p>
              ) : <div className="space-y-2">{[...casosEstados].slice(0, 8).map(([estado, count]) => {
                const maxCount = Math.max(...casosEstados.map(([, c]) => c));
                return (
                  <div key={estado} className="flex items-center gap-3">
                    <span className="w-28 text-xs text-muted-foreground truncate">{estado.replace(/_/g, " ")}</span>
                    <div className="flex-1 h-5 bg-muted rounded-full overflow-hidden">
                      <div className="h-full bg-emerald-500 rounded-full transition-all" style={{ width: `${maxCount > 0 ? (count / maxCount) * 100 : 0}%` }} />
                    </div>
                    <span className="text-sm font-medium font-mono text-foreground w-8 text-right">{count}</span>
                  </div>);
              })}</div>}
            </div>

            {/* Defects by classification */}
            <div className="bg-card rounded-xl border border-border p-5">
              <h3 className="text-sm font-semibold text-foreground mb-4">Defectos por clasificación</h3>
              {defectosClasif.length === 0 ? (
                <p className="text-sm text-muted-foreground">Sin datos</p>
              ) : <div className="space-y-2">{defectosClasif.map(([clasif, count]) => {
                const maxCount = Math.max(...defectosClasif.map(([, c]) => c));
                const color = clasif === "alto" ? "bg-destructive" : clasif === "medio" ? "bg-amber-500" : "bg-emerald-500";
                return (
                  <div key={clasif} className="flex items-center gap-3">
                    <span className="w-16 text-xs font-medium text-muted-foreground capitalize">{clasif}</span>
                    <div className="flex-1 h-5 bg-muted rounded-full overflow-hidden">
                      <div className={`h-full ${color} rounded-full transition-all`} style={{ width: `${maxCount > 0 ? (count / maxCount) * 100 : 0}%` }} />
                    </div>
                    <span className="text-sm font-medium font-mono text-foreground w-8 text-right">{count}</span>
                  </div>);
              })}</div>}
            </div>

            {/* Tester progress */}
            <div className="bg-card rounded-xl border border-border p-5">
              <h3 className="text-sm font-semibold text-foreground mb-4">Avance por Tester QA</h3>
              {kpi.avancePorTester.length === 0 ? (
                <p className="text-sm text-muted-foreground">Sin datos</p>
              ) : <div className="space-y-3">{kpi.avancePorTester.map((t) => (
                <div key={t.tester}>
                  <div className="flex items-center justify-between text-sm mb-1">
                    <span className="font-medium text-foreground">{t.tester}</span>
                    <span className="text-muted-foreground font-mono text-xs">{t.completados}/{t.total} ({t.porcentaje}%)</span>
                  </div>
                  <div className="w-full h-2 bg-muted rounded-full overflow-hidden">
                    <div className="h-full bg-indigo-500 rounded-full transition-all" style={{ width: `${t.porcentaje}%` }} />
                  </div>
                </div>
              ))}</div>}
            </div>
          </div>
        </>
      )}

      {/* Spaces + Certs grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 animate-fade-in-up stagger-5">
        <div className="bg-card rounded-xl border border-border p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold text-foreground">Espacios recientes</h2>
            <Link to="/spaces/new" className="flex items-center gap-1 text-sm text-primary hover:brightness-110"><Plus className="w-4 h-4" /> Nuevo</Link>
          </div>
          {useAppStore.getState().spaces.length > 0 ? (
            <div className="space-y-1">
              {useAppStore.getState().spaces.slice(0, 5).map((space) => (
                <Link key={space.id} to={`/spaces/${space.id}`}
                  className="flex items-center gap-3 p-3 rounded-lg hover:bg-muted/50 transition-colors">
                  <span className="text-lg">{space.icon || "📁"}</span>
                  <div>
                    <p className="font-medium text-foreground text-sm">{space.name}</p>
                    <p className="text-xs text-muted-foreground font-mono">{space.key}</p>
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <div className="text-center py-8">
              <Folder className="w-12 h-12 mx-auto text-muted-foreground/30 mb-3" />
              <p className="text-muted-foreground text-sm">No hay espacios creados</p>
              <Link to="/spaces/new" className="inline-flex items-center gap-1 mt-3 text-sm text-primary hover:brightness-110"><Plus className="w-4 h-4" /> Crear primer espacio</Link>
            </div>
          )}
        </div>

        <div className="bg-card rounded-xl border border-border p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold text-foreground">Certificaciones GTI recientes</h2>
            <Link to="/certifications/new" className="flex items-center gap-1 text-sm text-primary hover:brightness-110"><Plus className="w-4 h-4" /> Nueva</Link>
          </div>
          {certifications.length > 0 ? (
            <div className="space-y-1">
              {certifications.slice(0, 5).map((cert) => (
                <button
                  key={cert.id}
                  type="button"
                  onClick={() => navigate(`/certifications/${cert.id}`)}
                  className="flex items-center justify-between w-full p-3 rounded-lg hover:bg-muted/50 transition-colors text-left"
                >
                  <div className="min-w-0">
                    <p className="font-medium text-foreground text-sm truncate">{cert.nombre}</p>
                    <div className="flex items-center gap-2 mt-0.5">
                      <span className="text-xs text-muted-foreground font-mono">{cert.codigoRequerimiento}</span>
                      <span className="text-xs text-muted-foreground/50">•</span>
                      <span className="text-xs text-muted-foreground capitalize">{cert.tipo.replace(/_/g, " ")}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 shrink-0 ml-3">
                    <span className="text-xs text-muted-foreground font-mono">{testCases.filter((tc) => tc.certificationId === cert.id).length} casos</span>
                    <BarChart3 className="w-4 h-4 text-muted-foreground" aria-hidden="true" />
                  </div>
                </button>
              ))}
            </div>
          ) : (
            <div className="text-center py-8">
              <Shield className="w-12 h-12 mx-auto text-muted-foreground/30 mb-3" />
              <p className="text-muted-foreground text-sm">No hay certificaciones GTI</p>
              <Link to="/certifications/new" className="inline-flex items-center gap-1 mt-3 text-sm text-primary hover:brightness-110"><Plus className="w-4 h-4" /> Crear certificación</Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
