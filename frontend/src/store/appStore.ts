import { create } from "zustand";
import { api } from "@/services/api";
import type { Space, Page, PageTree, Certification, TestCase } from "@/types";

const FAVORITES_KEY = "qa_wiki_favorite_spaces";

function loadFavorites(): Set<number> {
  try {
    const stored = localStorage.getItem(FAVORITES_KEY);
    return new Set(stored ? JSON.parse(stored) : []);
  } catch {
    return new Set<number>();
  }
}

function saveFavorites(favorites: Set<number>) {
  localStorage.setItem(FAVORITES_KEY, JSON.stringify([...favorites]));
}

interface AppState {
  currentSpace: Space | null;
  currentPage: Page | null;
  currentCertification: Certification | null;
  spaces: Space[];
  pages: PageTree[];
  certifications: (Certification & { total_cases?: number; approved_cases?: number })[];
  loading: boolean;
  sidebarOpen: boolean;
  error: string | null;
  favoriteSpaces: Set<number>;

  setCurrentSpace: (space: Space | null) => void;
  setCurrentPage: (page: Page | null) => void;
  setCurrentCertification: (cert: Certification | null) => void;
  setSidebarOpen: (open: boolean) => void;
  setError: (error: string | null) => void;
  clearError: () => void;
  toggleFavoriteSpace: (spaceId: number) => void;
  isFavoriteSpace: (spaceId: number) => boolean;

  fetchSpaces: () => Promise<void>;
  fetchCertifications: () => Promise<void>;
  fetchSpacePages: (spaceId: number) => Promise<void>;
  fetchAllInitial: () => Promise<void>;
}

function getErrorMessage(error: unknown): string {
  if (error instanceof Error) return error.message;
  if (typeof error === "string") return error;
  return "An unexpected error occurred";
}

export const useAppStore = create<AppState>((set, get) => ({
  currentSpace: null,
  currentPage: null,
  currentCertification: null,
  spaces: [],
  pages: [],
  certifications: [],
  loading: false,
  sidebarOpen: true,
  error: null,
  favoriteSpaces: loadFavorites(),

  setCurrentSpace: (space) => set({ currentSpace: space }),
  setCurrentPage: (page) => set({ currentPage: page }),
  setCurrentCertification: (cert) => set({ currentCertification: cert }),
  setSidebarOpen: (open) => set({ sidebarOpen: open }),
  setError: (error) => set({ error }),
  clearError: () => set({ error: null }),

  toggleFavoriteSpace: (spaceId: number) => {
    const prev = get().favoriteSpaces;
    const next = new Set(prev);
    if (next.has(spaceId)) {
      next.delete(spaceId);
    } else {
      next.add(spaceId);
    }
    saveFavorites(next);
    set({ favoriteSpaces: next });
  },

  isFavoriteSpace: (spaceId: number) => {
    return get().favoriteSpaces.has(spaceId);
  },

  fetchSpaces: async () => {
    set({ loading: true, error: null });
    try {
      const spaces = await api.spaces.getAll();
      set({ spaces, loading: false });
    } catch (error) {
      const message = getErrorMessage(error);
      console.error("Failed to fetch spaces:", message);
      set({ loading: false, error: message });
    }
  },

  fetchCertifications: async () => {
    set({ loading: true, error: null });
    try {
      const certs = await api.certifications.getAll();
      set({ certifications: certs, loading: false });
    } catch (error) {
      const message = getErrorMessage(error);
      console.error("Failed to fetch certifications:", message);
      set({ loading: false, error: message });
    }
  },

  fetchSpacePages: async (spaceId: number) => {
    set({ loading: true, error: null });
    try {
      const pages = await api.pages.getTree(spaceId);
      set({ pages, loading: false });
    } catch (error) {
      const message = getErrorMessage(error);
      console.error("Failed to fetch pages:", message);
      set({ loading: false, error: message });
    }
  },

  fetchAllInitial: async () => {
    set({ loading: true, error: null });
    try {
      const [spaces, certs] = await Promise.all([
        api.spaces.getAll(),
        api.certifications.getAll()
      ]);
      set({ spaces, certifications: certs, loading: false });
    } catch (error) {
      const message = getErrorMessage(error);
      console.error("Failed to fetch initial data:", message);
      set({ loading: false, error: message });
    }
  }
}));