export interface SheetData {
  sheetName: string;
  headerRowIndex: number;
  headers: string[];
  rows: Record<string, string>[];
}

export interface ParseResult {
  sheets: SheetData[];
  ignoredSheets: string[];
}

export interface ColumnMapping {
  [header: string]: string;
}

export interface PreviewRow {
  rowIndex: number;
  hoja: string;
  data: Record<string, string>;
  errors: string[];
  valid: boolean;
}

export interface ExistingTestCaseReference {
  identificador: string;
  hoja?: string | null;
}

export interface PreviewStats {
  totalSheets: number;
  importableSheets: number;
  ignoredSheets: string[];
  totalRows: number;
  detected: number;
  valid: number;
  errors: number;
  duplicates: number;
  sharedIdentifiers: number;
}

export interface ImportableCase {
  certificationId: number;
  identificador: string;
  tipoPrueba: string;
  origenTransaccion: string;
  preRequisitos: string;
  nombre: string;
  descripcion: string;
  resultadoEsperado: string;
  tipoLectura: string;
  restriccionResultado: string;
  clasificacion: "obligatorio" | "deseable";
  estado: "nuevo";
  evidencias: string[];
  request: string;
  response: string;
  observaciones: string;
  evidenciaImagenes: string[];
  fechaEjecucion?: string;
  ipOrigen: string;
  ipDestino: string;
  puerto: string;
  porcentajeAvance?: string;
  hoja?: string;
  importedFrom: string;
  etiquetas: string[];
}
