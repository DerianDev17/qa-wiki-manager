import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { User, Settings, LogOut, Sun, Moon, Monitor, ChevronRight } from "lucide-react";
import { cn } from "@/utils/cn";
import { useClickOutside } from "@/hooks/useClickOutside";
import { useAuth } from "@/context/AuthContext";

type Theme = "light" | "dark" | "system";

function getStoredTheme(): Theme {
  const stored = localStorage.getItem("qa-wiki-theme");
  if (stored === "light" || stored === "dark" || stored === "system") return stored;
  return "light";
}

function applyTheme(theme: Theme) {
  const root = document.documentElement;
  if (theme === "dark") {
    root.classList.add("dark");
  } else if (theme === "light") {
    root.classList.remove("dark");
  } else {
    const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
    root.classList.toggle("dark", prefersDark);
  }
  localStorage.setItem("qa-wiki-theme", theme);
}

const THEME_OPTIONS: { value: Theme; label: string; icon: React.ReactNode }[] = [
  { value: "light", label: "Claro", icon: <Sun className="w-4 h-4" /> },
  { value: "dark", label: "Oscuro", icon: <Moon className="w-4 h-4" /> },
  { value: "system", label: "Usar tema del navegador", icon: <Monitor className="w-4 h-4" /> },
];

export function UserProfileMenu() {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const [theme, setTheme] = useState<Theme>(getStoredTheme);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    applyTheme(theme);
  }, [theme]);

  useClickOutside(menuRef, () => setOpen(false));

  const handleSignOut = async () => {
    await logout();
    navigate("/login");
  };

  const handlePerfil = () => {
    setOpen(false);
    navigate("/profile");
  };

  const getUserInitials = () => {
    if (!user) return "??";
    return user.nombre
      .split(" ")
      .map((n) => n[0])
      .slice(0, 2)
      .join("")
      .toUpperCase();
  };

  return (
    <div ref={menuRef} className="relative">
      <button
        onClick={() => setOpen((prev) => !prev)}
        className="w-8 h-8 rounded-full bg-blue-600 text-white flex items-center justify-center text-sm font-semibold hover:bg-blue-700 transition-colors shrink-0"
        title="Perfil de usuario"
      >
        {getUserInitials()}
      </button>

      {open && (
        <div className="absolute right-0 top-full mt-2 w-72 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl shadow-lg z-50 overflow-hidden">
          <div className="flex items-center gap-3 px-4 py-4 border-b border-gray-100 dark:border-gray-800">
            <div className="w-10 h-10 rounded-full bg-blue-600 text-white flex items-center justify-center text-sm font-bold shrink-0">
              {getUserInitials()}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-gray-900 dark:text-white truncate">
                {user?.nombre || "Usuario"}
              </p>
              <p className="text-xs text-gray-500 dark:text-gray-400 truncate capitalize">
                {user?.rol?.replace(/_/g, " ") || "Sin rol"}
              </p>
            </div>
          </div>

          <div className="py-1">
            <MenuButton icon={<User className="w-4 h-4" />} label="Mi Perfil" onClick={handlePerfil} />
            <MenuButton
              icon={<Settings className="w-4 h-4" />}
              label="Configuración de la cuenta"
              onClick={() => {
                setOpen(false);
                navigate("/account-settings");
              }}
            />
          </div>

          <div className="border-t border-gray-100 dark:border-gray-800 py-1">
            <div className="px-4 py-1.5 text-[11px] font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wider">
              Tema
            </div>
            {THEME_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                onClick={() => setTheme(opt.value)}
                className={cn(
                  "w-full flex items-center gap-3 px-4 py-2 text-sm transition-colors",
                  theme === opt.value
                    ? "bg-blue-50 text-blue-700 dark:bg-blue-900/20 dark:text-blue-400"
                    : "text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800"
                )}
              >
                <span
                  className={cn(
                    "w-4 h-4 flex items-center justify-center",
                    theme === opt.value ? "text-blue-600 dark:text-blue-400" : "text-gray-400"
                  )}
                >
                  {opt.icon}
                </span>
                <span className="flex-1 text-left">{opt.label}</span>
                {theme === opt.value && (
                  <span className="w-1.5 h-1.5 rounded-full bg-blue-600 dark:bg-blue-400" />
                )}
              </button>
            ))}
          </div>

          <div className="border-t border-gray-100 dark:border-gray-800 py-1">
            <MenuButton icon={<LogOut className="w-4 h-4" />} label="Cerrar sesión" onClick={handleSignOut} />
          </div>
        </div>
      )}
    </div>
  );
}

function MenuButton({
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
      className="w-full flex items-center gap-3 px-4 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
    >
      <span className="text-gray-400 w-4 h-4 flex items-center justify-center">{icon}</span>
      <span>{label}</span>
    </button>
  );
}