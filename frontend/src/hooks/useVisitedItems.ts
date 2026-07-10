import { useCallback, useEffect, useState } from "react";

const STORAGE_KEY = "qa-wiki-visited";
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
}

export function useVisitedItems() {
  const [items, setItems] = useState<VisitedItem[]>(loadVisited);

  useEffect(() => {
    const handler = () => setItems(loadVisited());
    window.addEventListener("storage", handler);
    return () => window.removeEventListener("storage", handler);
  }, []);

  const recordVisit = useCallback(
    (item: Omit<VisitedItem, "timestamp">) => {
      setItems((prev) => {
        const filtered = prev.filter(
          (v) => !(v.type === item.type && v.id === item.id)
        );
        const next = [{ ...item, timestamp: Date.now() }, ...filtered].slice(
          0,
          MAX_ITEMS
        );
        saveVisited(next);
        return next;
      });
    },
    []
  );

  const clearVisited = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY);
    setItems([]);
  }, []);

  const pruneVisitedItems = useCallback((existingIds: ExistingVisitedIds) => {
    setItems((prev) => {
      const next = filterExistingVisitedItems(prev, existingIds);
      saveVisited(next);
      return next;
    });
  }, []);

  return { visitedItems: items, recordVisit, clearVisited, pruneVisitedItems };
}
