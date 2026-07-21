import type {
  ColumnMapping,
  ExistingTestCaseReference,
  ImportableCase,
  PreviewRow,
  SheetData,
} from "./types";
import { isNonCaseRow, isRealTestCaseId } from "./caseRules";
import { buildUnifiedMapping, hasRequiredColumns } from "./mapping";
import { validateImportRows } from "./validation";

export function buildPreviewRowsFromSheets(
  sheets: SheetData[],
  getMapping: (sheetName: string) => ColumnMapping
): PreviewRow[] {
  const result: PreviewRow[] = [];

  for (const sheet of sheets) {
    const mappedHeaders = Object.entries(getMapping(sheet.sheetName));

    for (let i = 0; i < sheet.rows.length; i++) {
      const rawRow = sheet.rows[i];
      if (isNonCaseRow(rawRow)) continue;

      const data: Record<string, string> = {};
      for (const [header, field] of mappedHeaders) {
        data[field] = (rawRow[header] ?? "").trim();
      }

      data.identificador = (data.identificador || "").trim().toUpperCase();
      if (!isRealTestCaseId(data.identificador)) continue;

      result.push({
        rowIndex: i + sheet.headerRowIndex + 2,
        hoja: sheet.sheetName,
        data,
        errors: [],
        valid: true,
      });
    }
  }

  return result;
}

export function buildValidatedPreview(
  sheets: SheetData[],
  getMapping: (sheetName: string) => ColumnMapping,
  existingCases: ExistingTestCaseReference[]
) {
  return validateImportRows(buildPreviewRowsFromSheets(sheets, getMapping), existingCases);
}

export function buildInitialPreview(sheets: SheetData[], existingCases: ExistingTestCaseReference[]) {
  const mapping = buildUnifiedMapping(sheets);
  if (!hasRequiredColumns(mapping)) {
    return { mapping, preview: null };
  }

  return {
    mapping,
    preview: buildValidatedPreview(sheets, () => mapping, existingCases),
  };
}

export function importValidatedCases(
  validRows: PreviewRow[],
  certificationId: number,
  fileName: string
): ImportableCase[] {
  return validRows
    .filter((row) => row.valid && isRealTestCaseId(row.data.identificador))
    .map((row) => ({
      certificationId,
      identificador: row.data.identificador || "",
      tipoPrueba: row.data.tipoPrueba || "Funcional",
      origenTransaccion: row.data.origenTransaccion || "",
      preRequisitos: row.data.preRequisitos || "",
      nombre: row.data.nombre || "",
      descripcion: row.data.descripcion || "",
      resultadoEsperado: row.data.resultadoEsperado || "",
      tipoLectura: row.data.tipoLectura || "",
      restriccionResultado: row.data.restriccionResultado || "",
      clasificacion:
        row.data.clasificacion === "deseable" || row.data.clasificacion === "obligatorio"
          ? row.data.clasificacion
          : "obligatorio",
      estado: "nuevo",
      evidencias: row.data.evidencias
        ? row.data.evidencias.split(",").map((evidence) => evidence.trim()).filter(Boolean)
        : [],
      request: row.data.request || "",
      response: row.data.response || "",
      observaciones: row.data.observaciones || "",
      evidenciaImagenes: [],
      fechaEjecucion: row.data.fechaEjecucion || undefined,
      ipOrigen: row.data.ipOrigen || "",
      ipDestino: row.data.ipDestino || "",
      puerto: row.data.puerto || "",
      porcentajeAvance: row.data.porcentajeAvance || undefined,
      hoja: row.hoja || undefined,
      importedFrom: fileName,
      etiquetas: [],
    }));
}
