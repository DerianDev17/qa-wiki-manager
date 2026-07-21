export type {
  ColumnMapping,
  ExistingTestCaseReference,
  ImportableCase,
  ParseResult,
  PreviewRow,
  PreviewStats,
  SheetData,
} from "./types";

export { normalizeText, removeAccents } from "./normalize";
export { findHeaderRow } from "./headerDetection";
export { isIgnoredSheet, isNonCaseRow, isRealTestCaseId } from "./caseRules";
export {
  EXPECTED_FIELDS,
  buildUnifiedMapping,
  detectColumnMapping,
  findColumnByCPValues,
  hasRequiredColumns,
  normalizeHeader,
} from "./mapping";
export { parseWorksheetData } from "./sheetParser";
export { parseExcelFile, parseWorkbookArrayBuffer } from "./reader";
export { validateImportRows } from "./validation";
export {
  buildInitialPreview,
  buildPreviewRowsFromSheets,
  buildValidatedPreview,
  importValidatedCases,
} from "./importer";
