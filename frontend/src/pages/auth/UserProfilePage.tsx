import { useState } from "react";
import { useAuth, ROLES } from "@/context/AuthContext";
import { User, Mail, Shield, Clock, ShieldCheck, Target, FolderKanban, Award, BarChart3 } from "lucide-react";

type Tab = "overview" | "goals" | "projects" | "congratulations";

const TABS: { id: Tab; label: string; icon: React.ReactNode }[] = [
  { id: "overview", label: "Vista general", icon: <BarChart3 className="w-4 h-4" /> },
  { id: "goals", label: "Metas", icon: <Target className="w-4 h-4" /> },
  { id: "projects", label: "Proyectos", icon: <FolderKanban className="w-4 h-4" /> },
  { id: "congratulations", label: "Felicitaciones", icon: <Award className="w-4 h-4" /> },
];

function OverviewTab() {
  const { user } = useAuth();

  return (
    <div className="space-y-6">
      <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 p-6">
        <h3 className="text-sm font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-4">
          Estadísticas generales
        </h3>
        <div className="grid grid-cols-3 gap-4">
          <div className="text-center p-4 bg-gray-50 dark:bg-gray-800 rounded-lg">
            <p className="text-2xl font-bold text-blue-600 dark:text-blue-400">0</p>
            <p className="text-xs text-gray-500 dark:text-gray-400">Certificaciones</p>
          </div>
          <div className="text-center p-4 bg-gray-50 dark:bg-gray-800 rounded-lg">
            <p className="text-2xl font-bold text-green-600 dark:text-green-400">0</p>
            <p className="text-xs text-gray-500 dark:text-gray-400">Casos de prueba</p>
          </div>
          <div className="text-center p-4 bg-gray-50 dark:bg-gray-800 rounded-lg">
            <p className="text-2xl font-bold text-orange-600 dark:text-orange-400">0</p>
            <p className="text-xs text-gray-500 dark:text-gray-400">Defectos</p>
          </div>
        </div>
      </div>

      <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 p-6">
        <h3 className="text-sm font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-4">
          Actividad reciente
        </h3>
        <div className="flex items-center justify-center h-32 text-gray-400 dark:text-gray-500">
          <p className="text-sm">No hay actividad reciente</p>
        </div>
      </div>
    </div>
  );
}

function GoalsTab() {
  return (
    <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 p-6">
      <div className="flex items-center justify-center h-48 text-gray-400 dark:text-gray-500">
        <div className="text-center">
          <Target className="w-12 h-12 mx-auto mb-3 opacity-50" />
          <p className="text-sm">No hay metas configuradas</p>
          <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">Las metas帮助你追踪目标</p>
        </div>
      </div>
    </div>
  );
}

function ProjectsTab() {
  return (
    <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 p-6">
      <div className="flex items-center justify-center h-48 text-gray-400 dark:text-gray-500">
        <div className="text-center">
          <FolderKanban className="w-12 h-12 mx-auto mb-3 opacity-50" />
          <p className="text-sm">No hay proyectos asignados</p>
          <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">Los proyectos aparecerán aquí</p>
        </div>
      </div>
    </div>
  );
}

function CongratulationsTab() {
  return (
    <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 p-6">
      <div className="flex items-center justify-center h-48 text-gray-400 dark:text-gray-500">
        <div className="text-center">
          <Award className="w-12 h-12 mx-auto mb-3 opacity-50" />
          <p className="text-sm">No hay felicitaciones</p>
          <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">¡Las felicitaciones de tu equipo aparecerán aquí!</p>
        </div>
      </div>
    </div>
  );
}

export function UserProfilePage() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<Tab>("overview");

  if (!user) {
    return (
      <div className="flex items-center justify-center h-64">
        <p className="text-gray-500">No hay sesión activa</p>
      </div>
    );
  }

  const roleInfo = ROLES.find((r) => r.rol === user.rol);

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 overflow-hidden mb-6">
        <div className="bg-gradient-to-r from-blue-600 to-blue-700 px-6 py-8">
          <div className="flex items-center gap-4">
            <div className="w-20 h-20 rounded-full bg-white/20 backdrop-blur flex items-center justify-center text-3xl font-bold text-white">
              {user.nombre
                .split(" ")
                .map((n) => n[0])
                .slice(0, 2)
                .join("")
                .toUpperCase()}
            </div>
            <div>
              <h2 className="text-xl font-bold text-white">{user.nombre}</h2>
              <p className="text-blue-100 text-sm">@{user.username}</p>
            </div>
          </div>
        </div>

        <div className="p-4 border-b border-gray-200 dark:border-gray-700">
          <div className="flex gap-1">
            {TABS.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg transition-colors ${
                  activeTab === tab.id
                    ? "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400"
                    : "text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800"
                }`}
              >
                {tab.icon}
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="p-6">
          <div className="grid grid-cols-2 gap-4">
            <div className="flex items-center gap-3 p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
              <div className="w-8 h-8 rounded-lg bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center">
                <User className="w-4 h-4 text-blue-600 dark:text-blue-400" />
              </div>
              <div>
                <p className="text-xs text-gray-500 dark:text-gray-400">Usuario</p>
                <p className="text-sm font-medium text-gray-900 dark:text-white">{user.username}</p>
              </div>
            </div>

            <div className="flex items-center gap-3 p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
              <div className="w-8 h-8 rounded-lg bg-green-100 dark:bg-green-900/30 flex items-center justify-center">
                <Mail className="w-4 h-4 text-green-600 dark:text-green-400" />
              </div>
              <div>
                <p className="text-xs text-gray-500 dark:text-gray-400">Email</p>
                <p className="text-sm font-medium text-gray-900 dark:text-white truncate">
                  {user.email || "No configurado"}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
              <div className="w-8 h-8 rounded-lg bg-purple-100 dark:bg-purple-900/30 flex items-center justify-center">
                <Shield className="w-4 h-4 text-purple-600 dark:text-purple-400" />
              </div>
              <div>
                <p className="text-xs text-gray-500 dark:text-gray-400">Rol</p>
                <p className="text-sm font-medium text-gray-900 dark:text-white capitalize">
                  {roleInfo?.label || user.rol.replace(/_/g, " ")}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
              <div className="w-8 h-8 rounded-lg bg-orange-100 dark:bg-orange-900/30 flex items-center justify-center">
                <Clock className="w-4 h-4 text-orange-600 dark:text-orange-400" />
              </div>
              <div>
                <p className="text-xs text-gray-500 dark:text-gray-400">Estado</p>
                <div className="flex items-center gap-2">
                  {user.super_admin ? (
                    <>
                      <ShieldCheck className="w-4 h-4 text-purple-600 dark:text-purple-400" />
                      <span className="text-sm font-medium text-purple-600 dark:text-purple-400">Super Admin</span>
                    </>
                  ) : user.activo ? (
                    <>
                      <span className="w-2 h-2 rounded-full bg-green-500"></span>
                      <span className="text-sm font-medium text-green-600 dark:text-green-400">Activo</span>
                    </>
                  ) : (
                    <>
                      <span className="w-2 h-2 rounded-full bg-gray-400"></span>
                      <span className="text-sm font-medium text-gray-500">Inactivo</span>
                    </>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="tab-content">
        {activeTab === "overview" && <OverviewTab />}
        {activeTab === "goals" && <GoalsTab />}
        {activeTab === "projects" && <ProjectsTab />}
        {activeTab === "congratulations" && <CongratulationsTab />}
      </div>
    </div>
  );
}