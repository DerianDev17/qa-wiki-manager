import type {
  Space,
  Page,
  PageTree,
  PageVersion,
  PageComment,
  Certification,
  TestCase,
  CaseStats,
  DashboardStats,
  SpaceCreate,
  SpaceUpdate,
  PageCreate,
  PageUpdate,
  CertificationCreate,
  CertificationUpdate,
  TestCaseCreate,
  TestCaseUpdate,
  Task,
  TaskCreate,
  TaskUpdate,
  TaskStats,
  ImportExcelResponse,
  ColumnAnalysis,
  SpaceDashboard,
  TimeEntry,
  TimeEntryUpdate,
  TimerStart,
  ManualTimeEntry,
  TimeReport,
  TimeBucket,
  GtiCertification,
  GtiTestCase,
  GtiDefect,
  GtiDocumentationCertification,
  GtiDocumentationGenerateResponse,
  GtiDocumentationPreview,
  GtiAssignableTester,
  SpaceMember,
  SpaceActivity,
  ChatConversation,
  ChatConversationSummary,
  ChatMessage,
  ChatMessageCreate,
} from "@/types";
import type { GtiClosureOutcome, GtiClosureReadiness } from "@/utils/certificationClosure";
import { getRealtimeClientId } from "@/services/realtime";

const API_BASE = "/api";

const API_KEY_STORAGE_KEY = "qa-wiki-api-key";
const TOKEN_KEY = "gti-auth-token";

export function setApiKey(key: string): void {
  localStorage.setItem(API_KEY_STORAGE_KEY, key);
}

export function getApiKey(): string | null {
  try {
    return localStorage.getItem(API_KEY_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function clearApiKey(): void {
  localStorage.removeItem(API_KEY_STORAGE_KEY);
}

export function getToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

async function request<T>(
  endpoint: string,
  options?: RequestInit
): Promise<T> {
  const url = `${API_BASE}${endpoint}`;
  const apiKey = getApiKey();
  const token = getToken();

  const headers: Headers = new Headers({
    "Content-Type": "application/json",
    "X-Realtime-Client-ID": getRealtimeClientId(),
  });
  if (apiKey) headers.set("X-API-Key", apiKey);
  if (token) headers.set("Authorization", `Bearer ${token}`);

  if (options?.headers) {
    const existingHeaders = options.headers as Record<string, string>;
    for (const [key, value] of Object.entries(existingHeaders)) {
      headers.set(key, value);
    }
  }

  const response = await fetch(url, {
    headers,
    ...options,
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    if (response.status === 401) {
      throw new Error("Autenticación requerida. Configure su API key.");
    }
    if (response.status === 403) {
      throw new Error("Acceso denegado. API key inválida o sin permisos.");
    }
    if (response.status >= 500) {
      throw new Error("Error interno del servidor. Intente nuevamente.");
    }
    throw new Error(error.detail || `HTTP ${response.status}`);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return response.json();
}

export interface DownloadedFile {
  blob: Blob;
  filename: string;
}

async function downloadFile(endpoint: string, fallbackFilename: string): Promise<DownloadedFile> {
  const apiKey = getApiKey();
  const token = getToken();
  const headers = new Headers();
  if (apiKey) headers.set("X-API-Key", apiKey);
  if (token) headers.set("Authorization", `Bearer ${token}`);

  const response = await fetch(`${API_BASE}${endpoint}`, { headers });
  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new Error(error.detail || `No se pudo descargar el expediente (HTTP ${response.status}).`);
  }

  const disposition = response.headers.get("Content-Disposition") || "";
  const encodedMatch = disposition.match(/filename\*=UTF-8''([^;]+)/i);
  const plainMatch = disposition.match(/filename="?([^";]+)"?/i);
  const filename = encodedMatch
    ? decodeURIComponent(encodedMatch[1])
    : plainMatch?.[1] || fallbackFilename;

  return { blob: await response.blob(), filename };
}

export interface BatchCreateResponse {
  created: number;
  prefix: string;
  start_index: number;
  end_index: number;
  message: string;
}

export const api = {
  chat: {
    getConversations: (limit = 50) =>
      request<ChatConversationSummary[]>(`/chat/conversations?limit=${limit}`),
    getConversation: (id: number) =>
      request<ChatConversation>(`/chat/conversations/${id}`),
    createConversation: (data: { title?: string } = {}) =>
      request<ChatConversation>("/chat/conversations", {
        method: "POST",
        body: JSON.stringify(data),
      }),
    addMessage: (conversationId: number, data: ChatMessageCreate) =>
      request<ChatMessage>(`/chat/conversations/${conversationId}/messages`, {
        method: "POST",
        body: JSON.stringify(data),
      }),
    deleteConversation: (id: number) =>
      request<void>(`/chat/conversations/${id}`, { method: "DELETE" }),
  },

  dashboard: {
    getStats: () => request<DashboardStats>("/dashboard/stats"),
    getRecentActivity: () => request<{
      recent_certifications: Certification[];
      recent_pages: Page[];
    }>("/dashboard/recent-activity"),

    getSpaceStats: (spaceId: number) => request<SpaceDashboard>(`/dashboard/space/${spaceId}`),
  },

  spaces: {
    getAll: () => request<Space[]>("/spaces/"),
    getById: (id: number) => request<Space>(`/spaces/${id}`),
    create: (data: SpaceCreate) => request<Space>("/spaces/", {
      method: "POST",
      body: JSON.stringify(data),
    }),
    update: (id: number, data: SpaceUpdate) => request<Space>(`/spaces/${id}`, {
      method: "PUT",
      body: JSON.stringify(data),
    }),
    delete: (id: number) => request<void>(`/spaces/${id}`, {
      method: "DELETE",
    }),
    bulkDelete: (ids: number[]) => request<{deleted: number; not_found: number[]}>("/spaces/bulk-delete", {
      method: "POST",
      body: JSON.stringify({ ids }),
    }),

    getMembers: (spaceId: number) => request<SpaceMember[]>(`/spaces/${spaceId}/members`),
    addMember: (spaceId: number, data: { user_name: string; user_role: string }) =>
      request<SpaceMember>(`/spaces/${spaceId}/members`, { method: "POST", body: JSON.stringify(data) }),
    removeMember: (spaceId: number, memberId: number) =>
      request<void>(`/spaces/${spaceId}/members/${memberId}`, { method: "DELETE" }),
    getDerivedMembers: (spaceId: number) =>
      request<{ user_name: string; user_role: string }[]>(`/spaces/${spaceId}/derived-members`),
    getActivities: (spaceId: number, limit = 50) =>
      request<SpaceActivity[]>(`/spaces/${spaceId}/activities?limit=${limit}`),
    uploadBanner: (spaceId: number, file: File) => {
      const formData = new FormData();
      formData.append("file", file);
      return request<Space>(`/spaces/${spaceId}/banner`, {
        method: "POST",
        body: formData,
        headers: {},
      });
    },
  },

  pages: {
    getBySpace: (spaceId: number, parentId?: number) => 
      request<Page[]>(`/pages/?space_id=${spaceId}${parentId ? `&parent_id=${parentId}` : ""}`),
    
    getTree: (spaceId: number) => request<PageTree[]>(`/pages/tree/${spaceId}`),
    getById: (id: number) => request<Page>(`/pages/${id}`),
    
    create: (data: PageCreate) => request<Page>("/pages/", {
      method: "POST",
      body: JSON.stringify(data),
    }),
    
    update: (id: number, data: PageUpdate) => request<Page>(`/pages/${id}`, {
      method: "PUT",
      body: JSON.stringify(data),
    }),
    
    delete: (id: number) => request<void>(`/pages/${id}`, {
      method: "DELETE",
    }),
    
    getVersions: (id: number) => request<PageVersion[]>(`/pages/${id}/versions`),
    getComments: (id: number) => request<PageComment[]>(`/pages/${id}/comments`),
    addComment: (data: { page_id: number; content: string; author_name?: string }) =>
      request<PageComment>("/pages/comments/", {
        method: "POST",
        body: JSON.stringify(data),
      }),
  },

  certifications: {
    getAll: (spaceId?: number) => {
      const query = spaceId !== undefined ? `?space_id=${spaceId}` : "";
      return request<Certification[]>(`/certifications${query}`);
    },

    getById: (id: number) => request<Certification>(`/certifications/${id}`),

    create: (data: CertificationCreate) => request<Certification>("/certifications/", {
      method: "POST",
      body: JSON.stringify(data),
    }),

    update: (id: number, data: CertificationUpdate) => request<Certification>(`/certifications/${id}`, {
      method: "PUT",
      body: JSON.stringify(data),
    }),

    delete: (id: number) => request<void>(`/certifications/${id}`, {
      method: "DELETE",
    }),

    analyzeExcel: async (file: File) => {
      const formData = new FormData();
      formData.append("file", file);

      const response = await fetch("/api/certifications/import-excel/analyze", {
        method: "POST",
        body: formData,
      });

      if (!response.ok) {
        const error = await response.json().catch(() => ({}));
        throw new Error(error.detail || `HTTP ${response.status}`);
      }

      return response.json() as Promise<ColumnAnalysis[][]>;
    },

    importExcel: async (certId: number, file: File) => {
      const formData = new FormData();
      formData.append("file", file);

      const response = await fetch(`/api/certifications/${certId}/import-excel`, {
        method: "POST",
        body: formData,
      });

      if (!response.ok) {
        const error = await response.json().catch(() => ({}));
        throw new Error(error.detail || `HTTP ${response.status}`);
      }

      return response.json() as Promise<ImportExcelResponse>;
    },

    importExcelWithMapping: async (
      certId: number,
      file: File,
      columnMapping: Record<string, string>,
      prefix: string = ""
    ) => {
      const formData = new FormData();
      formData.append("file", file);

      const params = new URLSearchParams();
      params.append("column_mapping", JSON.stringify(columnMapping));
      if (prefix) params.append("prefix", prefix);

      const response = await fetch(
        `/api/certifications/${certId}/import-excel?${params.toString()}`,
        { method: "POST", body: formData }
      );

      if (!response.ok) {
        const error = await response.json().catch(() => ({}));
        throw new Error(error.detail || `HTTP ${response.status}`);
      }

      return response.json() as Promise<ImportExcelResponse>;
    },
  },

  testCases: {
    getByCert: (certId: number) => request<TestCase[]>(`/test-cases/?certification_id=${certId}`),
    getStats: (certId: number) => request<CaseStats>(`/test-cases/stats/${certId}`),
    getById: (id: number) => request<TestCase>(`/test-cases/${id}`),

    create: (data: TestCaseCreate) => request<TestCase>("/test-cases/", {
      method: "POST",
      body: JSON.stringify(data),
    }),

    createBatch: (data: { certification_id: number; prefix: string; count: number; digits?: number; start_index?: number }) =>
      request<BatchCreateResponse>("/test-cases/batch", {
        method: "POST",
        body: JSON.stringify(data),
      }),

    update: (id: number, data: TestCaseUpdate) => request<TestCase>(`/test-cases/${id}`, {
      method: "PUT",
      body: JSON.stringify(data),
    }),

    delete: (id: number) => request<void>(`/test-cases/${id}`, {
      method: "DELETE",
    }),
  },

  tasks: {
    getByCert: (certId: number) => request<Task[]>(`/tasks/?certification_id=${certId}`),
    getStats: (certId: number) => request<TaskStats>(`/tasks/stats/${certId}`),
    getById: (id: number) => request<Task>(`/tasks/${id}`),

    create: (data: TaskCreate) => request<Task>("/tasks/", {
      method: "POST",
      body: JSON.stringify(data),
    }),

    update: (id: number, data: TaskUpdate) => request<Task>(`/tasks/${id}`, {
      method: "PUT",
      body: JSON.stringify(data),
    }),

    delete: (id: number) => request<void>(`/tasks/${id}`, {
      method: "DELETE",
    }),

    toggleStatus: (id: number) => request<Task>(`/tasks/toggle/${id}`, {
      method: "POST",
    }),
  },

  timeEntries: {
    getCurrent: () => request<TimeEntry | null>("/time-entries/current").catch(() => null),

    startTimer: (data: TimerStart) => request<TimeEntry>("/time-entries/timer/start", {
      method: "POST",
      body: JSON.stringify(data),
    }),

    stopTimer: () => request<TimeEntry>("/time-entries/timer/stop", {
      method: "POST",
    }),

    getList: (params?: Record<string, string | number | undefined>) => {
      const query = params ? "?" + Object.entries(params)
        .filter(([_, v]) => v !== undefined && v !== "")
        .map(([k, v]) => `${k}=${encodeURIComponent(String(v))}`)
        .join("&") : "";
      return request<TimeEntry[]>(`/time-entries/${query}`);
    },

    getById: (id: number) => request<TimeEntry>(`/time-entries/${id}`),

    createManual: (data: ManualTimeEntry) => request<TimeEntry>("/time-entries/manual", {
      method: "POST",
      body: JSON.stringify(data),
    }),

    update: (id: number, data: TimeEntryUpdate) => request<TimeEntry>(`/time-entries/${id}`, {
      method: "PUT",
      body: JSON.stringify(data),
    }),

    delete: (id: number) => request<void>(`/time-entries/${id}`, {
      method: "DELETE",
    }),

    getReport: (params?: Record<string, string | number | undefined>) => {
      const query = params ? "?" + Object.entries(params)
        .filter(([_, v]) => v !== undefined && v !== "")
        .map(([k, v]) => `${k}=${encodeURIComponent(String(v))}`)
        .join("&") : "";
      return request<TimeReport>(`/time-entries/reports/aggregated${query}`);
    },

    getExportCsvUrl: (params?: Record<string, string | number | undefined>) => {
      const query = params ? "?" + Object.entries(params)
        .filter(([_, v]) => v !== undefined && v !== "")
        .map(([k, v]) => `${k}=${encodeURIComponent(String(v))}`)
        .join("&") : "";
      return `/api/time-entries/export/csv${query}`;
    },

    getExportExcelUrl: (params?: Record<string, string | number | undefined>) => {
      const query = params ? "?" + Object.entries(params)
        .filter(([_, v]) => v !== undefined && v !== "")
        .map(([k, v]) => `${k}=${encodeURIComponent(String(v))}`)
        .join("&") : "";
      return `/api/time-entries/export/excel${query}`;
    },
  },

  // ─── GTI-CPP-PRO ─────────────────────────────────────────────────

  gti: {
    getAssignableTesters: () =>
      request<GtiAssignableTester[]>("/gti/assignable-testers"),
    getCertifications: (spaceId?: number) => {
      const query = spaceId !== undefined ? `?space_id=${spaceId}` : "";
      return request<GtiCertification[]>(`/gti/certifications${query}`);
    },
    getCertification: (id: number) =>
      request<GtiCertification>(`/gti/certifications/${id}`),
    getClosureReadiness: (id: number) =>
      request<GtiClosureReadiness>(`/gti/certifications/${id}/closure-readiness`),
    closeCertification: (
      id: number,
      data: { outcome: GtiClosureOutcome; observation: string; closedBy?: string },
    ) =>
      request<GtiCertification>(`/gti/certifications/${id}/close`, { method: "POST", body: JSON.stringify(data) }),
    createCertification: (data: any) =>
      request<GtiCertification>("/gti/certifications", { method: "POST", body: JSON.stringify(data) }),
    updateCertification: (id: number, data: any) =>
      request<GtiCertification>(`/gti/certifications/${id}`, { method: "PUT", body: JSON.stringify(data) }),
    assignTesters: (id: number, testerUserIds: number[]) =>
      request<GtiCertification>(`/gti/certifications/${id}/assign-tester`, {
        method: "POST",
        body: JSON.stringify({ tester_user_ids: testerUserIds }),
      }),
    deleteCertification: (id: number) =>
      request<void>(`/gti/certifications/${id}`, { method: "DELETE" }),
    exportCertificationPackage: (id: number) =>
      downloadFile(`/gti/certifications/${id}/export-package`, `EXPEDIENTE_certificacion_${id}.zip`),

    getTestCases: (certId?: number) => {
      const query = certId !== undefined ? `?certification_id=${certId}` : "";
      return request<GtiTestCase[]>(`/gti/test-cases${query}`);
    },
    getTestCase: (id: number) =>
      request<GtiTestCase>(`/gti/test-cases/${id}`),
    createTestCase: (data: any) =>
      request<GtiTestCase>("/gti/test-cases", { method: "POST", body: JSON.stringify(data) }),
    updateTestCase: (id: number, data: any) =>
      request<GtiTestCase>(`/gti/test-cases/${id}`, { method: "PUT", body: JSON.stringify(data) }),
    deleteTestCase: (id: number) =>
      request<void>(`/gti/test-cases/${id}`, { method: "DELETE" }),

    getDefects: (certId?: number) => {
      const query = certId !== undefined ? `?certification_id=${certId}` : "";
      return request<GtiDefect[]>(`/gti/defects${query}`);
    },
    getDefect: (id: number) =>
      request<GtiDefect>(`/gti/defects/${id}`),
    createDefect: (data: any) =>
      request<GtiDefect>("/gti/defects", { method: "POST", body: JSON.stringify(data) }),
    updateDefect: (id: number, data: any) =>
      request<GtiDefect>(`/gti/defects/${id}`, { method: "PUT", body: JSON.stringify(data) }),
    deleteDefect: (id: number) =>
      request<void>(`/gti/defects/${id}`, { method: "DELETE" }),

    migrate: (data: { certifications: any[]; testCases: any[]; defects: any[] }) =>
      request<any>("/gti/migrate", { method: "POST", body: JSON.stringify(data) }),

    documentation: {
      getCompletedCertifications: () =>
        request<GtiDocumentationCertification[]>("/gti/documentation/certifications/completed"),
      preview: (data: {
        certification_id: number;
        evidence_root: string;
        output_dir?: string;
        template_path?: string;
        include_cases_without_evidence?: boolean;
      }) =>
        request<GtiDocumentationPreview>("/gti/documentation/preview", {
          method: "POST",
          body: JSON.stringify(data),
        }),
      generate: (data: {
        certification_id: number;
        evidence_root: string;
        output_dir: string;
        template_path?: string;
        include_cases_without_evidence?: boolean;
      }) =>
        request<GtiDocumentationGenerateResponse>("/gti/documentation/generate", {
          method: "POST",
          body: JSON.stringify(data),
        }),
      downloadUrl: (path: string) => `${API_BASE}/gti/documentation/download?path=${encodeURIComponent(path)}`,
    },
  },



};
