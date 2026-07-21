import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft, XCircle, CheckCircle2, Pause, Play, ChevronRight,
  FileText, Bug, BarChart3, TestTube, BookOpen, RefreshCw,
} from "lucide-react";
import { useGtiStore } from "@/store/gtiStore";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/components/ui/Toast";
import { api, type DownloadedFile } from "@/services/api";
import { CERT_TYPES, STATUS_PHASE } from "./constants";
import { getNextStatuses, getReopenStatuses, formatDate } from "./helpers";
import { StatusBadge } from "./components/StatusBadge";
import { ProgressBar } from "./components/ProgressBar";
import { SummaryTab } from "./tabs/SummaryTab";
import { DocumentationTab } from "./tabs/DocumentationTab";
import { TestCasesTab } from "./tabs/TestCasesTab";
import { DefectsTab } from "./tabs/DefectsTab";
import { SuspensionsTab } from "./tabs/SuspensionsTab";
import { LessonsTab } from "./tabs/LessonsTab";
import { ClosureStatusCard } from "./components/ClosureStatusCard";
import { StatusChangeModal } from "./modals/StatusChangeModal";
import { CloseCertificationModal } from "./modals/CloseCertificationModal";
import { SuspendModal } from "./modals/SuspendModal";
import { ResumeModal } from "./modals/ResumeModal";
import { AssignTesterModal } from "./modals/AssignTesterModal";
import { LessonModal } from "./modals/LessonModal";
import { evaluateCertificationClosure, isClosurePhase, type GtiClosureOutcome } from "@/utils/certificationClosure";
import { getCertificationTesterNames } from "@/utils/testerAssignments";
import type { GtiAssignableTester, GtiCertificationStatus, GtiSuspensionRecord } from "@/types";

const FINAL_CERT_STATUSES = new Set<GtiCertificationStatus>(["certificada", "no_certificada", "cerrada"]);

export function GtiCertificationDetailPage() {
  const { certId } = useParams();
  const navigate = useNavigate();
  const { addToast } = useToast();
  const id = Number(certId);

  if (isNaN(id) || id <= 0) {
    return (
      <div className="py-12 px-4 max-w-5xl mx-auto text-center">
        <XCircle className="w-12 h-12 text-gray-400 mx-auto mb-3" />
        <p className="text-gray-900 dark:text-white font-medium text-lg mb-1">ID de certificación inválido</p>
        <p className="text-gray-500 dark:text-gray-400 text-sm mb-4">El identificador proporcionado no es válido.</p>
        <button onClick={() => navigate("/certifications")} className="text-sm text-blue-600 hover:underline">
          Volver a certificaciones
        </button>
      </div>
    );
  }

  const gtiCert = useGtiStore((s) => s.certifications.find((c) => c.id === id));
  const loadFromApi = useGtiStore((s) => s.loadFromApi);
  const updateCertStatus = useGtiStore((s) => s.updateCertStatus);
  const assignTesters = useGtiStore((s) => s.assignTesters);
  const closeCertification = useGtiStore((s) => s.closeCertification);
  const addSuspension = useGtiStore((s) => s.addSuspension);
  const resumeCert = useGtiStore((s) => s.resumeCertification);
  const addLesson = useGtiStore((s) => s.addLesson);
  const testCases = useGtiStore((s) => s.testCases.filter((tc) => tc.certificationId === id));
  const defects = useGtiStore((s) => s.defects.filter((d) => d.certificationId === id));
  const { user, hasPermission } = useAuth();

  const [loadingApi, setLoadingApi] = useState(false);

  const cert = gtiCert;


  const [activeTab, setActiveTab] = useState("resumen");
  const [showStatusModal, setShowStatusModal] = useState(false);
  const [showSuspendModal, setShowSuspendModal] = useState(false);
  const [showResumeModal, setShowResumeModal] = useState(false);
  const [showLessonModal, setShowLessonModal] = useState(false);
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [showCloseModal, setShowCloseModal] = useState(false);
  const [closeError, setCloseError] = useState("");
  const [assignableTesters, setAssignableTesters] = useState<GtiAssignableTester[]>([]);
  const [assignTestersLoading, setAssignTestersLoading] = useState(false);
  const [assignTestersError, setAssignTestersError] = useState("");
  // Loading from API
  if (!cert && loadingApi) {
    return (
      <div className="py-12 px-4 max-w-5xl mx-auto text-center">
        <RefreshCw className="w-8 h-8 mx-auto mb-3 text-blue-500 animate-spin" />
        <p className="text-sm text-gray-500 dark:text-gray-400">Buscando certificación...</p>
      </div>
    );
  }

  if (!cert) {
    const handleReload = async () => {
      try {
        setLoadingApi(true);
        await loadFromApi();
      } catch {
        // silent
      } finally {
        setLoadingApi(false);
      }
    };

    return (
      <div className="py-12 px-4 max-w-5xl mx-auto">
        <div className="text-center mb-8">
          <XCircle className="w-12 h-12 text-gray-400 mx-auto mb-3" />
          <p className="text-gray-900 dark:text-white font-medium text-lg mb-1">Certificación no encontrada</p>
          <p className="text-gray-500 dark:text-gray-400 text-sm mb-4">
            La certificación con ID {certId} no existe o fue eliminada. También puedes intentar recargar los datos.
          </p>
          <div className="flex items-center justify-center gap-3">
            <button onClick={() => navigate("/certifications")}
              className="text-sm text-blue-600 hover:underline">
              Volver a certificaciones
            </button>
            <button onClick={handleReload}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-blue-600 bg-blue-50 dark:bg-blue-900/20 rounded-lg hover:bg-blue-100 dark:hover:bg-blue-900/30 transition-colors">
              <RefreshCw className="w-3.5 h-3.5" /> Recargar datos
            </button>
          </div>
        </div>
        {testCases.length > 0 && (
          <div className="bg-white dark:bg-gray-900 rounded-lg border border-gray-200 dark:border-gray-800 p-4">
            <h3 className="text-sm font-semibold text-gray-900 dark:text-white mb-3">Casos importados para este ID ({testCases.length})</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-200 dark:border-gray-700">
                    <th className="text-left py-2 px-3 font-medium text-gray-500 dark:text-gray-400">ID</th>
                    <th className="text-left py-2 px-3 font-medium text-gray-500 dark:text-gray-400">Nombre</th>
                    <th className="text-left py-2 px-3 font-medium text-gray-500 dark:text-gray-400">Hoja</th>
                    <th className="text-left py-2 px-3 font-medium text-gray-500 dark:text-gray-400">Estado</th>
                  </tr>
                </thead>
                <tbody>
                  {testCases.map((tc) => (
                    <tr key={tc.id} className="border-b border-gray-100 dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-gray-800/50 cursor-pointer"
                      onClick={() => navigate(`/test-cases/${tc.id}`)}>
                      <td className="py-2 px-3 font-mono text-xs text-gray-900 dark:text-white">{tc.identificador}</td>
                      <td className="py-2 px-3 text-gray-900 dark:text-white max-w-[260px] truncate">{tc.nombre}</td>
                      <td className="py-2 px-3 text-gray-500">{tc.hoja || "—"}</td>
                      <td className="py-2 px-3 text-gray-500">{tc.estado.replace(/_/g, " ")}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    );
  }

  const casosCompletados = testCases.filter((tc) => tc.estado === "completo" || tc.estado === "no_aplica").length;
  const totalCasos = testCases.length;
  const closureReadiness = evaluateCertificationClosure(cert, testCases, defects);
  const canManageClosure = hasPermission("cert:close");
  const canAssignTester = hasPermission("cert:assign-tester");
  const nextStatuses = FINAL_CERT_STATUSES.has(cert.estado) && canManageClosure
    ? getReopenStatuses(cert.estado)
    : getNextStatuses(cert.estado).filter((status) => !FINAL_CERT_STATUSES.has(status));
  const canStartClosure = canManageClosure && cert.estado !== "suspendida" && isClosurePhase(cert.estado) && totalCasos > 0;
  const avance = totalCasos > 0 ? Math.round((casosCompletados / totalCasos) * 100) : 0;
  const docCompletados = cert.documentacion.filter((d) => d.completed).length;
  const docTotal = cert.documentacion.length;
  const defectClosed = defects.length > 0 ? Math.min(100, defects.filter(d => d.estado === "cerrado").length / defects.length * 100) : 0;
  const testerNames = getCertificationTesterNames(cert);

  const handleStatusChange = (newStatus: GtiCertificationStatus) => {
    updateCertStatus(id, newStatus);
    setShowStatusModal(false);
  };

  const handleSuspend = (cause: GtiSuspensionRecord["cause"], causeLabel: string, detail: string) => {
    addSuspension(id, {
      date: new Date().toISOString(),
      cause,
      causeLabel,
      detail,
      suspendedBy: user?.nombre || "Sistema",
    });
    setShowSuspendModal(false);
  };

  const handleResume = (resumeType: "fix_puntual" | "release_completo") => {
    resumeCert(id, resumeType, user?.nombre || "Sistema");
    setShowResumeModal(false);
  };

  const handleAddLesson = (lesson: { category: string; description: string; impact: string; recommendation: string }) => {
    addLesson(id, {
      date: new Date().toISOString(),
      ...lesson,
      author: user?.nombre || "Sistema",
    });
    setShowLessonModal(false);
  };

  const loadAssignableTesters = async () => {
    try {
      setAssignTestersLoading(true);
      setAssignTestersError("");
      setAssignableTesters(await api.gti.getAssignableTesters());
    } catch (error) {
      setAssignTestersError(
        error instanceof Error ? error.message : "No se pudieron cargar los Testers QA.",
      );
    } finally {
      setAssignTestersLoading(false);
    }
  };

  const openAssignTesterModal = () => {
    setShowAssignModal(true);
    void loadAssignableTesters();
  };

  const handleAssignTesters = async (testerUserIds: number[]) => {
    await assignTesters(id, testerUserIds);
    const selectedNames = assignableTesters
      .filter((tester) => testerUserIds.includes(tester.id))
      .map((tester) => tester.nombre);
    setShowAssignModal(false);
    addToast(
      "success",
      "Equipo asignado",
      selectedNames.length > 0
        ? `${selectedNames.join(", ")} ${selectedNames.length === 1 ? "quedó asignado" : "quedaron asignados"}.`
        : "La asignación se guardó correctamente.",
    );
  };

  const exportCertificationPackage = async () => {
    const downloaded = await api.gti.exportCertificationPackage(id);
    downloadInBrowser(downloaded);
  };

  const handleCloseCertification = async (data: {
    outcome: GtiClosureOutcome;
    observation: string;
    closedBy: string;
    exportPackage: boolean;
  }) => {
    try {
      setCloseError("");
      const { exportPackage, ...closeData } = data;
      await closeCertification(id, closeData);
      setShowCloseModal(false);

      if (exportPackage) {
        try {
          await exportCertificationPackage();
          addToast(
            "success",
            "Expediente exportado",
            "La certificación se cerró y la carpeta ZIP comenzó a descargarse.",
          );
        } catch (exportError) {
          addToast(
            "warning",
            "Certificación cerrada; exportación pendiente",
            exportError instanceof Error ? exportError.message : "No se pudo descargar el expediente.",
          );
        }
      }
    } catch (error) {
      setCloseError(error instanceof Error ? error.message : "No se pudo cerrar la certificacion.");
    }
  };

  const tabs = [
    { id: "resumen", label: "Resumen", icon: FileText },
    { id: "documentacion", label: "Documentación", icon: CheckCircle2 },
    { id: "casos", label: "Casos de prueba", icon: TestTube },
    { id: "defectos", label: "Defectos", icon: Bug },
    { id: "suspensiones", label: "Suspensiones", icon: Pause },
    { id: "lecciones", label: "Lecciones", icon: BookOpen },
  ];

  return (
    <div className="py-6 px-4 max-w-7xl mx-auto">
      <div className="mb-6">
        <button onClick={() => navigate("/certifications")} className="flex items-center gap-1 text-sm text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 mb-2">
          <ArrowLeft className="w-4 h-4" /> Volver a certificaciones
        </button>
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="text-xs font-mono text-gray-500 dark:text-gray-400 bg-gray-100 dark:bg-gray-800 px-2 py-0.5 rounded">{cert.codigoRequerimiento}</span>
              <StatusBadge status={cert.estado} size="md" />
            </div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">{cert.nombre}</h1>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {cert.estado !== "suspendida" && (
              <button onClick={() => setShowSuspendModal(true)}
                className="flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-red-600 bg-red-50 dark:bg-red-900/20 rounded-lg hover:bg-red-100 dark:hover:bg-red-900/30 transition-colors">
                <Pause className="w-4 h-4" /> Suspender
              </button>
            )}
            {cert.estado === "suspendida" && (
              <button onClick={() => setShowResumeModal(true)}
                className="flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-green-600 bg-green-50 dark:bg-green-900/20 rounded-lg hover:bg-green-100 dark:hover:bg-green-900/30 transition-colors">
                <Play className="w-4 h-4" /> Reanudar
              </button>
            )}
            {nextStatuses.length > 0 && (() => {
              const nextPhase = nextStatuses[0] ? STATUS_PHASE[nextStatuses[0]]?.phase : null;
              const currentPhaseLabel = STATUS_PHASE[cert.estado]?.phase;
              const label = FINAL_CERT_STATUSES.has(cert.estado)
                ? "Reabrir certificación"
                : nextPhase && nextPhase !== currentPhaseLabel
                  ? `Avanzar a fase ${nextPhase}`
                  : "Avanzar estado";
              return (
                <button onClick={() => setShowStatusModal(true)}
                  className="flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-blue-600 bg-blue-50 dark:bg-blue-900/20 rounded-lg hover:bg-blue-100 dark:hover:bg-blue-900/30 transition-colors">
                  <ChevronRight className="w-4 h-4" /> {label}
                </button>
              );
            })()}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
        <div className="bg-white dark:bg-gray-900 rounded-lg border border-gray-200 dark:border-gray-800 p-3">
          <p className="text-xs text-gray-500 dark:text-gray-400">Tester QA</p>
          <div className="mt-0.5 flex min-w-0 items-center justify-between gap-2">
            <div className="flex min-w-0 flex-1 flex-wrap gap-1">
              {testerNames.length > 0 ? testerNames.map((name) => (
                <span key={name} className="rounded-md bg-blue-50 px-1.5 py-0.5 text-xs font-medium text-blue-700 dark:bg-blue-950/40 dark:text-blue-300">
                  {name}
                </span>
              )) : (
                <span className="text-sm font-medium text-gray-900 dark:text-white">Sin asignar</span>
              )}
            </div>
            {canAssignTester && !FINAL_CERT_STATUSES.has(cert.estado) && (
              <button
                type="button"
                onClick={openAssignTesterModal}
                title={testerNames.length > 0 ? "Editar el equipo QA responsable" : "Asignar responsables"}
                className="shrink-0 text-xs font-semibold text-blue-600 hover:underline dark:text-blue-400"
              >
                {testerNames.length > 0 ? "Editar" : "Asignar"}
              </button>
            )}
          </div>
        </div>
        <div className="bg-white dark:bg-gray-900 rounded-lg border border-gray-200 dark:border-gray-800 p-3">
          <p className="text-xs text-gray-500 dark:text-gray-400">Tipo</p>
          <p className="text-sm font-medium text-gray-900 dark:text-white">{CERT_TYPES.find((t) => t.value === cert.tipo)?.label}</p>
        </div>
        <div className="bg-white dark:bg-gray-900 rounded-lg border border-gray-200 dark:border-gray-800 p-3">
          <p className="text-xs text-gray-500 dark:text-gray-400">Solicitante</p>
          <p className="text-sm font-medium text-gray-900 dark:text-white">{cert.solicitante}</p>
        </div>
        <div className="bg-white dark:bg-gray-900 rounded-lg border border-gray-200 dark:border-gray-800 p-3">
          <p className="text-xs text-gray-500 dark:text-gray-400">Responsable funcional</p>
          <p className="text-sm font-medium text-gray-900 dark:text-white">{cert.responsableFuncional}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <ProgressBar label="Documentación" completed={docCompletados} total={docTotal} color="bg-blue-500" />
        <ProgressBar label="Casos de prueba" completed={casosCompletados} total={totalCasos} color="bg-green-500" />
        <div className="bg-white dark:bg-gray-900 rounded-lg border border-gray-200 dark:border-gray-800 p-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Defectos</span>
            <span className="text-sm text-gray-500">{defects.length} total</span>
          </div>
          <div className="w-full h-2 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
            <div className="h-full bg-orange-500 rounded-full transition-all" style={{ width: `${defectClosed}%` }} />
          </div>
        </div>
      </div>

      <ClosureStatusCard
        readiness={closureReadiness}
        canStartClosure={canStartClosure}
        onStartClosure={() => {
          setCloseError("");
          setShowCloseModal(true);
        }}
      />

      <div className="flex items-center gap-1 border-b border-gray-200 dark:border-gray-800 mb-6 overflow-x-auto">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          return (
            <button key={tab.id} onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium border-b-2 transition-colors shrink-0 ${
                activeTab === tab.id
                  ? "text-blue-600 border-blue-600"
                  : "text-gray-500 dark:text-gray-400 border-transparent hover:text-gray-700 dark:hover:text-gray-200"
              }`}>
              <Icon className="w-4 h-4" />
              {tab.label}
            </button>
          );
        })}
      </div>

      <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 p-6 min-h-[400px]">
        {activeTab === "resumen" && <SummaryTab cert={cert} />}
        {activeTab === "documentacion" && <DocumentationTab cert={cert} certId={id} />}
        {activeTab === "casos" && <TestCasesTab testCases={testCases} certId={id} totalCasos={totalCasos} />}
        {activeTab === "defectos" && <DefectsTab defects={defects} certId={id} />}
        {activeTab === "suspensiones" && <SuspensionsTab suspensiones={cert.suspensiones} />}
        {activeTab === "lecciones" && <LessonsTab lecciones={cert.leccionesAprendidas} onAddLesson={() => setShowLessonModal(true)} />}
      </div>

      {showStatusModal && (
        <StatusChangeModal currentStatus={cert.estado} nextStatuses={nextStatuses} onStatusChange={handleStatusChange} onClose={() => setShowStatusModal(false)} />
      )}
      {showCloseModal && (
        <CloseCertificationModal
          readiness={closureReadiness}
          currentUserName={user?.nombre || "Sistema"}
          error={closeError}
          onConfirm={handleCloseCertification}
          onExport={exportCertificationPackage}
          onClose={() => setShowCloseModal(false)}
        />
      )}
      {showSuspendModal && (
        <SuspendModal onSuspend={handleSuspend} onClose={() => setShowSuspendModal(false)} />
      )}
      {showResumeModal && (
        <ResumeModal onResume={handleResume} onClose={() => setShowResumeModal(false)} />
      )}
      {showAssignModal && (
        <AssignTesterModal
          testers={assignableTesters}
          currentTesterIds={cert.testerQaIds ?? (cert.testerQaId != null ? [cert.testerQaId] : [])}
          loading={assignTestersLoading}
          loadError={assignTestersError}
          onRetry={loadAssignableTesters}
          onAssign={handleAssignTesters}
          onClose={() => setShowAssignModal(false)}
        />
      )}
      {showLessonModal && (
        <LessonModal onAddLesson={handleAddLesson} onClose={() => setShowLessonModal(false)} />
      )}
    </div>
  );
}

function downloadInBrowser(file: DownloadedFile) {
  const url = URL.createObjectURL(file.blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = file.filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

