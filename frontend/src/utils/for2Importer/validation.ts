import type { ExistingTestCaseReference, PreviewRow, PreviewStats } from "./types";
import { isRealTestCaseId } from "./caseRules";

function normalizeIdentifier(value: string): string {
  return value.trim().toUpperCase();
}

function normalizeSheet(value: string | null | undefined): string {
  return (value || "").trim().replace(/\s+/g, " ").toUpperCase();
}

function buildCaseKey(identifier: string, sheet: string): string {
  return `${normalizeSheet(sheet)}\u0000${normalizeIdentifier(identifier)}`;
}

export function validateImportRows(
  previewRows: PreviewRow[],
  existingCases: ExistingTestCaseReference[]
): { rows: PreviewRow[]; stats: PreviewStats } {
  let valid = 0;
  let errors = 0;
  const seenKeys = new Set<string>();
  const duplicateKeys = new Set<string>();
  const existingKeys = new Set<string>();
  const existingIdsWithoutSheet = new Set<string>();
  const sheetsByIdentifier = new Map<string, Set<string>>();

  for (const existingCase of existingCases) {
    const id = normalizeIdentifier(existingCase.identificador || "");
    if (!id) continue;
    if (normalizeSheet(existingCase.hoja)) {
      existingKeys.add(buildCaseKey(id, existingCase.hoja || ""));
    } else {
      existingIdsWithoutSheet.add(id);
    }
  }

  for (const row of previewRows) {
    const id = normalizeIdentifier(row.data.identificador || "");
    if (!id) continue;
    const sheet = normalizeSheet(row.hoja);
    const sheets = sheetsByIdentifier.get(id) || new Set<string>();
    sheets.add(sheet);
    sheetsByIdentifier.set(id, sheets);
  }

  const rows = previewRows.map((row) => {
    const id = normalizeIdentifier(row.data.identificador || "");
    const sheetLabel = row.hoja.trim() || "Sin hoja";
    const caseKey = buildCaseKey(id, sheetLabel);
    const rowErrors: string[] = [];

    if (!isRealTestCaseId(id)) rowErrors.push("Identificador inválido (mínimo 2 caracteres)");
    if (!row.data.nombre) rowErrors.push("Nombre del caso es obligatorio");

    if (existingKeys.has(caseKey)) {
      rowErrors.push(`Identificador duplicado: ${id} (ya existe en la hoja ${sheetLabel})`);
      duplicateKeys.add(caseKey);
    } else if (existingIdsWithoutSheet.has(id)) {
      rowErrors.push(`Identificador duplicado: ${id} (ya existe en la certificación sin hoja registrada)`);
      duplicateKeys.add(caseKey);
    }
    if (seenKeys.has(caseKey)) {
      rowErrors.push(`Identificador duplicado en la hoja ${sheetLabel}: ${id}`);
      duplicateKeys.add(caseKey);
    }
    if (id) seenKeys.add(caseKey);

    const validated = {
      ...row,
      data: { ...row.data, identificador: id },
      errors: rowErrors,
      valid: rowErrors.length === 0,
    };

    if (validated.valid) valid++;
    if (!validated.valid) errors++;

    return validated;
  });

  const sheetNames = new Set(rows.map((row) => row.hoja));

  return {
    rows,
    stats: {
      totalSheets: sheetNames.size,
      importableSheets: sheetNames.size,
      ignoredSheets: [],
      totalRows: rows.length,
      detected: rows.length,
      valid,
      errors,
      duplicates: duplicateKeys.size,
      sharedIdentifiers: [...sheetsByIdentifier.values()].filter((sheets) => sheets.size > 1).length,
    },
  };
}
