import { create } from "zustand";
import { api } from "@/services/api";
import type {
  GtiCertification,
  GtiTestCase,
  GtiDefect,
  GtiCertificationStatus,
  GtiTestCaseStatus,
  GtiDefectStatus,
  GtiDocChecklistItem,
  GtiSuspensionRecord,
  GtiLessonLearned,
  GtiStatusChange,
  GtiDashboardKPI,
  TaskPriority,
} from "@/types";
import type { GtiClosureOutcome } from "@/utils/certificationClosure";

function migrateCertFields(certs: GtiCertification[]): GtiCertification[] {
  return certs.map((c) => ({
    ...c,
    documentacion: c.documentacion || [],
    suspensiones: c.suspensiones || [],
    leccionesAprendidas: c.leccionesAprendidas || [],
    historialEstado: c.historialEstado || [],
    etiquetas: c.etiquetas || [],
    testerQaList: c.testerQaList || [],
    testerQaIds: c.testerQaIds?.length
      ? c.testerQaIds
      : c.testerQaId != null
        ? [c.testerQaId]
        : [],
  }));
}

function migrateCaseFields(cases: GtiTestCase[]): GtiTestCase[] {
  return cases.map((tc) => ({
    ...tc,
    etiquetas: tc.etiquetas || [],
  }));
}

function migrateDefectFields(defects: GtiDefect[]): GtiDefect[] {
  return defects.map((d) => ({
    ...d,
    etiquetas: d.etiquetas || [],
  }));
}

type GtiCertificationPayload = Partial<Omit<GtiCertification, "id" | "createdAt" | "updatedAt">>;
type GtiTestCasePayload = Partial<Omit<GtiTestCase, "id" | "createdAt" | "updatedAt">>;
type GtiDefectPayload = Partial<Omit<GtiDefect, "id" | "createdAt" | "updatedAt">>;

function certToApi(cert: GtiCertificationPayload): Record<string, unknown> {
  return {
    space_id: cert.space_id ?? null,
    codigo_requerimiento: cert.codigoRequerimiento,
    nombre: cert.nombre,
    tipo: cert.tipo,
    solicitante: cert.solicitante,
    responsable_funcional: cert.responsableFuncional,
    administrador_qa: cert.administradorQA,
    tester_qa: cert.testerQA,
    tester_qa_id: cert.testerQaId,
    tester_qa_ids: cert.testerQaIds,
    estado: cert.estado,
    prioridad: cert.prioridad,
    fecha_solicitud: cert.fechaSolicitud,
    fecha_plan_inicio: cert.fechaPlanInicio,
    fecha_plan_fin: cert.fechaPlanFin,
    fecha_real_inicio: cert.fechaRealInicio,
    fecha_real_fin: cert.fechaRealFin,
    descripcion: cert.descripcion,
    documentacion: cert.documentacion,
    suspensiones: cert.suspensiones,
    lecciones_aprendidas: cert.leccionesAprendidas,
    historial_estado: cert.historialEstado,
    etiquetas: cert.etiquetas,
  };
}

function caseToApi(tc: GtiTestCasePayload): Record<string, unknown> {
  return {
    certification_id: tc.certificationId,
    identificador: tc.identificador,
    tipo_prueba: tc.tipoPrueba,
    origen_transaccion: tc.origenTransaccion,
    pre_requisitos: tc.preRequisitos,
    nombre: tc.nombre,
    descripcion: tc.descripcion,
    resultado_esperado: tc.resultadoEsperado,
    tipo_lectura: tc.tipoLectura,
    restriccion_resultado: tc.restriccionResultado,
    clasificacion: tc.clasificacion,
    evidencias: tc.evidencias,
    evidencia_imagenes: tc.evidenciaImagenes,
    ip_origen: tc.ipOrigen,
    ip_destino: tc.ipDestino,
    puerto: tc.puerto,
    estado: tc.estado,
    request: tc.request,
    response: tc.response,
    observaciones: tc.observaciones,
    hoja: tc.hoja,
    etiquetas: tc.etiquetas,
  };
}

function defectToApi(d: GtiDefectPayload): Record<string, unknown> {
  return {
    certification_id: d.certificationId,
    test_case_id: d.testCaseId,
    identificador: d.identificador,
    descripcion: d.descripcion,
    pasos_reproducir: d.pasosReproducir,
    fecha_identificacion: d.fechaIdentificacion,
    estado: d.estado,
    clasificacion: d.clasificacion,
    evidencias: d.evidencias,
    version_producto: d.versionProducto,
    responsable_solucion: d.responsableSolucion,
    fecha_solucion: d.fechaSolucion,
    detalle_solucion: d.detalleSolucion,
    etiquetas: d.etiquetas,
  };
}

// Background API sync - with error tracking
interface SyncError {
  type: "cert" | "case" | "defect";
  action: "create" | "update" | "delete";
  id: number;
  error: string;
  timestamp: string;
  payload?: Record<string, unknown>;
}

const pendingSyncs: SyncError[] = [];

function trackSyncError(error: SyncError) {
  pendingSyncs.push(error);
  console.warn(`[Sync Error] ${error.type} ${error.action} (id: ${error.id}): ${error.error}`);
}

function retrySyncs(onComplete: () => void) {
  if (pendingSyncs.length === 0) {
    onComplete();
    return;
  }

  const errors = [...pendingSyncs];
  pendingSyncs.length = 0;

  const promises = errors.map((err) => {
    if (err.type === "cert") {
      if (err.action === "delete") return api.gti.deleteCertification(err.id).catch(() => { pendingSyncs.push(err); });
      if (err.action === "create" && err.payload) return api.gti.createCertification(err.payload).catch(() => { pendingSyncs.push(err); });
      if (err.payload) return api.gti.updateCertification(err.id, err.payload).catch(() => { pendingSyncs.push(err); });
    }
    if (err.type === "case") {
      if (err.action === "delete") return api.gti.deleteTestCase(err.id).catch(() => { pendingSyncs.push(err); });
      if (err.action === "create" && err.payload) return api.gti.createTestCase(err.payload).catch(() => { pendingSyncs.push(err); });
      if (err.payload) return api.gti.updateTestCase(err.id, err.payload).catch(() => { pendingSyncs.push(err); });
    }
    if (err.type === "defect") {
      if (err.action === "delete") return api.gti.deleteDefect(err.id).catch(() => { pendingSyncs.push(err); });
      if (err.action === "create" && err.payload) return api.gti.createDefect(err.payload).catch(() => { pendingSyncs.push(err); });
      if (err.payload) return api.gti.updateDefect(err.id, err.payload).catch(() => { pendingSyncs.push(err); });
    }
    return Promise.resolve();
  });

  Promise.allSettled(promises).then(onComplete);
}

function syncCertToApi(cert: GtiCertification, setError?: (e: SyncError) => void) {
  api.gti.updateCertification(cert.id, certToApi(cert)).catch((err) => {
    const error = { type: "cert" as const, action: "update" as const, id: cert.id, error: err.message, timestamp: new Date().toISOString(), payload: certToApi(cert) };
    trackSyncError(error);
    setError?.(error);
  });
}
function syncNewCertToApi(cert: GtiCertification, setError?: (e: SyncError) => void) {
  api.gti.createCertification(certToApi(cert)).catch((err) => {
    const error = { type: "cert" as const, action: "create" as const, id: cert.id, error: err.message, timestamp: new Date().toISOString(), payload: certToApi(cert) };
    trackSyncError(error);
    setError?.(error);
  });
}
function syncCaseToApi(tc: GtiTestCase, setError?: (e: SyncError) => void) {
  api.gti.updateTestCase(tc.id, caseToApi(tc)).catch((err) => {
    const error = { type: "case" as const, action: "update" as const, id: tc.id, error: err.message, timestamp: new Date().toISOString(), payload: caseToApi(tc) };
    trackSyncError(error);
    setError?.(error);
  });
}
function syncNewCaseToApi(tc: GtiTestCase, setError?: (e: SyncError) => void) {
  api.gti.createTestCase(caseToApi(tc)).catch((err) => {
    const error = { type: "case" as const, action: "create" as const, id: tc.id, error: err.message, timestamp: new Date().toISOString(), payload: caseToApi(tc) };
    trackSyncError(error);
    setError?.(error);
  });
}
function syncDefectToApi(d: GtiDefect, setError?: (e: SyncError) => void) {
  api.gti.updateDefect(d.id, defectToApi(d)).catch((err) => {
    const error = { type: "defect" as const, action: "update" as const, id: d.id, error: err.message, timestamp: new Date().toISOString(), payload: defectToApi(d) };
    trackSyncError(error);
    setError?.(error);
  });
}
function syncNewDefectToApi(d: GtiDefect, setError?: (e: SyncError) => void) {
  api.gti.createDefect(defectToApi(d)).catch((err) => {
    const error = { type: "defect" as const, action: "create" as const, id: d.id, error: err.message, timestamp: new Date().toISOString(), payload: defectToApi(d) };
    trackSyncError(error);
    setError?.(error);
  });
}
function deleteCertFromApi(id: number, setError?: (e: SyncError) => void) {
  api.gti.deleteCertification(id).catch((err) => {
    const error = { type: "cert" as const, action: "delete" as const, id, error: err.message, timestamp: new Date().toISOString() };
    trackSyncError(error);
    setError?.(error);
  });
}
function deleteCaseFromApi(id: number, setError?: (e: SyncError) => void) {
  api.gti.deleteTestCase(id).catch((err) => {
    const error = { type: "case" as const, action: "delete" as const, id, error: err.message, timestamp: new Date().toISOString() };
    trackSyncError(error);
    setError?.(error);
  });
}
function deleteDefectFromApi(id: number, setError?: (e: SyncError) => void) {
  api.gti.deleteDefect(id).catch((err) => {
    const error = { type: "defect" as const, action: "delete" as const, id, error: err.message, timestamp: new Date().toISOString() };
    trackSyncError(error);
    setError?.(error);
  });
}

const ID_COUNTER_KEY = "gti-id-counter";

function getNextId(): number {
  try {
    const raw = localStorage.getItem(ID_COUNTER_KEY);
    const current = raw ? Math.max(JSON.parse(raw), Date.now()) : Date.now();
    const next = current + 1;
    localStorage.setItem(ID_COUNTER_KEY, JSON.stringify(next));
    return next;
  } catch {
    return Date.now();
  }
}

interface GtiState {
  certifications: GtiCertification[];
  testCases: GtiTestCase[];
  defects: GtiDefect[];
  selectedCertId: number | null;
  syncErrors: SyncError[];

  // Certificaciones
  createCertification(data: Omit<GtiCertification, "id" | "createdAt" | "updatedAt">): Promise<GtiCertification>;
  updateCertStatus(id: number, estado: GtiCertificationStatus): Promise<void>;
  updateCert(id: number, data: Partial<GtiCertification>): Promise<void>;
  assignTesters(id: number, testerUserIds: number[]): Promise<void>;
  closeCertification(id: number, data: { outcome: GtiClosureOutcome; observation: string; closedBy?: string }): Promise<void>;
  getCertification(id: number): GtiCertification | undefined;
  getCertsBySpace(spaceId: number): GtiCertification[];
  setSelectedCertId(id: number | null): void;

  // Checklist documentación
  updateDocItem(certId: number, itemId: string, updates: Partial<GtiDocChecklistItem>): Promise<void>;

  // Suspensiones
  addSuspension(certId: number, record: Omit<GtiSuspensionRecord, "id">): Promise<void>;
  resumeCertification(certId: number, resumeType: "fix_puntual" | "release_completo", resumedBy: string): Promise<void>;

  // Lecciones
  addLesson(certId: number, lesson: Omit<GtiLessonLearned, "id">): Promise<void>;

  // Etiquetas
  addLabelToCert(certId: number, label: string): Promise<void>;
  removeLabelFromCert(certId: number, label: string): Promise<void>;
  addLabelToCase(caseId: number, label: string): Promise<void>;
  removeLabelFromCase(caseId: number, label: string): Promise<void>;
  addLabelToDefect(defectId: number, label: string): Promise<void>;
  removeLabelFromDefect(defectId: number, label: string): Promise<void>;

  // Historial de estado
  getStatusHistory(certId: number): GtiStatusChange[];

  // Casos de prueba
  createTestCase(data: Omit<GtiTestCase, "id" | "createdAt" | "updatedAt">): Promise<GtiTestCase>;
  updateTestCase(id: number, data: Partial<GtiTestCase>): Promise<void>;
  updateTestCaseStatus(id: number, estado: GtiTestCaseStatus): Promise<void>;
  deleteTestCase(id: number): Promise<void>;
  getTestCasesByCert(certId: number): GtiTestCase[];
  importTestCases(certId: number, casos: Omit<GtiTestCase, "id" | "createdAt" | "updatedAt">[]): Promise<GtiTestCase[]>;

  // Defectos
  createDefect(data: Omit<GtiDefect, "id" | "createdAt" | "updatedAt">): Promise<GtiDefect>;
  updateDefectStatus(id: number, estado: GtiDefectStatus): Promise<void>;
  updateDefect(id: number, data: Partial<GtiDefect>): Promise<void>;
  getDefectsByCert(certId: number): GtiDefect[];
  getDefectsByTestCase(caseId: number): GtiDefect[];

  // Dashboard
  getDashboardKPI(): GtiDashboardKPI;

  // Reset
  resetAll(): void;

  // API sync
  loadFromApi(): Promise<void>;
  migrateToApi(): Promise<{ certifications: number; testCases: number; defects: number }>;
  retrySync(): Promise<void>;
  clearSyncErrors(): void;
}

export const useGtiStore = create<GtiState>((set, get) => ({
  certifications: [],
  testCases: [],
  defects: [],
  selectedCertId: null,
  syncErrors: [],

  // ─── Certificaciones ─────────────────────────────────────────────

  async createCertification(data) {
    const cert = await api.gti.createCertification(certToApi(data));
    set((s) => ({ certifications: migrateCertFields([...s.certifications, cert]) }));
    return cert;
  },

  async updateCertStatus(id, estado) {
    const cert = get().certifications.find((c) => c.id === id);
    if (!cert) return;
    const statusChange: GtiStatusChange = {
      id: getNextId(),
      fromStatus: cert.estado || "",
      toStatus: estado,
      changedAt: new Date().toISOString(),
      changedBy: "usuario",
    };
    const updated = await api.gti.updateCertification(id, certToApi({
      estado,
      historialEstado: [...(cert.historialEstado || []), statusChange],
    }));
    set((s) => ({
      certifications: migrateCertFields(s.certifications.map((c) => (c.id === id ? updated : c))),
    }));
  },

  async updateCert(id, data) {
    const updated = await api.gti.updateCertification(id, certToApi(data));
    set((s) => ({
      certifications: migrateCertFields(s.certifications.map((c) => (c.id === id ? updated : c))),
    }));
  },

  async assignTesters(id, testerUserIds) {
    const updated = await api.gti.assignTesters(id, testerUserIds);
    set((s) => ({
      certifications: migrateCertFields(s.certifications.map((c) => (c.id === id ? updated : c))),
    }));
  },

  async closeCertification(id, data) {
    const updated = await api.gti.closeCertification(id, data);
    set((s) => ({
      certifications: migrateCertFields(s.certifications.map((c) => (c.id === id ? updated : c))),
    }));
  },

  getCertification(id) {
    return get().certifications.find((c) => c.id === id);
  },

  getCertsBySpace(spaceId) {
    return get().certifications.filter((c) => c.space_id === spaceId);
  },

  setSelectedCertId(id) {
    set({ selectedCertId: id });
  },

  // ─── Checklist ───────────────────────────────────────────────────

  async updateDocItem(certId, itemId, updates) {
    const cert = get().certifications.find((c) => c.id === certId);
    if (!cert) return;
    await get().updateCert(certId, {
      documentacion: (cert.documentacion || []).map((item) =>
        item.id === itemId ? { ...item, ...updates } : item
      ),
    });
  },

  // ─── Suspensiones ────────────────────────────────────────────────

  async addSuspension(certId, record) {
    const cert = get().certifications.find((c) => c.id === certId);
    if (!cert) return;
    const previousState = cert.estado;
    const suspensionRecord = { ...record, id: getNextId(), previousState };
    const historial = [...(cert.historialEstado || []), {
      id: getNextId(),
      fromStatus: cert.estado,
      toStatus: "suspendida" as GtiCertificationStatus,
      changedAt: new Date().toISOString(),
      changedBy: record.suspendedBy || "Sistema",
      reason: `${record.causeLabel}: ${record.detail}`,
    }];
    await get().updateCert(certId, {
      estado: "suspendida" as GtiCertificationStatus,
      suspensiones: [...(cert.suspensiones || []), suspensionRecord],
      historialEstado: historial,
    });
  },

  async resumeCertification(certId, resumeType, resumedBy) {
    const cert = get().certifications.find((c) => c.id === certId);
    if (!cert) return;
    const suspensions = cert.suspensiones || [];
    const lastSuspension = suspensions[suspensions.length - 1];
    if (!lastSuspension) return;

    const updatedSuspensiones = suspensions.map((s, i) =>
      i === suspensions.length - 1
        ? { ...s, resumeType, resumedAt: new Date().toISOString(), resumedBy }
        : s
    );

    const now = new Date().toISOString();
    const historial = [...(cert.historialEstado || [])];

    if (resumeType === "release_completo") {
      const { testCases } = get();
      const certCases = testCases.filter((tc) => tc.certificationId === certId);

      historial.push({
        id: getNextId(),
        fromStatus: cert.estado,
        toStatus: "nueva_solicitud" as GtiCertificationStatus,
        changedAt: now,
        changedBy: resumedBy,
        reason: `Reanudado con release completo. Todos los casos de prueba se reinician.`,
      });

      await get().updateCert(certId, {
        estado: "nueva_solicitud" as GtiCertificationStatus,
        suspensiones: updatedSuspensiones,
        historialEstado: historial,
      });

      for (const tc of certCases) {
        await get().updateTestCase(tc.id, {
          estado: "nuevo" as any,
          request: "",
          response: "",
          evidenciaImagenes: [],
          observaciones: "",
        });
      }
    } else {
      const previousState = (lastSuspension.previousState || "pendiente_cierre") as GtiCertificationStatus;

      historial.push({
        id: getNextId(),
        fromStatus: cert.estado,
        toStatus: previousState as GtiCertificationStatus,
        changedAt: now,
        changedBy: resumedBy,
        reason: "Reanudado con fix puntual.",
      });

      await get().updateCert(certId, {
        estado: previousState,
        suspensiones: updatedSuspensiones,
        historialEstado: historial,
      });
    }
  },

  // ─── Lecciones ──────────────────────────────────────────────────

  async addLesson(certId, lesson) {
    const newLesson: GtiLessonLearned = { ...lesson, id: getNextId() };
    const cert = get().certifications.find((c) => c.id === certId);
    if (!cert) return;
    await get().updateCert(certId, {
      leccionesAprendidas: [...(cert.leccionesAprendidas || []), newLesson],
    });
  },

  // ─── Historial de estado ─────────────────────────────────────────

  getStatusHistory(certId) {
    const cert = get().certifications.find((c) => c.id === certId);
    return cert?.historialEstado || [];
  },

  // ─── Etiquetas ───────────────────────────────────────────────────

  async addLabelToCert(certId, label) {
    const cert = get().certifications.find((c) => c.id === certId);
    if (!cert || (cert.etiquetas || []).includes(label)) return;
    await get().updateCert(certId, { etiquetas: [...(cert.etiquetas || []), label] });
  },

  async removeLabelFromCert(certId, label) {
    const cert = get().certifications.find((c) => c.id === certId);
    if (!cert) return;
    await get().updateCert(certId, { etiquetas: (cert.etiquetas || []).filter((l) => l !== label) });
  },

  async addLabelToCase(caseId, label) {
    const testCase = get().testCases.find((tc) => tc.id === caseId);
    if (!testCase || (testCase.etiquetas || []).includes(label)) return;
    await get().updateTestCase(caseId, { etiquetas: [...(testCase.etiquetas || []), label] });
  },

  async removeLabelFromCase(caseId, label) {
    const testCase = get().testCases.find((tc) => tc.id === caseId);
    if (!testCase) return;
    await get().updateTestCase(caseId, { etiquetas: (testCase.etiquetas || []).filter((l) => l !== label) });
  },

  async addLabelToDefect(defectId, label) {
    const defect = get().defects.find((d) => d.id === defectId);
    if (!defect || (defect.etiquetas || []).includes(label)) return;
    await get().updateDefect(defectId, { etiquetas: [...(defect.etiquetas || []), label] });
  },

  async removeLabelFromDefect(defectId, label) {
    const defect = get().defects.find((d) => d.id === defectId);
    if (!defect) return;
    await get().updateDefect(defectId, { etiquetas: (defect.etiquetas || []).filter((l) => l !== label) });
  },

  // ─── Casos de Prueba ────────────────────────────────────────────

  async createTestCase(data) {
    const testCase = await api.gti.createTestCase(caseToApi(data));
    set((s) => ({ testCases: migrateCaseFields([...s.testCases, testCase]) }));
    return testCase;
  },

  async updateTestCase(id, data) {
    const updated = await api.gti.updateTestCase(id, caseToApi(data));
    set((s) => ({
      testCases: migrateCaseFields(s.testCases.map((tc) => (tc.id === id ? updated : tc))),
    }));
  },

  async updateTestCaseStatus(id, estado) {
    await get().updateTestCase(id, { estado });
  },

  async deleteTestCase(id) {
    await api.gti.deleteTestCase(id);
    set((s) => ({ testCases: s.testCases.filter((tc) => tc.id !== id) }));
  },

  getTestCasesByCert(certId) {
    return get().testCases.filter((tc) => tc.certificationId === certId);
  },

  async importTestCases(_certId, casos) {
    const nuevos = await Promise.all(casos.map((caso) => api.gti.createTestCase(caseToApi(caso))));
    set((s) => ({ testCases: migrateCaseFields([...s.testCases, ...nuevos]) }));
    return nuevos;
  },

  // ─── Defectos ───────────────────────────────────────────────────

  async createDefect(data) {
    const defect = await api.gti.createDefect(defectToApi(data));
    set((s) => ({ defects: migrateDefectFields([...s.defects, defect]) }));
    return defect;
  },

  async updateDefectStatus(id, estado) {
    await get().updateDefect(id, { estado });
  },

  async updateDefect(id, data) {
    const updated = await api.gti.updateDefect(id, defectToApi(data));
    set((s) => ({
      defects: migrateDefectFields(s.defects.map((d) => (d.id === id ? updated : d))),
    }));
  },

  getDefectsByCert(certId) {
    return get().defects.filter((d) => d.certificationId === certId);
  },

  getDefectsByTestCase(caseId) {
    return get().defects.filter((d) => d.testCaseId === caseId);
  },

  // ─── Dashboard ─────────────────────────────────────────────────

  getDashboardKPI() {
    const { certifications, testCases, defects } = get();
    const certEstados: Record<string, number> = {};
    for (const c of certifications) {
      certEstados[c.estado] = (certEstados[c.estado] || 0) + 1;
    }
    const casosEstados: Record<string, number> = {};
    for (const tc of testCases) {
      casosEstados[tc.estado] = (casosEstados[tc.estado] || 0) + 1;
    }
    const defectosClasif: Record<string, number> = {};
    for (const d of defects) {
      defectosClasif[d.clasificacion] = (defectosClasif[d.clasificacion] || 0) + 1;
    }

    const defectosPendientes = defects.filter((d) => d.estado !== "cerrado" && d.estado !== "resuelto").length;

    // Avance por tester
    const testerMap: Record<string, { total: number; completados: number }> = {};
    for (const cert of certifications) {
      if (!testerMap[cert.testerQA]) {
        testerMap[cert.testerQA] = { total: 0, completados: 0 };
      }
      testerMap[cert.testerQA].total++;
      const tc = testCases.filter((tc) => tc.certificationId === cert.id);
      const completados = tc.filter((t) => t.estado === "completo" || t.estado === "cerrado_con_observacion").length;
      testerMap[cert.testerQA].completados += completados;
    }
    const avancePorTester = Object.entries(testerMap).map(([tester, data]) => ({
      tester,
      total: data.total,
      completados: data.completados,
      porcentaje: data.total > 0 ? Math.round((data.completados / data.total) * 100) : 0,
    }));

    const casosCompletos = testCases.filter((tc) => tc.estado === "completo" || tc.estado === "no_aplica").length;
    const certificadas = certifications.filter((c) => c.estado === "certificada").length;

    return {
      totalCertificaciones: certifications.length,
      certificacionesPorEstado: certEstados,
      certificacionesEnPlazo: certificadas,
      porcentajeEnPlazo: certifications.length > 0 ? Math.round((certificadas / certifications.length) * 100) : 0,
      totalCasos: testCases.length,
      casosPorEstado: casosEstados,
      totalDefectos: defects.length,
      defectosPorClasificacion: defectosClasif,
      defectosPendientes,
      porcentajeDefectosPendientes: defects.length > 0 ? Math.round((defectosPendientes / defects.length) * 100) : 0,
      casosCompletos,
      avancePorTester,
    };
  },

  // ─── Reset ──────────────────────────────────────────────────────

  resetAll() {
    set({ certifications: [], testCases: [], defects: [] });
  },

  // ─── API Sync ────────────────────────────────────────────────────

  loadFromApi: async () => {
    try {
      const [certs, cases, defs] = await Promise.all([
        api.gti.getCertifications(),
        api.gti.getTestCases(),
        api.gti.getDefects(),
      ]);
      set({
        certifications: migrateCertFields(certs),
        testCases: migrateCaseFields(cases),
        defects: migrateDefectFields(defs),
      });
    } catch {
      set({ certifications: [], testCases: [], defects: [] });
    }
  },

  migrateToApi: async () => {
    const { certifications, testCases, defects } = get();
    const result = await api.gti.migrate({ certifications, testCases, defects });
    return result;
  },

  retrySync: async () => {
    return new Promise<void>((resolve) => {
      retrySyncs(() => {
        set({ syncErrors: [...pendingSyncs] });
        resolve();
      });
    });
  },

  clearSyncErrors: () => {
    pendingSyncs.length = 0;
    set({ syncErrors: [] });
  },
}));
