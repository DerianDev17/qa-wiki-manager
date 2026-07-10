import type { SheetData } from "./types";
import { isIgnoredSheet } from "./caseRules";
import { findHeaderRow } from "./headerDetection";
import { detectColumnMapping, findColumnByCPValues, hasRequiredColumns } from "./mapping";

function buildRows(data: unknown[][], headerRowIndex: number, headers: string[]): Record<string, string>[] {
  const rows: Record<string, string>[] = [];

  for (let i = headerRowIndex + 1; i < data.length; i++) {
    const row = data[i];
    const rowObj: Record<string, string> = {};
    let hasValue = false;

    for (let j = 0; j < headers.length; j++) {
      const value = String(row?.[j] ?? "").trim();
      rowObj[headers[j]] = value;
      if (value) hasValue = true;
    }

    if (hasValue) rows.push(rowObj);
  }

  return rows;
}

function applyDetectedIdentifierHeader(sheet: SheetData): SheetData {
  if (hasRequiredColumns(detectColumnMapping(sheet.headers))) return sheet;

  const identifierIndex = findColumnByCPValues(sheet.rows, sheet.headers);
  if (identifierIndex === -1) return sheet;

  const headers = sheet.headers.map((header, index) => (index === identifierIndex ? `[ID] ${header}` : header));
  const rows = sheet.rows.map((row) => {
    const mappedRow: Record<string, string> = {};
    headers.forEach((header, index) => {
      mappedRow[header] = row[sheet.headers[index]] || "";
    });
    return mappedRow;
  });

  return { ...sheet, headers, rows };
}

export function parseWorksheetData(sheetName: string, data: unknown[][]): SheetData | null {
  if (isIgnoredSheet(sheetName) || data.length < 2) return null;

  const { headerRowIndex, headers } = findHeaderRow(data);
  if (headers.length === 0) return null;

  const sheet = applyDetectedIdentifierHeader({
    sheetName,
    headerRowIndex,
    headers,
    rows: buildRows(data, headerRowIndex, headers),
  });

  return sheet.rows.length > 0 ? sheet : null;
}
