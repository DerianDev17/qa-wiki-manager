import { describe, expect, it } from "vitest";
import * as XLSX from "xlsx";
import {
  buildInitialPreview,
  importValidatedCases,
  isRealTestCaseId,
  parseWorkbookArrayBuffer,
  parseWorksheetData,
} from "./index";

function workbookBuffer(sheets: Record<string, unknown[][]>): ArrayBuffer {
  const workbook = XLSX.utils.book_new();
  for (const [name, data] of Object.entries(sheets)) {
    XLSX.utils.book_append_sheet(workbook, XLSX.utils.aoa_to_sheet(data), name);
  }

  const bytes = XLSX.write(workbook, { type: "array", bookType: "xlsx" }) as ArrayBuffer | Uint8Array;
  if (bytes instanceof ArrayBuffer) return bytes;

  const arrayBuffer = new ArrayBuffer(bytes.byteLength);
  new Uint8Array(arrayBuffer).set(bytes);
  return arrayBuffer;
}

const headers = [
  "Identificador del Caso",
  "Nombre del caso de prueba",
  "Descripción",
  "Resultado esperado",
  "Tipo de prueba",
  "ESTADO",
];

const evidenceHeaders = [
  ...headers,
  "Request (REQ)",
  "Response (RESP)",
  "Observaciones",
];

describe("FOR-2 importer", () => {
  it("treats rows whose identifier contains a digit or CP/HDU prefix as real test cases", () => {
    expect(isRealTestCaseId("CP-ATM-RTC-001")).toBe(true);
    expect(isRealTestCaseId(" cp-atm-rtc-002 ")).toBe(true);
    expect(isRealTestCaseId("HDU04-cp-001")).toBe(true);
    expect(isRealTestCaseId("ATM-CP-001")).toBe(true);
    expect(isRealTestCaseId("TESTER QA")).toBe(false);
    expect(isRealTestCaseId("Total casos")).toBe(false);
    expect(isRealTestCaseId("Nombre")).toBe(false);
  });

  it("parses all valid sheets and ignores ESTATUS", () => {
    const result = parseWorkbookArrayBuffer(
      workbookBuffer({
        ESTATUS: [["Resumen"], ["CP-FAKE-001"]],
        "Casos Visa": [headers, ["CP-VISA-001", "Caso visa", "Desc", "Ok", "Funcional", "Completo"]],
        "Casos ATM": [headers, ["CP-ATM-RTC-001", "Caso atm", "Desc", "Ok", "Regresión", "Fallido"]],
      })
    );

    expect(result.ignoredSheets).toEqual(["ESTATUS"]);
    expect(result.sheets.map((sheet) => sheet.sheetName)).toEqual(["Casos Visa", "Casos ATM"]);
  });

  it("filters footer and signature rows before preview/import", () => {
    const sheet = parseWorksheetData("FOR-2", [
      ["Proyecto X"],
      headers,
      ["CP-ATM-RTC-001", "Retiro", "Ejecutar retiro", "Transacción aprobada", "Funcional", "Completo"],
      ["TESTER", "Ana QA", "", "", "", ""],
      ["Administrador QA", "Admin", "", "", "", ""],
      ["Responsable funcional", "Dueño", "", "", "", ""],
      ["Nombre", "Cargo", "Firma", "", "", ""],
      ["Total casos", "1", "", "", "", ""],
      ["ATM-CP-002", "Ahora es válido", "Desc", "Ok", "Funcional", ""],
    ]);

    expect(sheet).not.toBeNull();
    const { preview } = buildInitialPreview([sheet!], []);

    expect(preview?.rows).toHaveLength(2);
    expect(preview?.rows[0].data.identificador).toBe("CP-ATM-RTC-001");
    expect(preview?.rows[1].data.identificador).toBe("ATM-CP-002");

    const imported = importValidatedCases(preview!.rows, 12, "for2.xlsx");
    expect(imported).toHaveLength(2);
    expect(imported[0]).toMatchObject({
      certificationId: 12,
      identificador: "CP-ATM-RTC-001",
      estado: "nuevo",
    });
    expect(imported[1]).toMatchObject({
      certificationId: 12,
      identificador: "ATM-CP-002",
      estado: "nuevo",
    });
  });

  it("imports HDU-prefixed identifiers from FOR-2 sheets", () => {
    const sheet = parseWorksheetData("HDU04", [
      ["Proyecto X"],
      headers,
      ["HDU04-cp-001", "Conciliación", "Ejecutar consulta", "Respuesta correcta", "Funcional", "Nuevo"],
      ["HDU04-cp-002", "Reporte", "Generar reporte", "Archivo generado", "Funcional", "Nuevo"],
    ]);

    expect(sheet).not.toBeNull();
    const { preview } = buildInitialPreview([sheet!], []);

    expect(preview?.rows.map((row) => row.data.identificador)).toEqual(["HDU04-CP-001", "HDU04-CP-002"]);
  });

  it("maps execution evidence fields for imported cases", () => {
    const sheet = parseWorksheetData("COMUNICACION", [
      evidenceHeaders,
      [
        "CP-COMUN-001",
        "Definicion de Host",
        "Validar host",
        "Host creado",
        "Funcional",
        "Nuevo",
        "GET /hosts",
        "200 OK",
        "Sin observaciones",
      ],
    ]);

    const { preview } = buildInitialPreview([sheet!], []);
    const imported = importValidatedCases(preview!.rows, 1, "for2.xlsx");

    expect(imported[0]).toMatchObject({
      request: "GET /hosts",
      response: "200 OK",
      observaciones: "Sin observaciones",
      evidenciaImagenes: [],
    });
  });

  it("allows importing cases with empty description, expected result or test type", () => {
    const sheet = parseWorksheetData("HDU04", [
      headers,
      ["HDU04-cp-003", "Caso incompleto", "", "", "", "Nuevo"],
    ]);

    const { preview } = buildInitialPreview([sheet!], []);
    const imported = importValidatedCases(preview!.rows, 1, "for2.xlsx");

    expect(preview?.stats.valid).toBe(1);
    expect(imported[0]).toMatchObject({
      identificador: "HDU04-CP-003",
      nombre: "Caso incompleto",
      tipoPrueba: "Funcional",
    });
  });

  it("allows the same identifier in different sheets", () => {
    const acquiringSheet = parseWorksheetData("ATM RTC ADQ", [
      headers,
      ["CP-ATM-RTC-001", "Consulta adquirente", "Desc", "Ok", "Funcional", "Nuevo"],
    ]);
    const authorizerSheet = parseWorksheetData("ATM RTC AUTH", [
      headers,
      ["CP-ATM-RTC-001", "Consulta autorizador", "Desc", "Ok", "Funcional", "Nuevo"],
    ]);

    const { preview } = buildInitialPreview([acquiringSheet!, authorizerSheet!], []);

    expect(preview?.stats).toMatchObject({ valid: 2, errors: 0, duplicates: 0 });
    expect(preview?.rows.map((row) => [row.hoja, row.data.identificador])).toEqual([
      ["ATM RTC ADQ", "CP-ATM-RTC-001"],
      ["ATM RTC AUTH", "CP-ATM-RTC-001"],
    ]);
  });

  it("blocks a repeated identifier inside the same sheet", () => {
    const sheet = parseWorksheetData("ATM RTC ADQ", [
      headers,
      ["CP-ATM-RTC-001", "Consulta original", "Desc", "Ok", "Funcional", "Nuevo"],
      ["CP-ATM-RTC-001", "Consulta repetida", "Desc", "Ok", "Funcional", "Nuevo"],
    ]);

    const { preview } = buildInitialPreview([sheet!], []);

    expect(preview?.stats).toMatchObject({ valid: 1, errors: 1, duplicates: 1 });
    expect(preview?.rows[1].errors).toContain(
      "Identificador duplicado en la hoja ATM RTC ADQ: CP-ATM-RTC-001"
    );
  });

  it("only blocks an existing identifier when it belongs to the same sheet", () => {
    const acquiringSheet = parseWorksheetData("ATM RTC ADQ", [
      headers,
      ["CP-ATM-RTC-001", "Consulta adquirente", "Desc", "Ok", "Funcional", "Nuevo"],
    ]);
    const authorizerSheet = parseWorksheetData("ATM RTC AUTH", [
      headers,
      ["CP-ATM-RTC-002", "Consulta autorizador", "Desc", "Ok", "Funcional", "Nuevo"],
    ]);

    const { preview } = buildInitialPreview(
      [acquiringSheet!, authorizerSheet!],
      [
        { identificador: "CP-ATM-RTC-001", hoja: "ATM RTC AUTH" },
        { identificador: "CP-ATM-RTC-002", hoja: "ATM RTC AUTH" },
      ]
    );

    expect(preview?.stats).toMatchObject({ valid: 1, errors: 1, duplicates: 1 });
    expect(preview?.rows[0].valid).toBe(true);
    expect(preview?.rows[1].errors).toContain(
      "Identificador duplicado: CP-ATM-RTC-002 (ya existe en la hoja ATM RTC AUTH)"
    );
  });

  it("accepts the 92-case ADQ/AUTH pattern used by the Chimborazo workbook", () => {
    const buildRows = (prefix: string, count: number, flow: string) => [
      headers,
      ...Array.from({ length: count }, (_, index) => {
        const sequence = String(index + 1).padStart(3, "0");
        return [
          `${prefix}-${sequence}`,
          `${flow} caso ${sequence}`,
          "Descripción",
          "Resultado esperado",
          "Funcional",
          "Nuevo",
        ];
      }),
    ];

    const sheets = [
      parseWorksheetData("COMUNICACIONES", buildRows("CP-RIOBAMBA-COMUN", 5, "COM")),
      parseWorksheetData("ATM RTC ADQ", buildRows("CP-ATM-RTC", 20, "ADQ")),
      parseWorksheetData("ATM RTC AUTH", buildRows("CP-ATM-RTC", 22, "AUTH")),
      parseWorksheetData("ATM BANRED ADQ", buildRows("CP-ATM-BANRED", 21, "ADQ")),
      parseWorksheetData("ATM BANRED AUTH", buildRows("CP-ATM-BANRED", 21, "AUTH")),
      parseWorksheetData("MALLAS", buildRows("CP-MALLAS", 3, "MALLAS")),
    ];

    const { preview } = buildInitialPreview(sheets.filter(Boolean) as NonNullable<(typeof sheets)[number]>[], []);

    expect(preview?.stats).toMatchObject({
      totalRows: 92,
      detected: 92,
      valid: 92,
      errors: 0,
      duplicates: 0,
      sharedIdentifiers: 41,
    });
  });
});
