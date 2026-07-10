import * as XLSX from "xlsx";
import type { ParseResult, SheetData } from "./types";
import { isIgnoredSheet } from "./caseRules";
import { parseWorksheetData } from "./sheetParser";

export function parseWorkbookArrayBuffer(buffer: ArrayBuffer): ParseResult {
  const workbook = XLSX.read(buffer, { type: "array", codepage: 65001, raw: false });
  const sheets: SheetData[] = [];
  const ignoredSheets: string[] = [];

  for (const sheetName of workbook.SheetNames) {
    if (isIgnoredSheet(sheetName)) {
      ignoredSheets.push(sheetName);
      continue;
    }

    const worksheet = workbook.Sheets[sheetName];
    const data: unknown[][] = XLSX.utils.sheet_to_json(worksheet, {
      header: 1,
      defval: "",
      raw: false,
    });
    const parsedSheet = parseWorksheetData(sheetName, data);
    if (parsedSheet) sheets.push(parsedSheet);
  }

  return { sheets, ignoredSheets };
}

export async function parseExcelFile(file: File): Promise<ParseResult> {
  const extension = file.name.split(".").pop()?.toLowerCase();
  if (extension !== "xlsx" && extension !== "xls") {
    throw new Error(`Formato no soportado: .${extension}. Use .xlsx o .xls.`);
  }

  const result = parseWorkbookArrayBuffer(await file.arrayBuffer());
  if (result.sheets.length === 0) {
    throw new Error("No se encontraron datos de casos de prueba en el archivo.");
  }

  return result;
}
