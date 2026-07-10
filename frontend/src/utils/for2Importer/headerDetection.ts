import { normalizeText } from "./normalize";

const HEADER_KEYWORDS = [
  "identificador del caso",
  "identificador caso",
  "id caso",
  "codigo caso",
  "test case id",
  "tipo de prueba",
  "tipo prueba",
  "origen trx",
  "pre requisitos de prueba",
  "prerrequisitos",
  "nombre del caso de prueba",
  "nombre del caso",
  "resultado esperado",
  "tipo de lectura",
  "tipo lectura",
  "restriccion de resultado",
  "restriccion resultado",
  "ip origen trx",
  "ip destino trx",
  "descripcion",
];

function rowLooksLikeHeader(row: unknown[]): boolean {
  const joined = row
    .map((cell) => normalizeText(String(cell ?? "")))
    .filter(Boolean)
    .join(" ");

  return HEADER_KEYWORDS.filter((keyword) => joined.includes(keyword)).length >= 2;
}

export function findHeaderRow(data: unknown[][]): { headerRowIndex: number; headers: string[] } {
  for (let i = 0; i < Math.min(data.length, 30); i++) {
    const row = data[i];
    if (!row || row.length === 0) continue;

    const cellTexts = row.map((cell) => normalizeText(String(cell ?? "")));
    const hasIdentifierHeader = cellTexts.some(
      (text) =>
        text.includes("identificador del caso") ||
        text.includes("identificador caso") ||
        text.includes("id caso") ||
        text === "id"
    );

    if (hasIdentifierHeader || rowLooksLikeHeader(row)) {
      return {
        headerRowIndex: i,
        headers: row.map((cell) => String(cell ?? "").trim()),
      };
    }
  }

  return {
    headerRowIndex: 0,
    headers: data[0]?.map((cell) => String(cell ?? "").trim()) ?? [],
  };
}
