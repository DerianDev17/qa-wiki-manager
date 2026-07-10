import { useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { Bell, Mail, MessageSquare, AlertTriangle, CheckCircle2, Save } from "lucide-react";

interface NotificationSettings {
  email_notifications: boolean;
  desktop_notifications: boolean;
  notify_on_assignment: boolean;
  notify_on_status_change: boolean;
  notify_on_comment: boolean;
  notify_on_defect: boolean;
  notify_on_certification_complete: boolean;
  notify_daily_summary: boolean;
  notify_weekly_summary: boolean;
}

export function NotificationsSettingsPage() {
  const { user } = useAuth();
  const [isSaving, setIsSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const [settings, setSettings] = useState<NotificationSettings>({
    email_notifications: true,
    desktop_notifications: true,
    notify_on_assignment: true,
    notify_on_status_change: true,
    notify_on_comment: true,
    notify_on_defect: true,
    notify_on_certification_complete: true,
    notify_daily_summary: false,
    notify_weekly_summary: true,
  });

  const toggleSetting = (key: keyof NotificationSettings) => {
    setSettings((prev) => ({ ...prev, [key]: !prev[key] }));
    setSaved(false);
  };

  const handleSave = async () => {
    setIsSaving(true);
    await new Promise((resolve) => setTimeout(resolve, 500));
    localStorage.setItem(`notifications_settings_${user?.id}`, JSON.stringify(settings));
    setIsSaving(false);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <div className="max-w-3xl mx-auto px-4 py-8">
      <div className="flex items-center justify-between mb-8">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center">
            <Bell className="w-5 h-5 text-blue-600 dark:text-blue-400" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Configuración de Notificaciones</h1>
            <p className="text-sm text-gray-500 dark:text-gray-400">Administra cómo y cuándo recibes notificaciones</p>
          </div>
        </div>
        <button
          onClick={handleSave}
          disabled={isSaving}
          className={`flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg transition-colors ${
            saved
              ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400"
              : "bg-blue-600 text-white hover:bg-blue-700"
          }`}
        >
          {isSaving ? (
            <>
              <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              Guardando...
            </>
          ) : saved ? (
            <>
              <CheckCircle2 className="w-4 h-4" />
              Guardado
            </>
          ) : (
            <>
              <Save className="w-4 h-4" />
              Guardar
            </>
          )}
        </button>
      </div>

      <div className="space-y-6">
        <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 p-6">
          <h3 className="text-sm font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-4">
            Canales de notificación
          </h3>
          <div className="space-y-4">
            <ToggleSwitch
              icon={<Mail className="w-4 h-4" />}
              label="Notificaciones por email"
              description="Recibe actualizaciones importantes en tu correo electrónico"
              checked={settings.email_notifications}
              onChange={() => toggleSetting("email_notifications")}
            />
            <ToggleSwitch
              icon={<Bell className="w-4 h-4" />}
              label="Notificaciones de escritorio"
              description="Recibe alertas visuales en tu navegador"
              checked={settings.desktop_notifications}
              onChange={() => toggleSetting("desktop_notifications")}
            />
          </div>
        </div>

        <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 p-6">
          <h3 className="text-sm font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-4">
            Eventos que notificar
          </h3>
          <div className="space-y-4">
            <ToggleSwitch
              icon={<MessageSquare className="w-4 h-4" />}
              label="Asignaciones"
              description="Cuando te asignen a una certificación o caso de prueba"
              checked={settings.notify_on_assignment}
              onChange={() => toggleSetting("notify_on_assignment")}
            />
            <ToggleSwitch
              icon={<AlertTriangle className="w-4 h-4" />}
              label="Cambios de estado"
              description="Cuando el estado de una certificación cambie"
              checked={settings.notify_on_status_change}
              onChange={() => toggleSetting("notify_on_status_change")}
            />
            <ToggleSwitch
              icon={<MessageSquare className="w-4 h-4" />}
              label="Comentarios"
              description="Cuando alguien comente en tus certificaciones"
              checked={settings.notify_on_comment}
              onChange={() => toggleSetting("notify_on_comment")}
            />
            <ToggleSwitch
              icon={<AlertTriangle className="w-4 h-4" />}
              label="Defectos"
              description="Cuando se registren defectos en tus casos"
              checked={settings.notify_on_defect}
              onChange={() => toggleSetting("notify_on_defect")}
            />
            <ToggleSwitch
              icon={<CheckCircle2 className="w-4 h-4" />}
              label="Certificaciones completadas"
              description="Cuando una certificación sea certificada o rechazada"
              checked={settings.notify_on_certification_complete}
              onChange={() => toggleSetting("notify_on_certification_complete")}
            />
          </div>
        </div>

        <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 p-6">
          <h3 className="text-sm font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-4">
            Resúmenes periódicos
          </h3>
          <div className="space-y-4">
            <ToggleSwitch
              icon={<Bell className="w-4 h-4" />}
              label="Resumen diario"
              description="Recibe un resumen de actividad al final del día"
              checked={settings.notify_daily_summary}
              onChange={() => toggleSetting("notify_daily_summary")}
            />
            <ToggleSwitch
              icon={<Bell className="w-4 h-4" />}
              label="Resumen semanal"
              description="Recibe un resumen de actividad cada semana"
              checked={settings.notify_weekly_summary}
              onChange={() => toggleSetting("notify_weekly_summary")}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

function ToggleSwitch({
  icon,
  label,
  description,
  checked,
  onChange,
}: {
  icon: React.ReactNode;
  label: string;
  description: string;
  checked: boolean;
  onChange: () => void;
}) {
  return (
    <div className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
      <div className="flex items-center gap-3">
        <div className="w-8 h-8 rounded-lg bg-gray-100 dark:bg-gray-700 flex items-center justify-center text-gray-500 dark:text-gray-400">
          {icon}
        </div>
        <div>
          <p className="text-sm font-medium text-gray-900 dark:text-white">{label}</p>
          <p className="text-xs text-gray-500 dark:text-gray-400">{description}</p>
        </div>
      </div>
      <button
        onClick={onChange}
        className={`relative w-11 h-6 rounded-full transition-colors ${
          checked ? "bg-blue-600" : "bg-gray-300 dark:bg-gray-600"
        }`}
      >
        <span
          className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform ${
            checked ? "translate-x-5" : "translate-x-0"
          }`}
        />
      </button>
    </div>
  );
}