import { useEffect, useRef, useMemo, type ReactNode } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { Sidebar } from "./Sidebar";
import { TopBar } from "./TopBar";
import { FloatingTimer } from "@/components/ui/FloatingTimer";
import { SyncStatus } from "@/components/ui/SyncStatus";
import { useAppStore } from "@/store/appStore";
import { useGtiStore } from "@/store/gtiStore";
import { useVisitedItems } from "@/hooks/useVisitedItems";

function buildPageMap(pages: any[]) {
  const map = new Map<number, any>();
  const build = (tree: any[]) => {
    for (const p of tree) {
      map.set(p.id, p);
      if (p.children) build(p.children);
    }
  };
  build(pages);
  return map;
}

interface LayoutProps {
  children?: ReactNode;
}

export function Layout({ children }: LayoutProps) {
  const location = useLocation();
  const { spaces, pages, setSidebarOpen } = useAppStore();
  const certifications = useGtiStore((s) => s.certifications);
  const loadFromApi = useGtiStore((s) => s.loadFromApi);
  const { recordVisit } = useVisitedItems();
  const lastRecordedRef = useRef<string>("");
  const gtiLoadedRef = useRef(false);

  const pageMap = useMemo(() => buildPageMap(pages), [pages]);

  useEffect(() => {
    if (!gtiLoadedRef.current) {
      gtiLoadedRef.current = true;
      loadFromApi();
    }
  }, [loadFromApi]);

  useEffect(() => {
    const desktopViewport = window.matchMedia("(min-width: 1024px)");
    const syncSidebar = () => setSidebarOpen(desktopViewport.matches);

    syncSidebar();
    desktopViewport.addEventListener("change", syncSidebar);
    return () => desktopViewport.removeEventListener("change", syncSidebar);
  }, [setSidebarOpen]);

  useEffect(() => {
    const path = location.pathname;
    if (path === lastRecordedRef.current) return;
    lastRecordedRef.current = path;

    const spaceMatch = path.match(/^\/spaces\/(\d+)$/);
    const certMatch = path.match(/^\/certifications\/(\d+)$/);
    const pageMatch = path.match(/^\/pages\/(\d+)/);

    if (spaceMatch) {
      const id = Number(spaceMatch[1]);
      const space = spaces.find((s) => s.id === id);
      if (space) {
        recordVisit({
          type: "space",
          id: space.id,
          name: space.name,
          href: `/spaces/${space.id}`,
          icon: space.icon,
          parentName: undefined,
        });
      }
    } else if (certMatch) {
      const id = Number(certMatch[1]);
      const cert = certifications.find((c) => c.id === id);
      if (cert) {
        const space = spaces.find((s) => s.id === cert.space_id);
        recordVisit({
          type: "certification",
          id: cert.id,
          name: cert.nombre,
          href: `/certifications/${cert.id}`,
          icon: "📋",
          parentName: space?.name,
        });
      }
    } else if (pageMatch) {
      const id = Number(pageMatch[1]);
      const page = pageMap.get(id);
      if (page) {
        const space = spaces.find((s) => s.id === page.space_id);
        recordVisit({
          type: "page",
          id: page.id,
          name: page.title,
          href: `/pages/${page.id}/edit`,
          icon: "📄",
          parentName: space?.name,
        });
      }
    }
  }, [location.pathname, spaces, certifications, pageMap, recordVisit]);

  return (
    <div className="flex h-screen min-h-screen overflow-hidden bg-background supports-[height:100dvh]:h-dvh">
      <Sidebar />
      <div className="flex-1 flex flex-col min-w-0 relative">
        <div className="absolute inset-0 pointer-events-none bg-grid opacity-30" />
        <TopBar />
        <main className="relative min-w-0 flex-1 overflow-x-hidden overflow-y-auto">
          <div className="min-w-0 animate-fade-in">
            {children || <Outlet />}
          </div>
        </main>
      </div>
      <FloatingTimer />
      <SyncStatus />
    </div>
  );
}
