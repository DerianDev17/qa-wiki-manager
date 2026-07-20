import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  Archive,
  CheckCircle2,
  Download,
  FileSearch,
  FileText,
  FolderOpen,
  Loader2,
  RefreshCw,
  Search,
} from "lucide-react";
import { api } from "@/services/api";
import type {
  GtiDocumentationCertification,
  GtiDocumentationGenerateResponse,
  GtiDocumentationPreview,
} from "@/types";

const DEFAULT_TEMPLATE_PATH = "";

function percent(value: number, total: number) {
  if (total === 0) return 0;
  return Math.round((value / total) * 100);
}

function formatBytes(size: number) {
  if (!size) return "0 KB";
  if (size < 1024 * 1024) return `${Math.ceil(size / 1024)} KB`;
  return `${(size / (1024 * 1024)).toFixed(1)} MB`;
}

export function GtiEvidenceDocumentationPage() {
  const [certifications, setCertifications] = useState<GtiDocumentationCertification[]>([]);
  const [selectedCertId, setSelectedCertId] = useState<number | null>(null);
  const [outputDir, setOutputDir] = useState("");
  const [templatePath, setTemplatePath] = useState(DEFAULT_TEMPLATE_PATH);
  const [includeMissing, setIncludeMissing] = useState(true);
  const [search, setSearch] = useState("");
  const [loadingCerts, setLoadingCerts] = useState(false);
  const [previewing, setPreviewing] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [preview, setPreview] = useState<GtiDocumentationPreview | null>(null);
  const [result, setResult] = useState<GtiDocumentationGenerateResponse | null>(null);
  const [error, setError] = useState("");

  const handleBrowseFolder = async () => {
    try {
      const handle = await window.showDirectoryPicker();
      setOutputDir((prev) => {
        const base = prev.split(/[\\/]/).slice(0, -1).join("\\");
        return base ? `${base}\\${handle.name}` : handle.name;
      });
    } catch {
      // user cancelled
    }
  };

  const selectedCert = certifications.find((cert) => cert.id === selectedCertId) || null;
  const filteredCertifications = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return certifications;
    return certifications.filter((cert) =>
      `${cert.codigoRequerimiento} ${cert.nombre} ${cert.testerQA}`.toLowerCase().includes(term)
    );
  }, [certifications, search]);

  const loadCertifications = async () => {
    try {
      setError("");
      setLoadingCerts(true);
      const data = await api.gti.documentation.getCompletedCertifications();
      setCertifications(data);
      setSelectedCertId((current) => current ?? data[0]?.id ?? null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudieron cargar las certificaciones terminadas.");
    } finally {
      setLoadingCerts(false);
    }
  };

  useEffect(() => {
    loadCertifications();
  }, []);

  const runPreview = async () => {
    if (!selectedCertId) return;
    try {
      setError("");
      setResult(null);
      setPreviewing(true);
      const data = await api.gti.documentation.preview({
        certification_id: selectedCertId,
        evidence_root: outputDir,
        output_dir: outputDir,
        template_path: templatePath,
        include_cases_without_evidence: includeMissing,
      });
      setPreview(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo previsualizar la documentacion.");
    } finally {
      setPreviewing(false);
    }
  };

  const runGenerate = async () => {
    if (!selectedCertId) return;
    try {
      setError("");
      setGenerating(true);
      const data = await api.gti.documentation.generate({
        certification_id: selectedCertId,
        evidence_root: outputDir,
        output_dir: outputDir,
        template_path: templatePath,
        include_cases_without_evidence: includeMissing,
      });
      setResult(data);
      setPreview((current) => current ? { ...current, summary: data.summary } : current);
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo generar la documentacion.");
    } finally {
      setGenerating(false);
    }
  };

  const summary = preview?.summary;
  const completion = summary ? percent(summary.cases_with_evidence, summary.total_cases) : 0;

  return (
    <div className="py-6 px-4 max-w-7xl mx-auto">
      <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300">
            <Archive className="h-3.5 w-3.5" />
            Certificaciones finalizadas
          </div>
          <h1 className="mt-3 text-2xl font-bold text-gray-950 dark:text-white">Documentacion de evidencias</h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Genera los Word de evidencia desde la plantilla oficial usando casos, request, response y archivos del repositorio compartido.
          </p>
        </div>
        <button
          onClick={loadCertifications}
          disabled={loadingCerts}
          className="inline-flex items-center justify-center gap-2 rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50 disabled:opacity-60 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200 dark:hover:bg-gray-800"
        >
          {loadingCerts ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
          Actualizar
        </button>
      </div>

      {error && (
        <div className="mb-5 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900/60 dark:bg-red-950/30 dark:text-red-300">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="grid gap-5 xl:grid-cols-[390px_1fr]">
        <section className="rounded-lg border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-gray-900 dark:text-white">Certificacion</h2>
            <span className="text-xs text-gray-500">{certifications.length} disponibles</span>
          </div>
          <div className="relative mb-3">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Buscar por codigo, nombre o tester"
              className="w-full rounded-lg border border-gray-300 bg-white py-2 pl-9 pr-3 text-sm text-gray-900 outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 dark:border-gray-700 dark:bg-gray-950 dark:text-white"
            />
          </div>

          <div className="max-h-[520px] space-y-2 overflow-y-auto pr-1">
            {filteredCertifications.map((cert) => (
              <button
                key={cert.id}
                onClick={() => {
                  setSelectedCertId(cert.id);
                  setPreview(null);
                  setResult(null);
                }}
                className={`w-full rounded-lg border p-3 text-left transition-colors ${
                  selectedCertId === cert.id
                    ? "border-emerald-500 bg-emerald-50 dark:border-emerald-500 dark:bg-emerald-950/30"
                    : "border-gray-200 bg-white hover:border-gray-300 hover:bg-gray-50 dark:border-gray-800 dark:bg-gray-950 dark:hover:border-gray-700 dark:hover:bg-gray-900"
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-gray-900 dark:text-white">{cert.nombre}</p>
                    <p className="mt-1 font-mono text-xs text-gray-500 dark:text-gray-400">{cert.codigoRequerimiento || "Sin codigo"}</p>
                  </div>
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />
                </div>
                <div className="mt-3 flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
                  <span>{cert.testerQA || "Sin tester"}</span>
                  <span>{cert.fechaFin || cert.fechaInicio || "Sin fecha"}</span>
                </div>
              </button>
            ))}
          </div>
        </section>

        <section className="space-y-5">
          <div className="rounded-lg border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
            <div className="grid gap-4 lg:grid-cols-2">
              <label className="block">
                <span className="mb-1.5 flex items-center gap-2 text-sm font-medium text-gray-700 dark:text-gray-300">
                  <FolderOpen className="h-4 w-4" />
                  Carpeta de salida (evidencias y DOCX)
                </span>
                <div className="flex flex-col gap-2 sm:flex-row">
                  <input
                    value={outputDir}
                    onChange={(event) => setOutputDir(event.target.value)}
                    placeholder="C:\\Users\\...\\OneDrive\\INFORMES QA\\Evidencias QA"
                    className="flex-1 rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 dark:border-gray-700 dark:bg-gray-950 dark:text-white"
                  />
                  <button
                    type="button"
                    onClick={handleBrowseFolder}
                    className="inline-flex w-full shrink-0 items-center justify-center gap-1.5 rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-950 dark:text-gray-200 dark:hover:bg-gray-800 sm:w-auto"
                  >
                    <FolderOpen className="h-4 w-4" />
                    Seleccionar
                  </button>
                </div>
              </label>
              <label className="block">
                <span className="mb-1.5 flex items-center gap-2 text-sm font-medium text-gray-700 dark:text-gray-300">
                  <FileText className="h-4 w-4" />
                  Plantilla Word
                </span>
                <input
                  value={templatePath}
                  onChange={(event) => setTemplatePath(event.target.value)}
                  placeholder="Vacío: usa la plantilla incluida en el proyecto"
                  className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 dark:border-gray-700 dark:bg-gray-950 dark:text-white"
                />
                <span className="mt-1 block text-xs text-gray-500 dark:text-gray-400">
                  Deja este campo vacío para usar backend/assets/plantilla.docx.
                </span>
              </label>
            </div>

            <div className="mt-4 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
              <label className="inline-flex items-center gap-2 text-sm text-gray-600 dark:text-gray-300">
                <input
                  type="checkbox"
                  checked={includeMissing}
                  onChange={(event) => setIncludeMissing(event.target.checked)}
                  className="h-4 w-4 rounded border-gray-300 text-emerald-600 focus:ring-emerald-500"
                />
                Generar tambien casos sin evidencia encontrada
              </label>
              <div className="flex flex-col gap-2 sm:flex-row">
                <button
                  onClick={runPreview}
                  disabled={!selectedCert || previewing}
                  className="inline-flex items-center justify-center gap-2 rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50 disabled:opacity-60 dark:border-gray-700 dark:bg-gray-950 dark:text-gray-200 dark:hover:bg-gray-800"
                >
                  {previewing ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileSearch className="h-4 w-4" />}
                  Previsualizar
                </button>
                <button
                  onClick={runGenerate}
                  disabled={!selectedCert || generating}
                  className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-600 px-3 py-2 text-sm font-medium text-white transition-colors hover:bg-emerald-700 disabled:opacity-60"
                >
                  {generating ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileText className="h-4 w-4" />}
                  Generar Word
                </button>
              </div>
            </div>
          </div>

          {selectedCert && (
            <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
              <div className="rounded-lg border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
                <p className="text-xs text-gray-500">Seleccionada</p>
                <p className="mt-1 truncate text-sm font-semibold text-gray-900 dark:text-white">{selectedCert.nombre}</p>
              </div>
              <div className="rounded-lg border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
                <p className="text-xs text-gray-500">Casos</p>
                <p className="mt-1 text-xl font-bold text-gray-900 dark:text-white">{summary?.total_cases ?? selectedCert.totalCases}</p>
              </div>
              <div className="rounded-lg border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
                <p className="text-xs text-gray-500">Con evidencia</p>
                <p className="mt-1 text-xl font-bold text-emerald-600">{summary?.cases_with_evidence ?? 0}</p>
              </div>
              <div className="rounded-lg border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
                <p className="text-xs text-gray-500">Cobertura</p>
                <p className="mt-1 text-xl font-bold text-gray-900 dark:text-white">{completion}%</p>
              </div>
            </div>
          )}

          {preview && (
            <div className="rounded-lg border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900">
              <div className="flex items-center justify-between border-b border-gray-200 px-4 py-3 dark:border-gray-800">
                <div>
                  <h2 className="text-sm font-semibold text-gray-900 dark:text-white">Revision de casos</h2>
                  <p className="text-xs text-gray-500">
                    Request {preview.summary.cases_with_request}/{preview.summary.total_cases} / Response {preview.summary.cases_with_response}/{preview.summary.total_cases} / Evidencia {preview.summary.cases_with_evidence}/{preview.summary.total_cases}
                  </p>
                </div>
                <div className="h-2 w-32 overflow-hidden rounded-full bg-gray-200 dark:bg-gray-800">
                  <div className="h-full bg-emerald-500" style={{ width: `${completion}%` }} />
                </div>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500 dark:bg-gray-950 dark:text-gray-400">
                    <tr>
                      <th className="px-4 py-3 text-left font-semibold">Caso</th>
                      <th className="px-4 py-3 text-left font-semibold">Nombre</th>
                      <th className="px-4 py-3 text-center font-semibold">REQ</th>
                      <th className="px-4 py-3 text-center font-semibold">RESP</th>
                      <th className="px-4 py-3 text-left font-semibold">Evidencia</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                    {preview.cases.map((item) => (
                      <tr key={item.test_case_id} className="align-top">
                        <td className="px-4 py-3 font-mono text-xs text-gray-700 dark:text-gray-300">{item.identificador}</td>
                        <td className="px-4 py-3 text-gray-900 dark:text-white">{item.nombre || "Sin titulo"}</td>
                        <td className="px-4 py-3 text-center">
                          <CheckCircle2 className={`mx-auto h-4 w-4 ${item.has_request ? "text-emerald-500" : "text-gray-300"}`} />
                        </td>
                        <td className="px-4 py-3 text-center">
                          <CheckCircle2 className={`mx-auto h-4 w-4 ${item.has_response ? "text-emerald-500" : "text-gray-300"}`} />
                        </td>
                        <td className="px-4 py-3">
                          {item.evidence_files.length > 0 ? (
                            <div className="space-y-1">
                              {item.evidence_files.slice(0, 3).map((file) => (
                                <div key={file.path} className="flex items-center gap-2 text-xs text-gray-600 dark:text-gray-300">
                                  <FileText className="h-3.5 w-3.5 text-emerald-500" />
                                  <span className="max-w-[300px] truncate">{file.name}</span>
                                  <span className="text-gray-400">{formatBytes(file.size)}</span>
                                </div>
                              ))}
                              {item.evidence_files.length > 3 && (
                                <p className="text-xs text-gray-500">+{item.evidence_files.length - 3} archivos mas</p>
                              )}
                            </div>
                          ) : item.registered_evidence.length > 0 ? (
                            <span className="text-xs text-amber-600 dark:text-amber-300">Registrada en el caso</span>
                          ) : (
                            <span className="text-xs text-red-500">No encontrada</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {result && (
            <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-4 dark:border-emerald-900/60 dark:bg-emerald-950/30">
              <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                <div>
                  <h2 className="text-sm font-semibold text-emerald-900 dark:text-emerald-100">
                    Generados {result.summary.generated ?? result.files.length} documento(s)
                  </h2>
                  <p className="mt-1 text-sm text-emerald-700 dark:text-emerald-300">
                    Los DOCX quedaron disponibles para descarga individual o empaquetados en ZIP.
                  </p>
                </div>
                {result.zip_file && (
                  <a
                    href={api.gti.documentation.downloadUrl(result.zip_file.download_url)}
                    className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-600 px-3 py-2 text-sm font-medium text-white hover:bg-emerald-700"
                  >
                    <Download className="h-4 w-4" />
                    Descargar ZIP
                  </a>
                )}
              </div>
              <div className="mt-4 grid gap-2 md:grid-cols-2">
                {result.files.map((file) => (
                  <a
                    key={`${file.test_case_id}-${file.filename}`}
                    href={api.gti.documentation.downloadUrl(file.download_url)}
                    className="flex items-center justify-between rounded-lg border border-emerald-200 bg-white px-3 py-2 text-sm text-emerald-900 hover:bg-emerald-50 dark:border-emerald-900/60 dark:bg-gray-950 dark:text-emerald-100 dark:hover:bg-gray-900"
                  >
                    <div className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium">{file.filename}</span>
                      {file.hoja && (
                        <span className="block truncate text-xs text-gray-500">Hoja: {file.hoja}</span>
                      )}
                    </div>
                    <Download className="h-4 w-4 shrink-0 ml-2" />
                  </a>
                ))}
              </div>
              {result.errors.length > 0 && (
                <div className="mt-4 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200">
                  {result.errors.length} caso(s) tuvieron error durante la generacion.
                </div>
              )}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
