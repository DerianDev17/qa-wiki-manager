import { Menu } from "lucide-react";
import { GlobalSearch } from "./GlobalSearch";
import { CreateMenu } from "./CreateMenu";
import { NotificationsMenu } from "./NotificationsMenu";
import { HelpMenu } from "./HelpMenu";
import { SettingsMenu } from "./SettingsMenu";
import { UserProfileMenu } from "./UserProfileMenu";
import { useAppStore } from "@/store/appStore";

export function TopBar() {
  const sidebarOpen = useAppStore((state) => state.sidebarOpen);
  const setSidebarOpen = useAppStore((state) => state.setSidebarOpen);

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
        <CreateMenu />
        <NotificationsMenu />
        <HelpMenu />
        <SettingsMenu />
        <UserProfileMenu />
      </div>
    </header>
  );
}
