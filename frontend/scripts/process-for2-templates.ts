import { readdir, stat } from "node:fs/promises";
import path from "node:path";
import { buildInitialPreview, importValidatedCases, isRealTestCaseId, parseWorkbookArrayBuffer } from "../src/utils/for2Importer";

const DEFAULT_TEMPLATES_DIR =
  "C:\\Users\\dnazareno\\Documents\\AutomatizacionQA_Web\\AppQA Nueva\\plantillas de Guiones de prueba";

async function findExcelFiles(directory: string): Promise<string[]> {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = await Promise.all(
    entries.map(async (entry) => {
      const fullPath = path.join(directory, entry.name);
      if (entry.isDirectory()) return findExcelFiles(fullPath);
      if (!entry.isFile()) return [];
      return /\.(xlsx|xls)$/i.test(entry.name) ? [fullPath] : [];
    })
  );
  return files.flat();
}

async function readArrayBuffer(filePath: string): Promise<ArrayBuffer> {
  const { readFile } = await import("node:fs/promises");
  const buffer = await readFile(filePath);
  const arrayBuffer = new ArrayBuffer(buffer.byteLength);
  new Uint8Array(arrayBuffer).set(buffer);
  return arrayBuffer;
}

async function processTemplate(filePath: string) {
  const buffer = await readArrayBuffer(filePath);
  const parsed = parseWorkbookArrayBuffer(buffer);
  const { preview } = buildInitialPreview(parsed.sheets, []);
  const rows = preview?.rows ?? [];
  const imported = importValidatedCases(rows, 1, path.basename(filePath));
  const badRows = rows.filter((row) => !isRealTestCaseId(row.data.identificador));
  const processedEstatus = parsed.sheets.filter((sheet) => sheet.sheetName.trim().toUpperCase() === "ESTATUS");

  return {
    filePath,
    ignoredSheets: parsed.ignoredSheets,
    sheets: parsed.sheets.map((sheet) => sheet.sheetName),
    rows: rows.length,
    valid: rows.filter((row) => row.valid).length,
    invalid: rows.filter((row) => !row.valid).length,
    imported: imported.length,
    badRows,
    processedEstatus,
  };
}

async function main() {
  const templatesDir = process.argv[2] || DEFAULT_TEMPLATES_DIR;
  const directoryInfo = await stat(templatesDir);
  if (!directoryInfo.isDirectory()) {
    throw new Error(`No es un directorio: ${templatesDir}`);
  }

  const files = await findExcelFiles(templatesDir);
  if (files.length === 0) {
    throw new Error(`No se encontraron Excel en: ${templatesDir}`);
  }

  const results = await Promise.all(files.map(processTemplate));
  const failures: string[] = [];

  for (const result of results) {
    console.log(
      [
        path.basename(result.filePath),
        `hojas=${result.sheets.length}`,
        `filas=${result.rows}`,
        `validas=${result.valid}`,
        `invalidas=${result.invalid}`,
        `importables=${result.imported}`,
        result.ignoredSheets.length ? `ignoradas=${result.ignoredSheets.join("|")}` : "",
      ]
        .filter(Boolean)
        .join(" | ")
    );

    if (result.processedEstatus.length > 0) {
      failures.push(`${result.filePath}: procesó ESTATUS como hoja válida`);
    }
    if (result.badRows.length > 0) {
      failures.push(`${result.filePath}: detectó filas falsas (${result.badRows.map((row) => row.data.identificador).join(", ")})`);
    }
  }

  if (failures.length > 0) {
    console.error("\nFallos:");
    for (const failure of failures) console.error(`- ${failure}`);
    process.exit(1);
  }

  console.log(`\nOK: ${results.length} plantillas procesadas sin filas falsas.`);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
