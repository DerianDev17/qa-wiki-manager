import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Tag,
  Search,
  Shield,
  Bug,
  CheckCircle2,
  X,
  Plus,
} from "lucide-react";
import { useGtiStore } from "@/store/gtiStore";
import { GTI_LABEL_OPTIONS } from "@/types";
import { STATUS_LABELS, STATUS_COLORS } from "@/pages/certifications/constants";
import { cn } from "@/utils/cn";

type FilterType = "all" | "certification" | "test-case" | "defect";

const TAG_COLORS: Record<string, string> = {
  VCAS: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300",
  QA: "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300",
  Certificacion: "bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300",
  Produccion: "bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-300",
  Regresion: "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300",
  Automatizacion: "bg-cyan-100 text-cyan-700 dark:bg-cyan-900/30 dark:text-cyan-300",
  Urgente: "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300",
  Bloqueante: "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300",
  "Pendiente ambiente": "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-300",
  "Requiere informacion": "bg-indigo-100 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-300",
  Escalado: "bg-rose-100 text-rose-700 dark:bg-rose-900/30 dark:text-rose-300",
  "En revision": "bg-violet-100 text-violet-700 dark:bg-violet-900/30 dark:text-violet-300",
};

const TYPE_ICONS: Record<string, React.ElementType> = {
  certification: Shield,
  "test-case": CheckCircle2,
  defect: Bug,
};

const TYPE_LABELS: Record<string, string> = {
  certification: "Certificacion",
  "test-case": "Caso de prueba",
  defect: "Defecto",
};

interface LabeledItem {
  id: number;
  name: string;
  type: FilterType;
  href: string;
  labels: string[];
  statusLabel: string;
  statusColor: string;
  parentName?: string;
}

export function LabelsPage() {
  const navigate = useNavigate();
  const { certifications, testCases, defects } = useGtiStore();
  const [filter, setFilter] = useState<FilterType>("all");
  const [query, setQuery] = useState("");
  const [selectedLabel, setSelectedLabel] = useState<string | null>(null);

  const allItems = useMemo(() => {
    const items: LabeledItem[] = [];

    for (const cert of certifications) {
      const labels = cert.etiquetas || [];
      items.push({
        id: cert.id,
        name: cert.nombre,
        type: "certification",
        href: `/certifications/${cert.id}`,
        labels,
        statusLabel:
          STATUS_LABELS[cert.estado as keyof typeof STATUS_LABELS] || cert.estado,
        statusColor:
          STATUS_COLORS[cert.estado as keyof typeof STATUS_COLORS] || "",
        parentName: cert.codigoRequerimiento,
      });
    }

    for (const tc of testCases) {
      const cert = certifications.find((c) => c.id === tc.certificationId);
      const labels = tc.etiquetas || [];
      items.push({
        id: tc.id,
        name: tc.nombre,
        type: "test-case",
        href: `/test-cases/${tc.id}`,
        labels,
        statusLabel: tc.estado,
        statusColor: "",
        parentName: cert?.nombre,
      });
    }

    for (const d of defects) {
      const cert = certifications.find((c) => c.id === d.certificationId);
      const labels = d.etiquetas || [];
      items.push({
        id: d.id,
        name: d.descripcion?.substring(0, 60) || `Defecto ${d.identificador}`,
        type: "defect",
        href: `/certifications/${d.certificationId}`,
        labels,
        statusLabel: d.estado,
        statusColor: "",
        parentName: cert?.nombre,
      });
    }

    return items;
  }, [certifications, testCases, defects]);

  const labelCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const item of allItems) {
      for (const label of item.labels) {
        counts[label] = (counts[label] || 0) + 1;
      }
    }
    return counts;
  }, [allItems]);

  const filteredItems = useMemo(() => {
    let items = allItems;

    if (selectedLabel) {
      items = items.filter((i) => i.labels.includes(selectedLabel));
    }

    if (filter !== "all") {
      items = items.filter((i) => i.type === filter);
    }

    if (query.trim()) {
      const q = query.toLowerCase();
      items = items.filter(
        (i) =>
          i.name.toLowerCase().includes(q) ||
          i.labels.some((l) => l.toLowerCase().includes(q))
      );
    }

    items = items.filter((i) => i.labels.length > 0 || selectedLabel === null);

    if (selectedLabel === null) {
      items = items.filter((i) => i.labels.length > 0);
    }

    return items;
  }, [allItems, filter, query, selectedLabel]);

  const sortedLabels = useMemo(() => {
    return Object.entries(labelCounts)
      .sort(([, a], [, b]) => b - a)
      .map(([label, count]) => ({ label, count }));
  }, [labelCounts]);

  return (
    <div className="min-h-full bg-white dark:bg-gray-950">
      <div className="px-8 pt-8 pb-0 border-b border-gray-200 dark:border-gray-800">
        <div className="max-w-6xl">
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
            Etiquetas
          </h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
            Organiza y filtra certificaciones, casos y defectos por etiquetas
          </p>
        </div>

        <div className="flex items-center gap-6 mt-6">
          <button
            onClick={() => {
              setFilter("all");
              setSelectedLabel(null);
            }}
            className={cn(
              "pb-2 text-sm font-medium border-b-2 transition-colors",
              filter === "all" && selectedLabel === null
                ? "border-blue-600 text-blue-600"
                : "border-transparent text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-gray-200"
            )}
          >
            Todas
          </button>
          <button
            onClick={() => setFilter("certification")}
            className={cn(
              "pb-2 text-sm font-medium border-b-2 transition-colors",
              filter === "certification"
                ? "border-blue-600 text-blue-600"
                : "border-transparent text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-gray-200"
            )}
          >
            Certificaciones
          </button>
          <button
            onClick={() => setFilter("test-case")}
            className={cn(
              "pb-2 text-sm font-medium border-b-2 transition-colors",
              filter === "test-case"
                ? "border-blue-600 text-blue-600"
                : "border-transparent text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-gray-200"
            )}
          >
            Casos de prueba
          </button>
          <button
            onClick={() => setFilter("defect")}
            className={cn(
              "pb-2 text-sm font-medium border-b-2 transition-colors",
              filter === "defect"
                ? "border-blue-600 text-blue-600"
                : "border-transparent text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-gray-200"
            )}
          >
            Defectos
          </button>
        </div>
      </div>

      <div className="max-w-6xl px-8 py-6">
        <div className="flex gap-8">
          {/* Sidebar de etiquetas */}
          <div className="w-56 shrink-0">
            <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">
              Etiquetas ({sortedLabels.length})
            </h3>
            <div className="space-y-1">
              <button
                onClick={() => setSelectedLabel(null)}
                className={cn(
                  "w-full flex items-center justify-between px-3 py-2 rounded-lg text-left text-sm transition-colors",
                  selectedLabel === null
                    ? "bg-blue-50 dark:bg-blue-950/30 text-blue-700 dark:text-blue-300 font-medium"
                    : "text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-900"
                )}
              >
                <span>Todas las etiquetas</span>
                <span className="text-xs text-gray-400">
                  {Object.values(labelCounts).reduce((a, b) => a + b, 0)}
                </span>
              </button>
              {sortedLabels.map(({ label, count }) => (
                <button
                  key={label}
                  onClick={() =>
                    setSelectedLabel(selectedLabel === label ? null : label)
                  }
                  className={cn(
                    "w-full flex items-center justify-between px-3 py-2 rounded-lg text-left text-sm transition-colors",
                    selectedLabel === label
                      ? "bg-blue-50 dark:bg-blue-950/30 text-blue-700 dark:text-blue-300 font-medium"
                      : "text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-900"
                  )}
                >
                  <span className="flex items-center gap-2">
                    <span
                      className={cn(
                        "inline-flex px-1.5 py-0.5 rounded text-[10px] font-semibold",
                        TAG_COLORS[label] ||
                          "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300"
                      )}
                    >
                      {label}
                    </span>
                  </span>
                  <span className="text-xs text-gray-400">{count}</span>
                </button>
              ))}
            </div>

            {sortedLabels.length === 0 && (
              <div className="mt-4 p-4 rounded-lg border border-dashed border-gray-300 dark:border-gray-700">
                <Tag className="w-5 h-5 mx-auto text-gray-300 dark:text-gray-600 mb-2" />
                <p className="text-xs text-gray-500 dark:text-gray-400 text-center">
                  Aun no hay etiquetas asignadas
                </p>
              </div>
            )}
          </div>

          {/* Contenido principal */}
          <div className="flex-1 min-w-0">
            <label className="relative block w-full max-w-xs mb-4">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Buscar por nombre o etiqueta"
                className="w-full h-10 pl-9 pr-3 rounded border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 text-sm text-gray-900 dark:text-white placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </label>

            {selectedLabel && (
              <div className="flex items-center gap-2 mb-4 px-3 py-2 bg-blue-50 dark:bg-blue-950/20 rounded-lg border border-blue-200 dark:border-blue-800">
                <span className="text-sm text-blue-700 dark:text-blue-300">
                  Filtrando por:
                </span>
                <span
                  className={cn(
                    "inline-flex px-2 py-0.5 rounded text-xs font-semibold",
                    TAG_COLORS[selectedLabel] ||
                      "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300"
                  )}
                >
                  {selectedLabel}
                </span>
                <button
                  onClick={() => setSelectedLabel(null)}
                  className="ml-1 p-0.5 text-blue-500 hover:text-blue-700 dark:text-blue-400"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {filteredItems.length > 0 ? (
              <div className="space-y-1">
                {filteredItems.map((item) => {
                  const Icon = TYPE_ICONS[item.type] || Shield;
                  return (
                    <div
                      key={`${item.type}-${item.id}`}
                      onClick={() => navigate(item.href)}
                      className="group grid grid-cols-[40px_minmax(0,1fr)_auto] items-center gap-3 px-4 py-3 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-900/70 transition-colors cursor-pointer"
                    >
                      <div className="w-10 h-10 rounded-lg bg-gray-100 dark:bg-gray-800 flex items-center justify-center shrink-0">
                        <Icon className="w-5 h-5 text-gray-500 dark:text-gray-400" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-gray-900 dark:text-white truncate group-hover:text-blue-600 dark:group-hover:text-blue-400">
                          {item.name}
                        </p>
                        <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                          <span className="text-xs text-gray-400 dark:text-gray-500">
                            {TYPE_LABELS[item.type]}
                          </span>
                          {item.parentName && (
                            <>
                              <span className="text-xs text-gray-300 dark:text-gray-600">
                                ·
                              </span>
                              <span className="text-xs text-gray-400 dark:text-gray-500 truncate max-w-[200px]">
                                {item.parentName}
                              </span>
                            </>
                          )}
                        </div>
                        <div className="flex items-center gap-1.5 mt-1.5 flex-wrap">
                          {item.labels.map((label) => (
                            <span
                              key={label}
                              className={cn(
                                "inline-flex px-1.5 py-0.5 rounded text-[10px] font-semibold",
                                TAG_COLORS[label] ||
                                  "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300"
                              )}
                            >
                              {label}
                            </span>
                          ))}
                        </div>
                      </div>
                      {item.statusLabel && (
                        <span
                          className={cn(
                            "hidden sm:inline-flex px-2 py-0.5 rounded text-xs font-medium shrink-0",
                            item.statusColor ||
                              "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300"
                          )}
                        >
                          {item.statusLabel}
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="max-w-lg py-14 text-center border border-dashed border-gray-300 dark:border-gray-800 rounded-lg">
                <Tag className="w-10 h-10 mx-auto text-gray-300 dark:text-gray-600 mb-3" />
                <p className="text-sm font-medium text-gray-900 dark:text-white">
                  {allItems.filter((i) => i.labels.length > 0).length === 0
                    ? "No hay elementos con etiquetas"
                    : "Sin resultados"}
                </p>
                <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                  {allItems.filter((i) => i.labels.length > 0).length === 0
                    ? "Asigna etiquetas a certificaciones, casos de prueba o defectos desde su pagina de detalle."
                    : "Intenta con otro filtro o etiqueta."}
                </p>
                {allItems.filter((i) => i.labels.length > 0).length === 0 && (
                  <button
                    onClick={() => navigate("/certifications")}
                    className="inline-flex items-center gap-2 mt-4 px-3 py-2 rounded bg-blue-600 text-white text-sm font-medium hover:bg-blue-700"
                  >
                    <Shield className="w-4 h-4" />
                    Ver certificaciones
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}