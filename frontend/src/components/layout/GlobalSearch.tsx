import { useState, useEffect, useRef, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { Search, FileText, Command } from "lucide-react";
import { useGtiStore } from "@/store/gtiStore";
import { cn } from "@/utils/cn";
import { useClickOutside } from "@/hooks/useClickOutside";
import type { GtiCertification } from "@/types";

export function GlobalSearch() {
  const navigate = useNavigate();
  const certifications = useGtiStore((s) => s.certifications);
  const loadFromApi = useGtiStore((s) => s.loadFromApi);
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [results, setResults] = useState<GtiCertification[]>([]);
  const [selectedIndex, setSelectedIndex] = useState(-1);
  const inputRef = useRef<HTMLInputElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout>>();
  const fetchedRef = useRef(false);

  useEffect(() => {
    if (certifications.length === 0 && !fetchedRef.current) {
      fetchedRef.current = true;
      loadFromApi();
    }
  }, [certifications.length, loadFromApi]);

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      const q = query.toLowerCase().trim();
      if (!q) {
        setResults([]);
        setOpen(false);
        return;
      }
      const filtered = certifications.filter(
        (c) =>
          c.nombre.toLowerCase().includes(q) ||
          c.codigoRequerimiento.toLowerCase().includes(q) ||
          c.solicitante?.toLowerCase().includes(q) ||
          c.responsableFuncional?.toLowerCase().includes(q)
      );
      setResults(filtered);
      setOpen(filtered.length > 0 || q.length > 0);
      setSelectedIndex(-1);
    }, 200);
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [query, certifications]);

  useEffect(() => {
    if (!open) setSelectedIndex(-1);
  }, [open]);

  useClickOutside([dropdownRef, inputRef] as const, () => setOpen(false));

  const handleSelect = useCallback(
    (cert: GtiCertification) => {
      setQuery("");
      setOpen(false);
      navigate(`/certifications/${cert.id}`);
    },
    [navigate]
  );

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!open) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setSelectedIndex((prev) => (prev < results.length - 1 ? prev + 1 : 0));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setSelectedIndex((prev) => (prev > 0 ? prev - 1 : results.length - 1));
    } else if (e.key === "Enter" && selectedIndex >= 0) {
      e.preventDefault();
      handleSelect(results[selectedIndex]);
    } else if (e.key === "Escape") {
      setOpen(false);
      inputRef.current?.blur();
    }
  };

  return (
    <div className="relative w-full max-w-2xl">
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" aria-hidden="true" />
        <label htmlFor="global-search-input" className="sr-only">Buscar certificaciones</label>
        <input
          id="global-search-input"
          ref={inputRef}
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onFocus={() => {
            if (query.trim() && results.length > 0) setOpen(true);
          }}
          onKeyDown={handleKeyDown}
          placeholder="Buscar..."
          aria-label="Buscar certificaciones"
          className="w-full h-8 pl-9 pr-16 text-sm bg-gray-100 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-md text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500/40 focus:border-blue-500 transition-all"
        />
        {!query && (
          <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-0.5 pointer-events-none">
            <kbd className="hidden sm:inline-flex items-center h-5 px-1.5 text-[10px] font-medium text-gray-400 dark:text-gray-500 bg-gray-200/50 dark:bg-gray-700/50 rounded border border-gray-300/50 dark:border-gray-600/50 leading-none">
              <Command className="w-2.5 h-2.5 mr-0.5" />K
            </kbd>
          </div>
        )}
      </div>

      {open && (
        <div
          ref={dropdownRef}
          className="absolute top-full left-0 right-0 mt-1.5 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl shadow-lg z-50 overflow-hidden"
        >
          {results.length > 0 ? (
            <div className="py-1 max-h-80 overflow-y-auto">
              <div className="px-4 py-1.5 text-[11px] font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wider">
                Certificaciones
              </div>
              {results.map((cert, index) => (
                <button
                  key={cert.id}
                  onClick={() => handleSelect(cert)}
                  className={cn(
                    "w-full flex items-center gap-3 px-4 py-2.5 text-left transition-colors",
                    index === selectedIndex
                      ? "bg-blue-50 dark:bg-blue-900/20"
                      : "hover:bg-gray-50 dark:hover:bg-gray-800"
                  )}
                >
                  <FileText className="w-4 h-4 text-blue-500 shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900 dark:text-white truncate">
                      {cert.nombre}
                    </p>
                    <p className="text-xs text-gray-500 dark:text-gray-400 truncate">
                      {cert.codigoRequerimiento} - {cert.estado.replace(/_/g, " ")}
                      {cert.responsableFuncional && ` - ${cert.responsableFuncional}`}
                    </p>
                  </div>
                  {cert.testerQA && (
                    <span className="text-xs text-gray-400 shrink-0">
                      {cert.testerQA}
                    </span>
                  )}
                </button>
              ))}
            </div>
          ) : (
            <div className="px-4 py-6 text-center">
              <Search className="w-6 h-6 mx-auto text-gray-300 dark:text-gray-600 mb-2" />
              <p className="text-sm text-gray-500 dark:text-gray-400">
                No se encontraron certificaciones
              </p>
              <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">
                Intenta con otro término de búsqueda
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

