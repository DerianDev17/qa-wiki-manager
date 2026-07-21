import { useState, useCallback, useEffect } from "react";

const STORAGE_KEY = "qa_wiki_favorites";
const CHANGE_EVENT = "qa-wiki-favorites-changed";

export interface FavoriteItem {
  type: "certification" | "test-case" | "evidence" | "report" | "board" | "template" | "space";
  id: number;
  name: string;
  subtitle?: string;
  route?: string;
  icon?: string;
  parentName?: string;
  href?: string;
  createdAt?: number;
}

function loadFavorites(): FavoriteItem[] {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    return stored ? JSON.parse(stored) : [];
  } catch {
    return [];
  }
}

function saveFavorites(items: FavoriteItem[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  window.dispatchEvent(new CustomEvent<FavoriteItem[]>(CHANGE_EVENT, { detail: items }));
}

export function useFavorites() {
  const [favorites, setFavorites] = useState<FavoriteItem[]>(loadFavorites);

  useEffect(() => {
    const handleStorage = (event: StorageEvent) => {
      if (event.key === STORAGE_KEY) setFavorites(loadFavorites());
    };
    const handleChange = (event: Event) => {
      setFavorites((event as CustomEvent<FavoriteItem[]>).detail);
    };
    window.addEventListener("storage", handleStorage);
    window.addEventListener(CHANGE_EVENT, handleChange);
    return () => {
      window.removeEventListener("storage", handleStorage);
      window.removeEventListener(CHANGE_EVENT, handleChange);
    };
  }, []);

  const toggleFavorite = useCallback((item: FavoriteItem) => {
    const current = loadFavorites();
    const exists = current.some((favorite) => favorite.type === item.type && favorite.id === item.id);
    const next = exists
      ? current.filter((favorite) => !(favorite.type === item.type && favorite.id === item.id))
      : [item, ...current];
    saveFavorites(next);
    setFavorites(next);
  }, []);

  const isFavorite = useCallback(
    (type: string, id: number) => favorites.some((f) => f.type === type && f.id === id),
    [favorites]
  );

  const clearFavorites = useCallback(() => {
    saveFavorites([]);
    setFavorites([]);
  }, []);

  const removeFavorite = useCallback((type: string, id: number) => {
    const next = loadFavorites().filter((favorite) => !(favorite.type === type && favorite.id === id));
    saveFavorites(next);
    setFavorites(next);
  }, []);

  return { favorites, toggleFavorite, isFavorite, clearFavorites, removeFavorite };
}
