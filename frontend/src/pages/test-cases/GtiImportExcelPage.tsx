import { useState, useCallback, useMemo } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { useGtiStore } from "@/store/gtiStore";
import type { GtiExcelImportRow } from "@/types";
import {
  parseExcelFile,
  buildInitialPreview,
  buildValidatedPreview,
  importValidatedCases,
} from "@/utils/excelParser";
import type { ParseResult, ColumnMapping, PreviewStats } from "@/utils/excelParser";
import { UploadStep } from "@/pages/test-cases/steps/UploadStep";
import { MapColumnsStep } from "@/pages/test-cases/steps/MapColumnsStep";
import { PreviewStep } from "@/pages/test-cases/steps/PreviewStep";
import { DoneStep } from "@/pages/test-cases/steps/DoneStep";

export function GtiImportExcelPage() {
  const { certId } = useParams();
  const navigate = useNavigate();
  const id = Number(certId);

  if (isNaN(id) || id <= 0) {
    navigate("/certifications", { replace: true });
    return null;
  }

  const importTestCases = useGtiStore((s) => s.importTestCases);
  const existingCases = useGtiStore((s) => s.testCases.filter((tc) => tc.certificationId === id));
  const existingCaseReferences = useMemo(
    () => existingCases
      .filter((tc) => Boolean(tc.identificador))
      .map((tc) => ({ identificador: tc.identificador, hoja: tc.hoja })),
    [existingCases]
  );

  const [step, setStep] = useState<"upload" | "map" | "preview" | "done">("upload");
  const [parseResult, setParseResult] = useState<ParseResult | null>(null);
  const [mapping, setMapping] = useState<ColumnMapping>({});
  const [previewRows, setPreviewRows] = useState<GtiExcelImportRow[]>([]);
  const [previewStats, setPreviewStats] = useState<PreviewStats | null>(null);
  const [fileName, setFileName] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [showManualMap, setShowManualMap] = useState(false);
  const [loading, setLoading] = useState(false);
  const [sheetFilter, setSheetFilter] = useState("");

  const allHeaders = useMemo(() => {
    if (!parseResult) return [];
    const set = new Set<string>();
    for (const sheet of parseResult.sheets) {
      for (const h of sheet.headers) set.add(h);
    }
    return Array.from(set);
  }, [parseResult]);

  const handleFileUpload = useCallback(async (file: File) => {
    setLoading(true);
    setErrorMsg("");
    setParseResult(null);
    setMapping({});
    setPreviewRows([]);
    setPreviewStats(null);
    setFileName("");
    setShowManualMap(false);
    setSheetFilter("");

    try {
      const result = await parseExcelFile(file);

      setFileName(file.name);
      setParseResult(result);

      const { mapping: unifiedMapping, preview } = buildInitialPreview(result.sheets, existingCaseReferences);
      setMapping(unifiedMapping);

      if (preview) {
        setPreviewRows(preview.rows);
        setPreviewStats(preview.stats);
        setStep("preview");
      } else {
        setShowManualMap(true);
        setStep("map");
      }
    } catch (err: any) {
      setErrorMsg(err.message || "No se pudo leer el archivo.");
    } finally {
      setLoading(false);
    }
  }, [existingCaseReferences]);

  const handleRemap = useCallback(() => {
    if (!parseResult) return;
    const preview = buildValidatedPreview(parseResult.sheets, () => mapping, existingCaseReferences);
    setPreviewRows(preview.rows);
    setPreviewStats(preview.stats);
    setStep("preview");
  }, [parseResult, mapping, existingCaseReferences]);

  const handleImport = useCallback(() => {
    if (isNaN(id) || id <= 0 || !previewRows.length) return;
    const validCases = importValidatedCases(previewRows, id, fileName);
    importTestCases(id, validCases);
    setStep("done");
  }, [id, previewRows, fileName, importTestCases]);

  const filteredRows = useMemo(() => {
    if (!sheetFilter) return previewRows;
    return previewRows.filter((r) => r.hoja === sheetFilter);
  }, [previewRows, sheetFilter]);

  const filteredStats = useMemo(() => {
    if (!sheetFilter || !previewStats) return previewStats;
    const filtered = previewRows.filter((r) => r.hoja === sheetFilter);
    const v = filtered.filter((r) => r.valid).length;
    const e = filtered.filter((r) => !r.valid).length;
    const duplicateKeys = new Set(
      filtered
        .filter((r) => r.errors.some((error) => error.toLowerCase().includes("duplicado")))
        .map((r) => `${r.hoja}\u0000${r.data.identificador}`)
    );
    return {
      ...previewStats,
      totalRows: filtered.length,
      detected: filtered.length,
      valid: v,
      errors: e,
      duplicates: duplicateKeys.size,
      sharedIdentifiers: 0,
    };
  }, [previewRows, previewStats, sheetFilter]);

  const sheetNames = useMemo(() => {
    if (!parseResult) return [];
    return parseResult.sheets.map((s) => s.sheetName);
  }, [parseResult]);

  const stepIndex = ["upload", "map", "preview", "done"].indexOf(step);
  const steps = ["upload", "map", "preview", "done"];
  const stepLabels = ["Subir archivo", "Mapear columnas", "Vista previa", "Finalizado"];

  return (
    <div className="max-w-7xl mx-auto py-8 px-4">
      <button onClick={() => navigate(`/certifications/${id}`)} className="flex items-center gap-1 text-sm text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 mb-4">
        <ArrowLeft className="w-4 h-4" /> Volver a certificación
      </button>

      <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-6">Importar casos de prueba desde Excel</h1>

      <div className="flex items-center gap-2 mb-8">
        {steps.map((s, i) => (
          <div key={s} className="flex items-center gap-2">
            <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium ${
              step === s ? "bg-blue-600 text-white" : i < stepIndex ? "bg-green-500 text-white" : "bg-gray-100 dark:bg-gray-800 text-gray-400"
            }`}>{i + 1}</div>
            <span className={`text-sm ${step === s ? "text-blue-600 font-medium" : "text-gray-400"}`}>
              {stepLabels[i]}
            </span>
            {i < 3 && <div className="w-8 h-px bg-gray-300 dark:bg-gray-600" />}
          </div>
        ))}
      </div>

      {errorMsg && (
        <div className="mb-6 p-4 bg-red-50 dark:bg-red-900/10 border border-red-200 dark:border-red-800 rounded-lg flex items-start gap-3">
          <p className="text-sm text-red-700 dark:text-red-300">{errorMsg}</p>
        </div>
      )}

      {step === "upload" && (
        <UploadStep onFileUpload={handleFileUpload} loading={loading} />
      )}

      {step === "map" && parseResult && (
        <MapColumnsStep
          parseResult={parseResult}
          mapping={mapping}
          onMappingChange={setMapping}
          showManualMap={showManualMap}
          onShowManualMap={setShowManualMap}
          allHeaders={allHeaders}
          onBack={() => { setStep("upload"); setErrorMsg(""); }}
          onPreview={handleRemap}
        />
      )}

      {step === "preview" && filteredStats && (
        <PreviewStep
          parseResult={parseResult!}
          filteredRows={filteredRows}
          filteredStats={filteredStats}
          sheetFilter={sheetFilter}
          onSheetFilterChange={setSheetFilter}
          sheetNames={sheetNames}
          onBack={() => setStep("map")}
          onImport={handleImport}
        />
      )}

      {step === "done" && previewStats && (
        <DoneStep
          previewStats={previewStats}
          parseResult={parseResult}
          certId={String(id)}
          onNavigate={() => navigate(`/certifications/${id}`)}
        />
      )}
    </div>
  );
}
