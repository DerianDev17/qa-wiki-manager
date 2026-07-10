import { useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { Shield, Users, AlertCircle, CheckCircle, Bug, Clock, ArrowRight } from "lucide-react";
import { useGtiStore } from "@/store/gtiStore";
import type { GtiCertificationStatus } from "@/types";

const ADMIN_NEEDED: GtiCertificationStatus[] = [
  "pendiente_asignacion_qa",
  "plan_pruebas_revision",
  "informe_revision",
  "suspendida",
];

const STATUS_LABELS: Record<string, string> = {
  nueva_solicitud: "Nueva solicitud",
  validando_ambiente_qa: "Validando ambiente QA",
  ambiente_no_disponible: "Ambiente no disponible",
  validando_documentacion: "Validando documentación",
  documentacion_incompleta: "Documentación incompleta",
  pendiente_asignacion_qa: "Pendiente asignación QA",
  tester_qa_asignado: "Tester QA asignado",
  plan_pruebas_elaboracion: "Plan pruebas elaboración",
  plan_pruebas_revision: "Plan pruebas revisión",
  plan_pruebas_aprobado: "Plan pruebas aprobado",
  guion_pruebas_elaboracion: "Guion pruebas elaboración",
  guion_pruebas_validacion_funcional: "Validación funcional",
  guion_pruebas_aprobado: "Guion pruebas aprobado",
  pendiente_autorizacion_paso_ambiente: "Pendiente autorización",
  autorizado_para_qa: "Autorizado para QA",
  despliegue_en_qa: "Despliegue en QA",
  validacion_seguridad: "Validación seguridad",
  ejecucion_pruebas: "Ejecución pruebas",
  suspendida: "Suspendida",
  con_defectos: "Con defectos",
  en_re_testing: "Re-testing",
  pendiente_cierre: "Pendiente cierre",
  informe_elaboracion: "Informe elaboración",
  informe_revision: "Informe revisión",
  certificada: "Certificada",
  no_certificada: "No certificada",
  cerrada: "Cerrada",
};

const STATUS_ACTIVE: GtiCertificationStatus[] = [
  "nueva_solicitud", "validando_ambiente_qa", "validando_documentacion",
  "tester_qa_asignado", "plan_pruebas_elaboracion", "plan_pruebas_revision",
  "plan_pruebas_aprobado", "guion_pruebas_elaboracion", "guion_pruebas_validacion_funcional",
  "guion_pruebas_aprobado", "pendiente_autorizacion_paso_ambiente", "autorizado_para_qa",
  "despliegue_en_qa", "validacion_seguridad", "ejecucion_pruebas",
  "suspendida", "con_defectos", "en_re_testing", "pendiente_cierre",
  "informe_elaboracion", "informe_revision",
];

function statCard(icon: React.ReactNode, label: string, value: number, color: string) {
  return (
    <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 p-4 flex items-center gap-4">
      <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${color}`}>
        {icon}
      </div>
      <div>
        <p className="text-2xl font-bold text-gray-900 dark:text-white">{value}</p>
        <p className="text-xs text-gray-500 dark:text-gray-400">{label}</p>
      </div>
    </div>
  );
}

export function QaAdminDashboard() {
  const navigate = useNavigate();
  const certifications = useGtiStore((s) => s.certifications);
  const testCases = useGtiStore((s) => s.testCases);
  const defects = useGtiStore((s) => s.defects);

  const activeCerts = useMemo(
    () => certifications.filter((c) => STATUS_ACTIVE.includes(c.estado as GtiCertificationStatus)),
    [certifications]
  );

  const today = useMemo(() => new Date().toISOString().split("T")[0], []);

  const casesCompletedToday = useMemo(
    () => testCases.filter((tc) => {
      const fecha = tc.fechaEjecucion?.split("T")[0];
      return fecha === today && (tc.estado === "completo" || tc.estado === "cerrado_con_observacion" || tc.estado === "no_aplica");
    }).length,
    [testCases, today]
  );

  const pendingAdmin = useMemo(
    () => certifications.filter((c) => ADMIN_NEEDED.includes(c.estado as GtiCertificationStatus)),
    [certifications]
  );

  const testers = useMemo(() => {
    const map = new Map<string, {
      name: string;
      certifications: typeof certifications;
      totalCases: number;
      completedCases: number;
      openDefects: number;
      lastActivity: string | null;
    }>();

    for (const cert of activeCerts) {
      if (!cert.testerQA) continue;
      const existing = map.get(cert.testerQA) ?? {
        name: cert.testerQA,
        certifications: [],
        totalCases: 0,
        completedCases: 0,
        openDefects: 0,
        lastActivity: null,
      };
      existing.certifications.push(cert);
      map.set(cert.testerQA, existing);
    }

    for (const tc of testCases) {
      const cert = certifications.find((c) => c.id === tc.certificationId);
      if (!cert || !cert.testerQA || !STATUS_ACTIVE.includes(cert.estado as GtiCertificationStatus)) continue;
      const entry = map.get(cert.testerQA);
      if (!entry) continue;
      entry.totalCases++;
      if (tc.estado === "completo" || tc.estado === "cerrado_con_observacion" || tc.estado === "no_aplica") {
        entry.completedCases++;
      }
    }

    for (const d of defects) {
      if (d.estado === "cerrado" || d.estado === "resuelto") continue;
      const cert = certifications.find((c) => c.id === d.certificationId);
      if (!cert || !cert.testerQA || !STATUS_ACTIVE.includes(cert.estado as GtiCertificationStatus)) continue;
      const entry = map.get(cert.testerQA);
      if (!entry) continue;
      entry.openDefects++;
    }

    for (const [, entry] of map) {
      const dates = entry.certifications
        .map((c) => [c.fechaRealInicio, c.fechaRealFin, c.updatedAt].filter(Boolean) as string[])
        .flat()
        .sort()
        .reverse();
      entry.lastActivity = dates.length > 0 ? dates[0] : null;
    }

    return Array.from(map.values()).sort((a, b) => b.certifications.length - a.certifications.length);
  }, [activeCerts, certifications, testCases, defects]);

  const activeTestersCount = useMemo(() => testers.length, [testers]);

  return (
    <div className="max-w-7xl mx-auto px-4 py-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Dashboard QA</h1>
        <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
          Panorama general del proceso de certificaciones
        </p>
      </div>

      {/* Section 1 — Overview cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {statCard(<Shield className="w-5 h-5 text-blue-600" />, "Certificaciones activas", activeCerts.length, "bg-blue-100 dark:bg-blue-900/30")}
        {statCard(<Users className="w-5 h-5 text-green-600" />, "Testers QA activos", activeTestersCount, "bg-green-100 dark:bg-green-900/30")}
        {statCard(<AlertCircle className="w-5 h-5 text-orange-600" />, "Pendientes de atención", pendingAdmin.length, "bg-orange-100 dark:bg-orange-900/30")}
        {statCard(<CheckCircle className="w-5 h-5 text-emerald-600" />, "Casos completados hoy", casesCompletedToday, "bg-emerald-100 dark:bg-emerald-900/30")}
      </div>

      {/* Section 2 — Per-tester progress */}
      <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 mb-8">
        <div className="px-5 py-4 border-b border-gray-200 dark:border-gray-800">
          <h2 className="font-semibold text-gray-900 dark:text-white">Avance por Tester QA</h2>
        </div>
        {testers.length === 0 ? (
          <div className="px-5 py-10 text-center text-sm text-gray-400">
            No hay testers con certificaciones activas
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100 dark:border-gray-800 bg-gray-50 dark:bg-gray-800/50">
                  <th className="text-left px-5 py-3 font-medium text-gray-500">Tester</th>
                  <th className="text-left px-5 py-3 font-medium text-gray-500">Certificaciones</th>
                  <th className="text-left px-5 py-3 font-medium text-gray-500">Avance casos</th>
                  <th className="text-left px-5 py-3 font-medium text-gray-500">Defectos abiertos</th>
                  <th className="text-left px-5 py-3 font-medium text-gray-500">Última actividad</th>
                </tr>
              </thead>
              <tbody>
                {testers.map((tester) => (
                  <tr key={tester.name} className="border-b border-gray-100 dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-gray-800/50">
                    <td className="px-5 py-3">
                      <span className="font-medium text-gray-900 dark:text-white">{tester.name}</span>
                    </td>
                    <td className="px-5 py-3">
                      <div className="flex flex-wrap gap-1.5">
                        {tester.certifications.map((cert) => (
                          <button
                            key={cert.id}
                            onClick={() => navigate(`/certifications/${cert.id}`)}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium bg-blue-50 text-blue-700 hover:bg-blue-100 dark:bg-blue-900/20 dark:text-blue-300"
                          >
                            {cert.codigoRequerimiento}
                          </button>
                        ))}
                      </div>
                    </td>
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-2">
                        <div className="flex-1 max-w-[120px] h-2 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full ${
                              tester.totalCases === 0 ? "bg-gray-300" :
                              tester.completedCases / tester.totalCases >= 0.8 ? "bg-green-500" :
                              tester.completedCases / tester.totalCases >= 0.4 ? "bg-yellow-500" : "bg-blue-500"
                            }`}
                            style={{ width: tester.totalCases > 0 ? `${(tester.completedCases / tester.totalCases) * 100}%` : "0%" }}
                          />
                        </div>
                        <span className="text-xs text-gray-600 dark:text-gray-400 w-20">
                          {tester.completedCases}/{tester.totalCases}
                          {tester.totalCases > 0 && (
                            <span className="ml-0.5">({Math.round(tester.completedCases / tester.totalCases * 100)}%)</span>
                          )}
                        </span>
                      </div>
                    </td>
                    <td className="px-5 py-3">
                      {tester.openDefects > 0 ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium bg-red-50 text-red-700 dark:bg-red-900/20 dark:text-red-300">
                          <Bug className="w-3 h-3" /> {tester.openDefects}
                        </span>
                      ) : (
                        <span className="text-xs text-gray-400">0</span>
                      )}
                    </td>
                    <td className="px-5 py-3">
                      <span className="text-xs text-gray-500 dark:text-gray-400">
                        {tester.lastActivity
                          ? new Date(tester.lastActivity).toLocaleDateString("es-EC", {
                              day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit"
                            })
                          : "—"}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Section 3 — Pending admin actions */}
      <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800">
        <div className="px-5 py-4 border-b border-gray-200 dark:border-gray-800 flex items-center justify-between">
          <h2 className="font-semibold text-gray-900 dark:text-white">Pendientes de atención</h2>
          {pendingAdmin.length > 0 && (
            <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-orange-100 text-orange-700 dark:bg-orange-900/20 dark:text-orange-300">
              {pendingAdmin.length} requieren acción
            </span>
          )}
        </div>
        {pendingAdmin.length === 0 ? (
          <div className="px-5 py-10 text-center text-sm text-gray-400">
            <CheckCircle className="w-8 h-8 mx-auto mb-2 text-green-400" />
            No hay certificaciones que requieran atención
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100 dark:border-gray-800 bg-gray-50 dark:bg-gray-800/50">
                  <th className="text-left px-5 py-3 font-medium text-gray-500">Certificación</th>
                  <th className="text-left px-5 py-3 font-medium text-gray-500">Estado</th>
                  <th className="text-left px-5 py-3 font-medium text-gray-500">Tester</th>
                  <th className="text-left px-5 py-3 font-medium text-gray-500">Acción requerida</th>
                  <th className="text-left px-5 py-3 font-medium text-gray-500"></th>
                </tr>
              </thead>
              <tbody>
                {pendingAdmin.map((cert) => {
                  const actionMsg =
                    cert.estado === "pendiente_asignacion_qa" ? "Asignar Tester QA" :
                    cert.estado === "plan_pruebas_revision" ? "Revisar plan de pruebas" :
                    cert.estado === "informe_revision" ? "Revisar informe" :
                    cert.estado === "suspendida" ? "Evaluar reanudación" : "Revisar";
                  return (
                    <tr key={cert.id} className="border-b border-gray-100 dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-gray-800/50">
                      <td className="px-5 py-3">
                        <div>
                          <p className="font-medium text-gray-900 dark:text-white">{cert.nombre}</p>
                          <p className="text-xs text-gray-500">{cert.codigoRequerimiento}</p>
                        </div>
                      </td>
                      <td className="px-5 py-3">
                        <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-yellow-100 text-yellow-700 dark:bg-yellow-900/20 dark:text-yellow-300">
                          {STATUS_LABELS[cert.estado] || cert.estado}
                        </span>
                      </td>
                      <td className="px-5 py-3 text-xs text-gray-600 dark:text-gray-400">
                        {cert.testerQA || "—"}
                      </td>
                      <td className="px-5 py-3 text-xs text-gray-600 dark:text-gray-400">
                        <span className="inline-flex items-center gap-1 text-orange-600 dark:text-orange-400">
                          <Clock className="w-3 h-3" /> {actionMsg}
                        </span>
                      </td>
                      <td className="px-5 py-3">
                        <button
                          onClick={() => navigate(`/certifications/${cert.id}`)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-blue-600 bg-blue-50 hover:bg-blue-100 rounded-lg dark:bg-blue-900/20 dark:text-blue-300"
                        >
                          Ir <ArrowRight className="w-3 h-3" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
