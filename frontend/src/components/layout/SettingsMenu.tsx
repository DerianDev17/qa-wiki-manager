import { useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { Settings, Sliders, Shield, Users, Key, Check, X } from "lucide-react";
import { useClickOutside } from "@/hooks/useClickOutside";
import { getApiKey, setApiKey, clearApiKey } from "@/services/api";
import { cn } from "@/utils/cn";

function SettingsButton({
  icon,
  label,
  onClick,
}: {
  icon: React.ReactNode;
  label: string;
  onClick?: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
    >
      <span className="text-gray-400 w-4 h-4 flex items-center justify-center shrink-0">
        {icon}
      </span>
      <span>{label}</span>
    </button>
  );
}

export function SettingsMenu() {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [showApiKeyModal, setShowApiKeyModal] = useState(false);
  const [apiKeyInput, setApiKeyInput] = useState("");
  const [saved, setSaved] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  useClickOutside(menuRef, () => setOpen(false));

  const currentKey = getApiKey();

  const handleSaveApiKey = () => {
    if (apiKeyInput.trim()) {
      setApiKey(apiKeyInput.trim());
    } else {
      clearApiKey();
    }
    setSaved(true);
    setTimeout(() => {
      setSaved(false);
      setShowApiKeyModal(false);
    }, 1000);
  };

  return (
    <>
      <div ref={menuRef} className="relative">
        <button
          onClick={() => setOpen((prev) => !prev)}
          className="p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-800 rounded-lg transition-colors"
          title="Configuración"
        >
          <Settings className="w-5 h-5" />
        </button>

        {open && (
          <div className="absolute right-0 top-full mt-2 w-56 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl shadow-lg z-50 overflow-hidden py-1">
            <SettingsButton
              icon={<Sliders className="w-4 h-4" />}
              label="Configuración general"
              onClick={() => { setOpen(false); navigate("/account-settings"); }}
            />
            <SettingsButton
              icon={<Settings className="w-4 h-4" />}
              label="Preferencias"
              onClick={() => { setOpen(false); navigate("/profile"); }}
            />
            <SettingsButton
              icon={<Shield className="w-4 h-4" />}
              label="API Key"
              onClick={() => {
                setOpen(false);
                setApiKeyInput(currentKey || "");
                setShowApiKeyModal(true);
              }}
            />
            <div className="border-t border-gray-100 dark:border-gray-800 my-1" />
            <SettingsButton
              icon={<Users className="w-4 h-4" />}
              label="Administración"
              onClick={() => { setOpen(false); navigate("/admin/users"); }}
            />
          </div>
        )}
      </div>

      {showApiKeyModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50">
          <div className="w-full max-w-md mx-4 bg-white dark:bg-gray-900 rounded-xl shadow-xl border border-gray-200 dark:border-gray-700 p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white flex items-center gap-2">
                <Key className="w-5 h-5" />
                Configurar API Key
              </h3>
              <button
                onClick={() => setShowApiKeyModal(false)}
                className="p-1 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">
              La API key se usa para autenticar las solicitudes al backend.
              Si el backend tiene autenticación habilitada, debe configurar una key válida aquí.
            </p>

            <label className="block mb-4">
              <span className="text-sm font-medium text-gray-700 dark:text-gray-300">API Key</span>
              <input
                type="password"
                value={apiKeyInput}
                onChange={(e) => setApiKeyInput(e.target.value)}
                placeholder="Ingrese su API key..."
                className="mt-1 w-full h-10 px-3 rounded border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 text-sm text-gray-900 dark:text-white placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </label>

            {currentKey && (
              <p className="text-xs text-gray-400 dark:text-gray-500 mb-4">
                Key actual: {currentKey.slice(0, 8)}...{currentKey.slice(-4)}
              </p>
            )}

            <div className="flex items-center justify-end gap-2">
              <button
                onClick={() => setShowApiKeyModal(false)}
                className="px-3 py-2 text-sm text-gray-600 hover:text-gray-800 dark:text-gray-400 dark:hover:text-gray-200"
              >
                Cancelar
              </button>
              <button
                onClick={handleSaveApiKey}
                className={cn(
                  "inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium text-white transition-colors",
                  saved
                    ? "bg-green-600 hover:bg-green-700"
                    : "bg-blue-600 hover:bg-blue-700"
                )}
              >
                {saved ? (
                  <>
                    <Check className="w-4 h-4" />
                    Guardado
                  </>
                ) : (
                  "Guardar"
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
