import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  Bug,
  Clock,
  FileText,
  Folder,
  Search,
  Star,
} from "lucide-react";
import { useAppStore } from "@/store/appStore";
import { useVisitedItems } from "@/hooks/useVisitedItems";
import {
  buildRecentItems,
  filterRecentItems,
  type RecentItem,
  type RecentSource,
} from "@/utils/recentItems";
import { cn } from "@/utils/cn";
import { useGtiStore } from "@/store/gtiStore";

const TABS: { id: RecentSource; label: string }[] = [
  { id: "work", label: "En lo que ha trabajado" },
  { id: "visits", label: "Con visitas" },
];

function RecentIcon({ item }: { item: RecentItem }) {
  if (item.type === "space") {
    return (
      <span className="text-lg leading-none">
        {item.icon || "📁"}
      </span>
    );
  }

  if (item.type === "page") {
    return <FileText className="w-5 h-5 text-blue-600" />;
  }

  return <Bug className="w-5 h-5 text-rose-500" />;
}

function formatDate(timestamp: number) {
  if (!timestamp) return "";
  return new Intl.DateTimeFormat("es-EC", {
    day: "numeric",
    month: "long",
  }).format(new Date(timestamp));
}

function RecentRow({ item }: { item: RecentItem }) {
  return (
    <Link
      to={item.href}
      className="group grid grid-cols-[48px_minmax(0,1fr)_120px] items-center gap-4 px-6 py-3 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-900/70 transition-colors"
    >
      <div className="w-10 h-10 rounded-lg bg-gray-100 dark:bg-gray-800 flex items-center justify-center shrink-0">
        <RecentIcon item={item} />
      </div>
      <div className="min-w-0">
        <p className="text-sm font-medium text-gray-900 dark:text-white truncate group-hover:text-blue-600 dark:group-hover:text-blue-400">
          {item.title}
        </p>
        <p className="text-xs text-gray-500 dark:text-gray-400 truncate mt-0.5">
          {item.context}
        </p>
      </div>
      <div className="flex items-center justify-end gap-2 text-xs text-gray-500 dark:text-gray-400">
        <div className="hidden sm:flex -space-x-1">
          <span className="w-6 h-6 rounded-full bg-red-600 text-white text-[10px] font-semibold flex items-center justify-center ring-2 ring-white dark:ring-gray-950">
            QA
          </span>
          <span className="w-6 h-6 rounded-full bg-sky-600 text-white text-[10px] font-semibold flex items-center justify-center ring-2 ring-white dark:ring-gray-950">
            DN
          </span>
        </div>
        <span className="whitespace-nowrap">{formatDate(item.timestamp)}</span>
      </div>
    </Link>
  );
}

export function RecentPage() {
  const [activeTab, setActiveTab] = useState<RecentSource>("work");
  const [query, setQuery] = useState("");
  const fetchedRef = useRef(false);
  const { spaces, fetchSpaces } = useAppStore();
  const certifications = useGtiStore((s) => s.certifications);
  const loadFromApi = useGtiStore((s) => s.loadFromApi);
  const { visitedItems, pruneVisitedItems } = useVisitedItems();

  useEffect(() => {
    if (fetchedRef.current) return;
    fetchedRef.current = true;

    Promise.all([fetchSpaces(), loadFromApi()]).then(() => {
      const state = useAppStore.getState();
      const gtiState = useGtiStore.getState();
      pruneVisitedItems({
        spaceIds: new Set(state.spaces.map((space) => space.id)),
        certificationIds: new Set(gtiState.certifications.map((cert) => cert.id)),
      });
    });
  }, [fetchSpaces, loadFromApi, pruneVisitedItems]);

  const items = useMemo(() => {
    return buildRecentItems({
      certifications,
      spaces,
      visitedItems,
      source: activeTab,
    });
  }, [activeTab, certifications, spaces, visitedItems]);

  const filteredItems = useMemo(
    () => filterRecentItems(items, query),
    [items, query]
  );

  return (
    <div className="min-h-full bg-white dark:bg-gray-950">
      <div className="px-8 pt-8 pb-0 border-b border-gray-200 dark:border-gray-800">
        <div className="max-w-6xl">
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
            Recientes
          </h1>
          <div className="flex items-center gap-6 mt-6">
            {TABS.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  "pb-2 text-sm font-medium border-b-2 transition-colors",
                  activeTab === tab.id
                    ? "border-blue-600 text-blue-600"
                    : "border-transparent text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-gray-200"
                )}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="max-w-6xl px-8 py-7">
        <label className="relative block w-full max-w-xs">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Filtrar por titulo"
            className="w-full h-10 pl-9 pr-3 rounded border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 text-sm text-gray-900 dark:text-white placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </label>

        <div className="mt-8">
          <p className="text-sm font-semibold text-gray-500 dark:text-gray-400 mb-4">
            Anteriores
          </p>
          {filteredItems.length > 0 ? (
            <div className="space-y-1">
              {filteredItems.map((item) => (
                <RecentRow key={item.id} item={item} />
              ))}
            </div>
          ) : (
            <div className="max-w-lg py-14 text-center border border-dashed border-gray-300 dark:border-gray-800 rounded-lg">
              {activeTab === "work" ? (
                <Clock className="w-10 h-10 mx-auto text-gray-300 dark:text-gray-600 mb-3" />
              ) : (
                <Star className="w-10 h-10 mx-auto text-gray-300 dark:text-gray-600 mb-3" />
              )}
              <p className="text-sm font-medium text-gray-900 dark:text-white">
                No hay elementos recientes
              </p>
              <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                Cuando abras espacios, paginas o certificaciones apareceran aqui.
              </p>
              <Link
                to="/spaces/manage"
                className="inline-flex items-center gap-2 mt-4 px-3 py-2 rounded bg-blue-600 text-white text-sm font-medium hover:bg-blue-700"
              >
                <Folder className="w-4 h-4" />
                Explorar espacios
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
