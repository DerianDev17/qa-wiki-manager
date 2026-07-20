import { createContext, useContext, useState, useCallback, useEffect, type ReactNode } from "react";
import type { AuthUser, GtiRole } from "@/types";

const TOKEN_KEY = "gti-auth-token";
const API_BASE = "/api";

function loadToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

function decodeToken(token: string): Partial<AuthUser> | null {
  try {
    const payload = token.split(".")[1];
    const decoded = JSON.parse(atob(payload));
    return {
      id: decoded.sub,
      username: decoded.username,
      rol: decoded.rol,
    };
  } catch {
    return null;
  }
}

function saveToken(token: string) {
  localStorage.setItem(TOKEN_KEY, token);
}

function clearAuth() {
  localStorage.removeItem(TOKEN_KEY);
}

const ROLES: { rol: GtiRole; label: string }[] = [
  { rol: "administrador_qa", label: "Administrador de QA" },
  { rol: "tester_qa", label: "Tester QA" },
  { rol: "responsable_funcional", label: "Responsable Funcional" },
  { rol: "solicitante", label: "Solicitante" },
  { rol: "seguridad_informacion", label: "Seguridad de la Información" },
  { rol: "gerente_produccion", label: "Gerente de Producción" },
  { rol: "administrador_app", label: "Administrador de la App" },
];

export { ROLES };

const PERMISSIONS: Record<GtiRole, string[]> = {
  administrador_qa: [
    "cert:create", "cert:edit", "cert:delete", "cert:change-status",
    "cert:assign-tester", "cert:validate-doc",
    "cert:suspend", "cert:resume", "cert:close",
    "case:create", "case:edit", "case:delete", "case:import-excel",
    "defect:create", "defect:edit", "defect:delete",
    "report:generate", "dashboard:view", "lesson:create",
    "user:manage",
  ],
  tester_qa: [
    "cert:view", "cert:change-status",
    "case:create", "case:edit", "case:import-excel",
    "defect:create", "defect:edit",
    "report:generate", "dashboard:view", "lesson:create",
    "cert:assign-tester",
  ],
  responsable_funcional: [
    "cert:view", "cert:change-status",
    "case:view", "defect:view",
    "dashboard:view",
  ],
  solicitante: [
    "cert:view", "cert:create",
    "case:view", "defect:view",
    "dashboard:view",
  ],
  seguridad_informacion: [
    "cert:view",
    "dashboard:view",
  ],
  gerente_produccion: [
    "cert:view",
    "report:generate", "dashboard:view",
  ],
  administrador_app: [
    "cert:view",
    "dashboard:view",
    "user:manage",
  ],
};

export function userHasPermission(user: AuthUser | null, perm: string): boolean {
  if (!user) return false;
  if (user.super_admin) return true;
  return PERMISSIONS[user.rol]?.includes(perm) ?? false;
}

interface AuthContextType {
  user: AuthUser | null;
  token: string | null;
  login: (username: string, password: string) => Promise<{ success: boolean; error?: string }>;
  logout: () => Promise<void>;
  hasPermission: (perm: string) => boolean;
  canAssignTester: boolean;
  canValidateDoc: boolean;
  changePassword: (currentPassword: string, newPassword: string) => Promise<{ success: boolean; error?: string }>;
  isLoading: boolean;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [token, setToken] = useState<string | null>(loadToken);
  const [isLoading, setIsLoading] = useState(() => Boolean(loadToken()));

  useEffect(() => {
    if (token) {
      const decoded = decodeToken(token);
      if (decoded) {
        fetch(`${API_BASE}/auth/me`, {
          headers: { Authorization: `Bearer ${token}` },
        })
          .then((res) => (res.ok ? res.json() : null))
          .then((data) => {
            if (data) {
              setUser(data);
            } else {
              clearAuth();
              setToken(null);
              setUser(null);
            }
          })
          .catch(() => {
            clearAuth();
            setToken(null);
            setUser(null);
          })
          .finally(() => setIsLoading(false));
      } else {
        clearAuth();
        setToken(null);
        setIsLoading(false);
      }
    } else {
      setIsLoading(false);
    }
  }, []);

  const login = useCallback(async (username: string, password: string): Promise<{ success: boolean; error?: string }> => {
    setIsLoading(true);
    try {
      const res = await fetch(`${API_BASE}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });

      const data = await res.json();

      if (!res.ok) {
        return { success: false, error: data.detail || "Login failed" };
      }

      saveToken(data.access_token);
      setToken(data.access_token);
      setUser(data.user);
      return { success: true };
    } catch (err) {
      return { success: false, error: "Connection error" };
    } finally {
      setIsLoading(false);
    }
  }, []);

  const logout = useCallback(async () => {
    if (token) {
      try {
        await fetch(`${API_BASE}/auth/logout`, {
          method: "POST",
          headers: { Authorization: `Bearer ${token}` },
        });
      } catch {
      }
    }
    clearAuth();
    setToken(null);
    setUser(null);
  }, [token]);

  const hasPermission = useCallback(
    (perm: string) => {
      return userHasPermission(user, perm);
    },
    [user]
  );

  const canAssignTester = userHasPermission(user, "cert:assign-tester");
  const canValidateDoc = userHasPermission(user, "cert:validate-doc");

  const changePassword = useCallback(
    async (currentPassword: string, newPassword: string): Promise<{ success: boolean; error?: string }> => {
      if (!token) return { success: false, error: "Not authenticated" };

      try {
        const res = await fetch(`${API_BASE}/auth/change-password`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ current_password: currentPassword, new_password: newPassword }),
        });

        const data = await res.json();

        if (!res.ok) {
          return { success: false, error: data.detail || "Password change failed" };
        }

        return { success: true };
      } catch {
        return { success: false, error: "Connection error" };
      }
    },
    [token]
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        login,
        logout,
        hasPermission,
        canAssignTester,
        canValidateDoc,
        changePassword,
        isLoading,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be inside AuthProvider");
  return ctx;
}
