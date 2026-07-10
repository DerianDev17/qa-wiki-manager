import { normalizeText } from "./normalize";

const NON_CASE_KEYWORDS = [
  "total casos",
  "totales",
  "tester",
  "administrador",
  "responsable",
  "cargo",
  "firma",
];

export function isRealTestCaseId(value: unknown): boolean {
  const text = String(value ?? "").trim().toUpperCase();
  if (!text || text.length < 2) return false;
  if (/^(CP|HDU)[-\s]/.test(text)) return true;
  if (/[0-9]/.test(text)) return true;
  return false;
}

const SHEET_IGNORE_KEYWORDS = ["estatus", "status", "dashboard", "resumen", "summary", "grafico", "chart"];

export function isIgnoredSheet(sheetName: string): boolean {
  const name = normalizeText(sheetName);
  return SHEET_IGNORE_KEYWORDS.some((kw) => name.includes(kw));
}

export function isNonCaseRow(row: Record<string, string>): boolean {
  const headers = Object.keys(row);
  const firstCell = headers.length > 0 ? normalizeText(row[headers[0]] ?? "") : "";

  if (!firstCell) {
    const allValues = Object.values(row).filter(Boolean);
    return allValues.length === 0;
  }

  return NON_CASE_KEYWORDS.some((keyword) => firstCell.includes(keyword));
}
