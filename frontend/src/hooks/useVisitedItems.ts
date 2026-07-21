import { useCallback, useEffect, useState } from "react";

const STORAGE_KEY = "qa-wiki-visited";
const CHANGE_EVENT = "qa-wiki-visited-changed";
const MAX_ITEMS = 20;

export interface VisitedItem {
  type: "space" | "certification" | "page";
  id: number;
  name: string;
  href: string;
  icon?: string;
  parentName?: string;
  timestamp: number;
}

export interface ExistingVisitedIds {
  spaceIds?: Set<number>;
  certificationIds?: Set<number>;
  pageIds?: Set<number>;
}

export function filterExistingVisitedItems(
  items: VisitedItem[],
  existingIds: ExistingVisitedIds
) {
  return items.filter((item) => {
    if (item.type === "space" && existingIds.spaceIds) {
      return existingIds.spaceIds.has(item.id);
    }
    if (item.type === "certification" && existingIds.certificationIds) {
      return existingIds.certificationIds.has(item.id);
    }
    if (item.type === "page" && existingIds.pageIds) {
      return existingIds.pageIds.has(item.id);
    }
    return true;
  });
}

function loadVisited(): VisitedItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    return JSON.parse(raw) as VisitedItem[];
  } catch {
    return [];
  }
}

function saveVisited(items: VisitedItem[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  window.dispatchEvent(new CustomEvent<VisitedItem[]>(CHANGE_EVENT, { detail: items }));
}

export function useVisitedItems() {
  const [items, setItems] = useState<VisitedItem[]>(loadVisited);

  useEffect(() => {
    const handleStorage = (event: StorageEvent) => {
      if (event.key === STORAGE_KEY) setItems(loadVisited());
    };
    const handleChange = (event: Event) => {
      setItems((event as CustomEvent<VisitedItem[]>).detail);
    };
    window.addEventListener("storage", handleStorage);
    window.addEventListener(CHANGE_EVENT, handleChange);
    return () => {
      window.removeEventListener("storage", handleStorage);
      window.removeEventListener(CHANGE_EVENT, handleChange);
    };
  }, []);

  const recordVisit = useCallback(
    (item: Omit<VisitedItem, "timestamp">) => {
      const filtered = loadVisited().filter(
        (visited) => !(visited.type === item.type && visited.id === item.id)
      );
      const next = [{ ...item, timestamp: Date.now() }, ...filtered].slice(0, MAX_ITEMS);
      saveVisited(next);
      setItems(next);
    },
    []
  );

  const clearVisited = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY);
    window.dispatchEvent(new CustomEvent<VisitedItem[]>(CHANGE_EVENT, { detail: [] }));
    setItems([]);
  }, []);

  const pruneVisitedItems = useCallback((existingIds: ExistingVisitedIds) => {
    const next = filterExistingVisitedItems(loadVisited(), existingIds);
    saveVisited(next);
    setItems(next);
  }, []);

  return { visitedItems: items, recordVisit, clearVisited, pruneVisitedItems };
}
