import type { ColumnMapping, SheetData } from "./types";
import { normalizeText } from "./normalize";
import { isRealTestCaseId } from "./caseRules";

const HEADER_ALIASES: Record<string, string[]> = {
  identificador: [
    "Identificador del Caso",
    "Identificador Caso",
    "ID Caso",
    "Codigo Caso",
    "Código Caso",
    "Identificador",
    "ID",
    "Test Case ID",
    "Caso ID",
    "Caso",
    "[ID] Identificador",
    "ID Identificador",
    "[ID] Caso",
    "ID Caso de Prueba",
  ],
  nombre: ["Nombre del caso de prueba", "Nombre del caso", "Caso de prueba", "Título", "Titulo", "Nombre Caso"],
  descripcion: ["Descripción", "Descripcion", "Detalle", "Escenario", "Descripción del caso", "Descripcion del caso"],
  resultadoEsperado: ["Resultado esperado", "Resultado Esperado", "Resultado", "Expected Result"],
  tipoPrueba: ["Tipo de prueba", "Tipo Prueba", "Tipo", "Tipo de Prueba"],
  preRequisitos: [
    "Pre-requisitos de Prueba",
    "Prerrequisitos",
    "Precondiciones",
    "Pre requisitos",
    "Pre Requisitos",
    "Pre-requisitos",
    "Pre-requisitos de prueba",
  ],
  origenTransaccion: [
    "Origen Trx",
    "Origen Trx.",
    "Origen transacción",
    "Origen",
    "Origen Transaccion",
    "Origen de la transacción",
  ],
  tipoLectura: ["Tipo de lectura", "Lectura", "Tipo Lectura", "Tipo de Lectura"],
  restriccionResultado: [
    "Restricción de resultado",
    "Restriccion resultado",
    "Restricción del resultado",
    "Restriccion del resultado",
  ],
  evidencias: ["Evidencias", "Evidencia", "Ruta evidencia"],
  request: ["Request (REQ)", "Request", "REQ", "Petición", "Peticion", "Solicitud"],
  response: ["Response (RESP)", "Response", "RESP", "Respuesta"],
  observaciones: ["Observaciones", "Observación", "Observacion", "Comentarios"],
  fechaEjecucion: ["Fecha ejecución del caso de prueba", "Fecha de ejecución", "Fecha ejecución", "Fecha Ejecucion"],
  ipOrigen: ["IP Origen Trx", "IP Origen Trx.", "IP origen", "IP Origen", "Dirección IP origen"],
  ipDestino: ["IP Destino Trx", "IP Destino Trx.", "IP destino", "IP Destino", "Dirección IP destino"],
  puerto: ["Puerto", "Puerto Origen", "Puerto Destino"],
  clasificacion: ["Clasificación", "Clasificacion", "Prioridad", "Severidad"],
  porcentajeAvance: ["Porcentaje de avance", "% Avance", "Avance", "Porcentaje Avance"],
};

const ALL_ALIASES = new Map<string, string>();
for (const [field, aliases] of Object.entries(HEADER_ALIASES)) {
  for (const alias of aliases) {
    ALL_ALIASES.set(normalizeText(alias), field);
  }
}

export const EXPECTED_FIELDS = [
  "identificador",
  "nombre",
  "descripcion",
  "resultadoEsperado",
  "tipoPrueba",
  "clasificacion",
  "preRequisitos",
  "origenTransaccion",
  "tipoLectura",
  "restriccionResultado",
  "ipOrigen",
  "ipDestino",
  "puerto",
  "evidencias",
  "request",
  "response",
  "observaciones",
  "fechaEjecucion",
  "porcentajeAvance",
];

export function normalizeHeader(header: string): string | null {
  return ALL_ALIASES.get(normalizeText(header)) ?? null;
}

export function detectColumnMapping(headers: string[]): ColumnMapping {
  const mapping: ColumnMapping = {};
  for (const header of headers) {
    const field = normalizeHeader(header);
    if (field) mapping[header] = field;
  }
  return mapping;
}

export function hasRequiredColumns(mapping: ColumnMapping): boolean {
  return Object.values(mapping).includes("identificador");
}

export function findColumnByCPValues(rows: Record<string, string>[], headers: string[]): number {
  if (rows.length === 0 || headers.length === 0) return -1;

  const scores = new Array(headers.length).fill(0);
  for (const row of rows.slice(0, 75)) {
    headers.forEach((header, index) => {
      if (isRealTestCaseId(row[header])) scores[index]++;
    });
  }

  const bestScore = Math.max(...scores);
  return bestScore > 0 ? scores.indexOf(bestScore) : -1;
}

export function buildUnifiedMapping(sheets: SheetData[]): ColumnMapping {
  const mapping: ColumnMapping = {};
  for (const sheet of sheets) {
    Object.assign(mapping, detectColumnMapping(sheet.headers));
  }
  return mapping;
}
