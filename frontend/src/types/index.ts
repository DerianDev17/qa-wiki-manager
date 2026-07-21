export type SpaceStatus = "active" | "archived" | "in_review";

export interface Space {
  id: number;
  key: string;
  name: string;
  description: string | null;
  icon: string;
  color: string;
  is_public: boolean;
  status: SpaceStatus;
  owner_id: number | null;
  owner_name: string | null;
  start_date: string | null;
  end_date: string | null;
  tags: string[];
  banner_url: string | null;
  created_at: string;
  updated_at: string;
}

export interface Page {
  id: number;
  space_id: number;
  parent_id: number | null;
  title: string;
  content: string | null;
  slug: string;
  position: number;
  is_archived: boolean;
  created_at: string;
  updated_at: string;
}

export interface PageTree extends Page {
  children: PageTree[];
}

export interface PageVersion {
  id: number;
  page_id: number;
  version: number;
  title: string;
  content: string | null;
  change_note: string | null;
  created_at: string;
}

export interface PageComment {
  id: number;
  page_id: number;
  parent_id: number | null;
  content: string;
  author_name: string | null;
  created_at: string;
}

export interface Certification {
  id: number;
  space_id: number | null;
  name: string;
  environment: string;
  version: string;
  terminal_type: string;
  responsible: string;
  description: string | null;
  created_at: string;
  updated_at: string;
  total_cases?: number;
  approved_cases?: number;
  pending_cases?: number;
  in_progress_cases?: number;
  rejected_cases?: number;
}

export interface TestCase {
  id: number;
  certification_id: number;
  case_number: string;
  prefix: string;
  sheet_name: string | null;
  status: TestCaseStatus;
  case_name: string | null;
  req_xml: string | null;
  resp_xml: string | null;
  observations: string | null;
  created_at: string;
  updated_at: string;
}

export type TestCaseStatus = "pending" | "in_progress" | "approved" | "rejected" | "blocked";

export interface TestCaseCreate {
  certification_id: number;
  prefix: string;
  case_number: string;
}

export interface TestCaseUpdate {
  case_number?: string;
  prefix?: string;
  status?: TestCaseStatus;
  req_xml?: string | null;
  resp_xml?: string | null;
  observations?: string | null;
}

export interface Evidence {
  id: number;
  test_case_id: number;
  file_path: string;
  file_name: string;
  file_type: string | null;
  notes: string | null;
  created_at: string;
}

export interface CaseStats {
  total: number;
  pending: number;
  in_progress: number;
  approved: number;
  rejected: number;
  blocked: number;
  approval_rate: number;
}

export interface DashboardStats {
  total_spaces: number;
  total_pages: number;
  total_certifications: number;
  total_test_cases: number;
  approved_cases: number;
  pending_cases: number;
  approval_rate: number;
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface ApiError {
  detail: string;
  error_id?: string;
}

export interface PageCreate {
  space_id: number;
  parent_id?: number;
  title: string;
  content?: string;
  position?: number;
}

export interface PageUpdate {
  title?: string;
  content?: string;
  parent_id?: number;
  position?: number;
  is_archived?: boolean;
}

export interface SpaceCreate {
  key: string;
  name: string;
  description?: string;
  icon?: string;
  color?: string;
  is_public?: boolean;
  status?: SpaceStatus;
  owner_id?: number;
  start_date?: string;
  end_date?: string;
  tags?: string[];
}

export interface SpaceUpdate {
  name?: string;
  description?: string;
  icon?: string;
  color?: string;
  is_public?: boolean;
  status?: SpaceStatus;
  owner_id?: number;
  start_date?: string;
  end_date?: string;
  tags?: string[];
  banner_url?: string;
}

export interface CertificationCreate {
  space_id?: number;
  name: string;
  version?: string;
  environment?: string;
  terminal_type?: string;
  responsible?: string;
  description?: string;
}

export interface CertificationUpdate {
  name?: string;
  version?: string;
  environment?: string;
  terminal_type?: string;
  responsible?: string;
  description?: string;
}

export type TaskStatus = "pending" | "in_progress" | "completed";
export type TaskPriority = "low" | "medium" | "high";

// ─── GTI-CPP-PRO Tipos ────────────────────────────────────────────

export type GtiCertificationType =
  | "requerimiento_interno"
  | "solicitud_entidad"
  | "mantenimiento_preventivo"
  | "seguimiento_defectos";

export type GtiCertificationStatus =
  | "nueva_solicitud"
  | "validando_ambiente_qa"
  | "ambiente_no_disponible"
  | "validando_documentacion"
  | "documentacion_incompleta"
  | "pendiente_asignacion_qa"
  | "tester_qa_asignado"
  | "plan_pruebas_elaboracion"
  | "plan_pruebas_revision"
  | "plan_pruebas_aprobado"
  | "guion_pruebas_elaboracion"
  | "guion_pruebas_validacion_funcional"
  | "guion_pruebas_aprobado"
  | "pendiente_autorizacion_paso_ambiente"
  | "autorizado_para_qa"
  | "despliegue_en_qa"
  | "validacion_seguridad"
  | "ejecucion_pruebas"
  | "suspendida"
  | "con_defectos"
  | "en_re_testing"
  | "pendiente_cierre"
  | "informe_elaboracion"
  | "informe_revision"
  | "certificada"
  | "no_certificada"
  | "cerrada";

export type GtiRole =
  | "administrador_qa"
  | "tester_qa"
  | "responsable_funcional"
  | "solicitante"
  | "seguridad_informacion"
  | "gerente_produccion"
  | "administrador_app";

export type GtiTestCaseStatus =
  | "nuevo"
  | "en_proceso"
  | "pendiente"
  | "fallido"
  | "completo"
  | "no_aplica"
  | "re_testing"
  | "cerrado_con_observacion";

export type GtiDefectStatus =
  | "nuevo"
  | "en_revision"
  | "pendiente"
  | "resuelto"
  | "cerrado";

export type GtiDefectClassification = "alto" | "medio" | "bajo";

export type GtiDocChecklistItemId =
  | "requerimiento_funcional"
  | "diseno_tecnico"
  | "diagrama_solucion"
  | "diagrama_implementacion"
  | "diagrama_flujo_datos"
  | "apis_endpoints"
  | "catalogo_errores"
  | "configuraciones_qa"
  | "informe_test"
  | "release_note"
  | "version_software"
  | "ambiente_qa_disponible"
  | "datos_prueba_disponibles";

export interface GtiDocChecklistItem {
  id: GtiDocChecklistItemId;
  label: string;
  completed: boolean;
  optional: boolean;
  justificacion: string;
  completedBy?: string;
  completedAt?: string;
}

export interface GtiSuspensionRecord {
  id: number;
  date: string;
  cause:
    | "ambiente_qa_inestable"
    | "problema_critico"
    | "discrepancia_requerimiento"
    | "cambio_no_previsto"
    | "error_bloqueante_version";
  causeLabel: string;
  detail: string;
  suspendedBy: string;
  previousState?: string;
  resumeType?: "fix_puntual" | "release_completo";
  resumedAt?: string;
  resumedBy?: string;
}

export interface GtiStatusChange {
  id: number;
  fromStatus: string;
  toStatus: string;
  changedAt: string;
  changedBy: string;
  reason?: string;
}

export const GTI_LABEL_OPTIONS = [
  "VCAS",
  "QA",
  "Certificacion",
  "Produccion",
  "Regresion",
  "Automatizacion",
  "Urgente",
  "Bloqueante",
  "Pendiente ambiente",
  "Requiere informacion",
  "Escalado",
  "En revision",
] as const;

export type GtiLabel = (typeof GTI_LABEL_OPTIONS)[number];

export interface GtiCertification {
  id: number;
  space_id?: number | null;
  codigoRequerimiento: string;
  nombre: string;
  tipo: GtiCertificationType;
  solicitante: string;
  responsableFuncional: string;
  administradorQA: string;
  testerQA: string;
  testerQaId?: number | null;
  testerQaIds?: number[];
  estado: GtiCertificationStatus;
  prioridad: TaskPriority;
  fechaSolicitud: string;
  fechaPlanInicio: string;
  fechaPlanFin: string;
  fechaRealInicio?: string;
  fechaRealFin?: string;
  descripcion: string;
  documentacion: GtiDocChecklistItem[];
  suspensiones: GtiSuspensionRecord[];
  leccionesAprendidas: GtiLessonLearned[];
  historialEstado: GtiStatusChange[];
  etiquetas: string[];
  testerQaList?: string[];
  createdAt: string;
  updatedAt: string;
}

export interface GtiAssignableTester {
  id: number;
  username: string;
  nombre: string;
  email: string;
  rol: GtiRole;
  isSelf: boolean;
}

export interface GtiLessonLearned {
  id: number;
  date: string;
  category: string;
  description: string;
  impact: string;
  recommendation: string;
  author: string;
}

export interface GtiTestCase {
  id: number;
  certificationId: number;
  identificador: string; // CPXXXXXX-#
  tipoPrueba: string;
  origenTransaccion: string;
  preRequisitos: string;
  nombre: string;
  descripcion: string;
  resultadoEsperado: string;
  tipoLectura: string;
  restriccionResultado: string;
  clasificacion: "obligatorio" | "deseable";
  estado: GtiTestCaseStatus;
  evidencias: string[];
  request?: string;
  response?: string;
  observaciones?: string;
  evidenciaImagenes?: string[];
  fechaEjecucion?: string;
  ipOrigen: string;
  ipDestino: string;
  puerto: string;
  porcentajeAvance?: string;
  hoja?: string;
  etiquetas: string[];
  createdAt: string;
  updatedAt: string;
  importedFrom?: string; // nombre archivo Excel
}

export interface GtiDefect {
  id: number;
  certificationId: number;
  testCaseId?: number;
  identificador: string; // BUG-XXXXX-###
  fechaIdentificacion: string;
  descripcion: string;
  pasosReproducir: string;
  estado: GtiDefectStatus;
  clasificacion: GtiDefectClassification;
  evidencias: string[];
  versionProducto: string;
  responsableSolucion: string;
  fechaSolucion?: string;
  detalleSolucion?: string;
  etiquetas: string[];
  createdAt: string;
  updatedAt: string;
}

export interface GtiExcelImportColumn {
  sheet: string;
  columnIndex: number;
  header: string;
  matchedField: string | null;
}

export interface GtiExcelImportRow {
  rowIndex: number;
  hoja: string;
  data: Record<string, string>;
  errors: string[];
  valid: boolean;
}

export interface GtiDashboardKPI {
  totalCertificaciones: number;
  certificacionesPorEstado: Record<string, number>;
  certificacionesEnPlazo: number;
  porcentajeEnPlazo: number;
  totalCasos: number;
  casosPorEstado: Record<string, number>;
  totalDefectos: number;
  defectosPorClasificacion: Record<string, number>;
  defectosPendientes: number;
  porcentajeDefectosPendientes: number;
  casosCompletos: number;
  avancePorTester: { tester: string; total: number; completados: number; porcentaje: number }[];
}

export interface GtiFOR1 {
  codigo: string;
  proyecto: string;
  certificacion: string;
  responsable: string;
  fecha: string;
  version: string;
  alcance: string;
  estrategia: string;
  criteriosEntrada: string;
  criteriosSalida: string;
  recursos: string;
  cronograma: string;
  riesgos: string;
}

export interface GtiFOR2 {
  codigo: string;
  certificacion: string;
  tester: string;
  fecha: string;
  casos: GtiTestCase[];
  resultados: { identificador: string; estado: string; observaciones: string }[];
}

export interface GtiFOR3 {
  codigo: string;
  certificacion: string;
  responsable: string;
  fecha: string;
  resumen: string;
  resultado: "certificada" | "no_certificada";
  observaciones: string;
  casosTotales: number;
  casosAprobados: number;
  casosFallidos: number;
  defectosAltos: number;
  defectosMedios: number;
  defectosBajos: number;
}

export interface GtiFOR4 {
  codigo: string;
  certificacion: string;
  fecha: string;
  defectos: GtiDefect[];
  resumen: { alto: number; medio: number; bajo: number; total: number };
}

export interface GtiFOR5 {
  codigo: string;
  certificacion: string;
  fecha: string;
  lecciones: GtiLessonLearned[];
}

export interface AuthUser {
  id: number;
  username: string;
  email?: string;
  nombre: string;
  rol: GtiRole;
  activo?: boolean;
  super_admin?: boolean;
  avatar?: string;
  created_at?: string;
}

export interface Task {
  id: number;
  certification_id: number;
  title: string;
  description: string | null;
  status: TaskStatus;
  priority: TaskPriority;
  due_date: string | null;
  created_at: string;
  updated_at: string;
}

export interface TaskCreate {
  certification_id: number;
  title: string;
  description?: string;
  status?: TaskStatus;
  priority?: TaskPriority;
  due_date?: string;
}

export interface TaskUpdate {
  title?: string;
  description?: string;
  status?: TaskStatus;
  priority?: TaskPriority;
  due_date?: string;
}

export interface TaskStats {
  total: number;
  pending: number;
  in_progress: number;
  completed: number;
}

export interface ImportExcelResponse {
  created: number;
  sheets: string[];
  message: string;
}

export interface ColumnAnalysis {
  sheet: string;
  column_index: number;
  header: string;
  matched_field: string | null;
  sample_values: string[];
}

export interface ExcelTemplate {
  id: number;
  name: string;
  description: string | null;
  form_type: string;
  file_path: string;
  token_mapping: string | null;
  created_at: string;
}

export interface For2ExportResponse {
  file_path: string;
  filename: string;
  message: string;
}

export interface ConvertUploadResponse {
  success: string[];
  errors: string[];
  message: string;
  download_urls: string[];
}

export interface DocxFileInfo {
  filename: string;
  path: string;
  size: number;
}

export interface CertificationSummary {
  id: number;
  name: string;
  environment: string;
  version: string;
  total_cases: number;
  approved_cases: number;
  pending_cases: number;
  in_progress_cases: number;
  rejected_cases: number;
}

export interface TaskSummary {
  id: number;
  title: string;
  description: string | null;
  status: string;
  priority: string;
  certification_name: string;
  certification_id: number;
}

export interface SpaceDashboard {
  total_certifications: number;
  total_test_cases: number;
  approved_cases: number;
  pending_cases: number;
  approval_rate: number;
  certifications: CertificationSummary[];
  recent_tasks: TaskSummary[];
}

export interface SpaceMember {
  id: number;
  space_id: number;
  user_name: string;
  user_role: string;
  added_by?: string;
  created_at?: string;
}

export interface SpaceActivity {
  id: number;
  space_id: number;
  user_name: string;
  action: string;
  target_type?: string;
  target_id?: number;
  description?: string;
  created_at: string;
}
export interface TimeEntry {
  id: number;
  gti_certification_id: number | null;
  description: string | null;
  start_time: string;
  end_time: string | null;
  duration_seconds: number | null;
  is_running: boolean;
  user: string;
  created_at: string;
  updated_at: string;
  gti_certification_name: string | null;
}

export interface TimerStart {
  gti_certification_id?: number;
  description?: string;
}

export interface ManualTimeEntry {
  gti_certification_id?: number;
  description?: string;
  start_time: string;
  end_time: string;
  duration_seconds?: number;
  user?: string;
}

export interface TimeEntryUpdate {
  gti_certification_id?: number | null;
  description?: string;
  start_time?: string;
  end_time?: string;
  duration_seconds?: number;
}

export interface TimeBucket {
  id: number;
  name: string;
  total_seconds: number;
}

export interface TimeReport {
  total_seconds: number;
  entries_count: number;
  by_certification: TimeBucket[];
  by_user: TimeBucket[];
  by_date: TimeBucket[];
}

export interface GtiDocumentationCertification {
  id: number;
  codigoRequerimiento: string;
  nombre: string;
  estado: GtiCertificationStatus;
  testerQA: string;
  responsable: string;
  fechaInicio: string;
  fechaFin: string;
  totalCases: number;
}

export interface GtiDocumentationEvidenceFile {
  name: string;
  path: string;
  suffix: string;
  is_image: boolean;
  size: number;
}

export interface GtiDocumentationCasePreview {
  test_case_id: number;
  identificador: string;
  nombre: string;
  estado: GtiTestCaseStatus;
  has_request: boolean;
  has_response: boolean;
  has_observations: boolean;
  has_evidence: boolean;
  registered_evidence: string[];
  evidence_files: GtiDocumentationEvidenceFile[];
}

export interface GtiDocumentationSummary {
  total_cases: number;
  cases_with_request: number;
  cases_with_response: number;
  cases_with_evidence: number;
  cases_missing_evidence: number;
  generated?: number;
  errors?: number;
}

export interface GtiDocumentationPreview {
  certification: GtiDocumentationCertification;
  evidence_root: string;
  summary: GtiDocumentationSummary;
  cases: GtiDocumentationCasePreview[];
}

export interface GtiDocumentationGeneratedFile {
  test_case_id: number;
  identificador: string;
  filename: string;
  path: string;
  hoja?: string | null;
  download_url: string;
}

export interface GtiDocumentationGenerateResponse {
  certification: GtiDocumentationCertification;
  summary: GtiDocumentationSummary;
  files: GtiDocumentationGeneratedFile[];
  zip_file: { filename: string; path: string; download_url: string } | null;
  errors: { test_case_id: number; identificador: string; message: string }[];
}

export interface ChatMessage {
  id: number;
  conversation_id: number;
  role: "user" | "assistant";
  content: string;
  context_label: string | null;
  supported: boolean | null;
  created_at: string;
}

export interface ChatConversationSummary {
  id: number;
  title: string;
  created_at: string;
  updated_at: string;
}

export interface ChatConversation extends ChatConversationSummary {
  messages: ChatMessage[];
}

export interface ChatMessageCreate {
  role: "user" | "assistant";
  content: string;
  context_label?: string;
  supported?: boolean;
}


