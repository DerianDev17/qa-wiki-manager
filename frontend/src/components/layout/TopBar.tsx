import { Menu } from "lucide-react";
import { GlobalSearch } from "./GlobalSearch";
import { CreateMenu } from "./CreateMenu";
import { NotificationsMenu } from "./NotificationsMenu";
import { HelpMenu } from "./HelpMenu";
import { SettingsMenu } from "./SettingsMenu";
import { UserProfileMenu } from "./UserProfileMenu";
import { useAppStore } from "@/store/appStore";
import { useRealtime } from "@/context/RealtimeContext";
import { cn } from "@/utils/cn";

export function TopBar() {
  const sidebarOpen = useAppStore((state) => state.sidebarOpen);
  const setSidebarOpen = useAppStore((state) => state.setSidebarOpen);
  const { status: realtimeStatus, onlineUsers } = useRealtime();

  return (
    <header className="relative z-20 flex h-12 shrink-0 items-center border-b border-border bg-card px-2 sm:px-3">
      <button
        type="button"
        onClick={() => setSidebarOpen(!sidebarOpen)}
        className="mr-1 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground lg:hidden"
        aria-label={sidebarOpen ? "Cerrar navegación" : "Abrir navegación"}
        aria-expanded={sidebarOpen}
      >
        <Menu className="h-5 w-5" aria-hidden="true" />
      </button>

      <div className="hidden min-w-0 flex-1 justify-center px-2 sm:flex lg:px-4">
        <GlobalSearch />
      </div>

      <div className="ml-auto flex shrink-0 items-center gap-0.5">
        <div
          className={cn(
            "mr-1 hidden items-center gap-1.5 rounded-full border px-2 py-1 text-[11px] font-medium sm:flex",
            realtimeStatus === "online"
              ? "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-300"
              : "border-slate-200 bg-slate-50 text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400",
          )}
          title={realtimeStatus === "online" ? "Sincronización en tiempo real activa" : "Reconectando sincronización en tiempo real"}
          aria-live="polite"
        >
          <span
            className={cn(
              "h-1.5 w-1.5 rounded-full",
              realtimeStatus === "online" ? "bg-emerald-500" : "bg-slate-400",
            )}
            aria-hidden="true"
          />
          {realtimeStatus === "online"
            ? `${onlineUsers} ${onlineUsers === 1 ? "usuario" : "usuarios"} en línea`
            : "Reconectando"}
        </div>
        <CreateMenu />
        <NotificationsMenu />
        <HelpMenu />
        <SettingsMenu />
        <UserProfileMenu />
      </div>
    </header>
  );
}
