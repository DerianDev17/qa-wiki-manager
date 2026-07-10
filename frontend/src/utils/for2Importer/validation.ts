import type { PreviewRow, PreviewStats } from "./types";
import { isRealTestCaseId } from "./caseRules";

export function validateImportRows(
  previewRows: PreviewRow[],
  existingIdentificadores: string[]
): { rows: PreviewRow[]; stats: PreviewStats } {
  let valid = 0;
  let errors = 0;
  const seenIds = new Set<string>();
  const duplicateIds = new Set<string>();
  const existingIds = new Set(existingIdentificadores.map((id) => id.trim().toUpperCase()));

  const rows = previewRows.map((row) => {
    const id = (row.data.identificador || "").trim().toUpperCase();
    const rowErrors: string[] = [];

    if (!isRealTestCaseId(id)) rowErrors.push("Identificador inválido (mínimo 2 caracteres)");
    if (!row.data.nombre) rowErrors.push("Nombre del caso es obligatorio");

    if (existingIds.has(id)) {
      rowErrors.push(`Identificador duplicado: ${id} (ya existe en la certificación)`);
      duplicateIds.add(id);
    }
    if (seenIds.has(id)) {
      rowErrors.push(`Identificador duplicado en el mismo archivo: ${id}`);
      duplicateIds.add(id);
    }
    if (id) seenIds.add(id);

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
      duplicates: duplicateIds.size,
    },
  };
}
