import { useState, useCallback, useEffect } from "react";

const STORAGE_KEY = "qa_wiki_favorites";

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

export function useFavorites() {
  const [favorites, setFavorites] = useState<FavoriteItem[]>(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      return stored ? JSON.parse(stored) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(favorites));
  }, [favorites]);

  const toggleFavorite = useCallback((item: FavoriteItem) => {
    setFavorites((prev) => {
      const exists = prev.some((f) => f.type === item.type && f.id === item.id);
      if (exists) {
        return prev.filter((f) => !(f.type === item.type && f.id === item.id));
      }
      return [item, ...prev];
    });
  }, []);

  const isFavorite = useCallback(
    (type: string, id: number) => favorites.some((f) => f.type === type && f.id === id),
    [favorites]
  );

  const clearFavorites = useCallback(() => {
    setFavorites([]);
  }, []);

  const removeFavorite = useCallback((type: string, id: number) => {
    setFavorites((prev) => prev.filter((f) => !(f.type === type && f.id === id)));
  }, []);

  return { favorites, toggleFavorite, isFavorite, clearFavorites, removeFavorite };
}
