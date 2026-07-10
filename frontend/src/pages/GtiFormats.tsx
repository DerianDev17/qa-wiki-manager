import { useState, useRef } from "react";
import { Download, FileText, Printer } from "lucide-react";
import { useGtiStore } from "@/store/gtiStore";
import { sanitizeHtml } from "@/utils/sanitize";

function escapeHtml(str: string): string {
  if (!str) return "";
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

interface FormatCard {
  id: string;
  code: string;
  name: string;
  description: string;
}

const FORMATS: FormatCard[] = [
  { id: "for1", code: "GTI-CPP-FOR-1", name: "Plan de pruebas QA", description: "Documento que define el alcance, estrategia, recursos y cronograma de las pruebas" },
  { id: "for2", code: "GTI-CPP-FOR-2", name: "Guion y registro de pruebas", description: "Registro detallado de la ejecución de casos de prueba" },
  { id: "for3", code: "GTI-CPP-FOR-3", name: "Informe de certificación de pruebas QA", description: "Informe final con el resultado de la certificación" },
  { id: "for4", code: "GTI-CPP-FOR-4", name: "Matriz de defectos", description: "Registro y seguimiento de defectos identificados" },
  { id: "for5", code: "GTI-CPP-FOR-5", name: "Registro de lecciones aprendidas QA", description: "Documentación de lecciones aprendidas durante el proceso" },
];

function formatDate(d: string) {
  try { return new Date(d).toLocaleDateString("es-PE"); } catch { return d; }
}

export function GtiFormatsPage() {
  const certifications = useGtiStore((s) => s.certifications);
  const testCases = useGtiStore((s) => s.testCases);
  const defects = useGtiStore((s) => s.defects);
  const [selectedCert, setSelectedCert] = useState("");
  const [selectedFormat, setSelectedFormat] = useState("");
  const previewRef = useRef<HTMLDivElement>(null);

  const cert = certifications.find((c) => c.id === Number(selectedCert));
  const certTC = testCases.filter((tc) => tc.certificationId === Number(selectedCert));
  const certDefects = defects.filter((d) => d.certificationId === Number(selectedCert));

  const generateHTML = () => {
    if (!cert) return "";
    const now = new Date().toLocaleDateString("es-PE");

    switch (selectedFormat) {
      case "for1":
        return `
          <div style="font-family: Arial, sans-serif; max-width: 800px; margin: 0 auto; padding: 40px;">
            <h1 style="text-align: center; font-size: 18px; margin-bottom: 4px;">GTI-CPP-FOR-1</h1>
            <h2 style="text-align: center; font-size: 16px; color: #555; margin-bottom: 30px;">Plan de pruebas QA</h2>
            <table style="width: 100%; border-collapse: collapse; margin-bottom: 20px;">
              <tr><td style="padding: 6px 10px; border: 1px solid #ccc; font-weight: bold; width: 180px;">Código certificación</td><td style="padding: 6px 10px; border: 1px solid #ccc;">${escapeHtml(cert.codigoRequerimiento)}</td></tr>
              <tr><td style="padding: 6px 10px; border: 1px solid #ccc; font-weight: bold;">Nombre</td><td style="padding: 6px 10px; border: 1px solid #ccc;">${escapeHtml(cert.nombre)}</td></tr>
              <tr><td style="padding: 6px 10px; border: 1px solid #ccc; font-weight: bold;">Tipo</td><td style="padding: 6px 10px; border: 1px solid #ccc;">${escapeHtml(cert.tipo.replace(/_/g, " "))}</td></tr>
              <tr><td style="padding: 6px 10px; border: 1px solid #ccc; font-weight: bold;">Responsable QA</td><td style="padding: 6px 10px; border: 1px solid #ccc;">${escapeHtml(cert.administradorQA)}</td></tr>
              <tr><td style="padding: 6px 10px; border: 1px solid #ccc; font-weight: bold;">Tester QA</td><td style="padding: 6px 10px; border: 1px solid #ccc;">${cert.testerQA || "Sin asignar"}</td></tr>
              <tr><td style="padding: 6px 10px; border: 1px solid #ccc; font-weight: bold;">Fecha plan inicio</td><td style="padding: 6px 10px; border: 1px solid #ccc;">${formatDate(cert.fechaPlanInicio)}</td></tr>
              <tr><td style="padding: 6px 10px; border: 1px solid #ccc; font-weight: bold;">Fecha plan fin</td><td style="padding: 6px 10px; border: 1px solid #ccc;">${formatDate(cert.fechaPlanFin)}</td></tr>
              <tr><td style="padding: 6px 10px; border: 1px solid #ccc; font-weight: bold;">Estado</td><td style="padding: 6px 10px; border: 1px solid #ccc;">${cert.estado.replace(/_/g, " ")}</td></tr>
              <tr><td style="padding: 6px 10px; border: 1px solid #ccc; font-weight: bold;">Fecha generación</td><td style="padding: 6px 10px; border: 1px solid #ccc;">${now}</td></tr>
            </table>
            <h3 style="font-size: 14px; margin: 20px 0 10px;">Alcance</h3>
            <p style="font-size: 12px; color: #333;">${escapeHtml(cert.descripcion || "No especificado")}</p>
            <h3 style="font-size: 14px; margin: 20px 0 10px;">Criterios de entrada</h3>
            <ul style="font-size: 12px;">
              ${cert.documentacion.filter(d => d.completed).map(d => `<li>✓ ${escapeHtml(d.label)}</li>`).join("")}
              ${cert.documentacion.filter(d => !d.completed).map(d => `<li>✗ ${escapeHtml(d.label)}</li>`).join("")}
            </ul>
            <h3 style="font-size: 14px; margin: 20px 0 10px;">Recursos</h3>
            <p style="font-size: 12px;">Administrador QA: ${cert.administradorQA} | Tester QA: ${cert.testerQA || "Pendiente"}</p>
            <h3 style="font-size: 14px; margin: 20px 0 10px;">Cronograma</h3>
            <p style="font-size: 12px;">Inicio: ${formatDate(cert.fechaPlanInicio)} | Fin: ${formatDate(cert.fechaPlanFin)}</p>
          </div>
        `;

      case "for2":
        return `
          <div style="font-family: Arial, sans-serif; max-width: 800px; margin: 0 auto; padding: 40px;">
            <h1 style="text-align: center; font-size: 18px; margin-bottom: 4px;">GTI-CPP-FOR-2</h1>
            <h2 style="text-align: center; font-size: 16px; color: #555; margin-bottom: 30px;">Guion y registro de pruebas</h2>
            <table style="width: 100%; border-collapse: collapse; margin-bottom: 20px;">
              <tr><td style="padding: 6px 10px; border: 1px solid #ccc; font-weight: bold;">Certificación</td><td style="padding: 6px 10px; border: 1px solid #ccc;">${cert.nombre}</td></tr>
              <tr><td style="padding: 6px 10px; border: 1px solid #ccc; font-weight: bold;">Tester</td><td style="padding: 6px 10px; border: 1px solid #ccc;">${cert.testerQA || "N/A"}</td></tr>
              <tr><td style="padding: 6px 10px; border: 1px solid #ccc; font-weight: bold;">Fecha</td><td style="padding: 6px 10px; border: 1px solid #ccc;">${now}</td></tr>
            </table>
            <table style="width: 100%; border-collapse: collapse;">
              <thead><tr style="background: #f5f5f5;">
                <th style="padding: 8px 10px; border: 1px solid #ccc; text-align: left; font-size: 12px;">ID</th>
                <th style="padding: 8px 10px; border: 1px solid #ccc; text-align: left; font-size: 12px;">Nombre</th>
                <th style="padding: 8px 10px; border: 1px solid #ccc; text-align: left; font-size: 12px;">Tipo</th>
                <th style="padding: 8px 10px; border: 1px solid #ccc; text-align: left; font-size: 12px;">Estado</th>
                <th style="padding: 8px 10px; border: 1px solid #ccc; text-align: left; font-size: 12px;">Resultado</th>
              </tr></thead>
              <tbody>
                ${certTC.length === 0 ? '<tr><td colspan="5" style="padding: 20px; text-align: center; font-size: 12px; color: #999;">No hay casos registrados</td></tr>' :
                  certTC.map(tc => `<tr>
                    <td style="padding: 6px 10px; border: 1px solid #ccc; font-size: 11px; font-family: monospace;">${escapeHtml(tc.identificador)}</td>
                    <td style="padding: 6px 10px; border: 1px solid #ccc; font-size: 11px;">${escapeHtml(tc.nombre)}</td>
                    <td style="padding: 6px 10px; border: 1px solid #ccc; font-size: 11px;">${escapeHtml(tc.tipoPrueba)}</td>
                    <td style="padding: 6px 10px; border: 1px solid #ccc; font-size: 11px;">${tc.estado.replace(/_/g, " ")}</td>
                    <td style="padding: 6px 10px; border: 1px solid #ccc; font-size: 11px;">${tc.resultadoEsperado || "—"}</td>
                  </tr>`).join("")}
              </tbody>
            </table>
          </div>
        `;

      case "for3":
        const completadosCert = certTC.filter(tc => tc.estado === "completo" || tc.estado === "no_aplica").length;
        const fallidosCert = certTC.filter(tc => tc.estado === "fallido").length;
        return `
          <div style="font-family: Arial, sans-serif; max-width: 800px; margin: 0 auto; padding: 40px;">
            <h1 style="text-align: center; font-size: 18px; margin-bottom: 4px;">GTI-CPP-FOR-3</h1>
            <h2 style="text-align: center; font-size: 16px; color: #555; margin-bottom: 30px;">Informe de certificación de pruebas QA</h2>
            <table style="width: 100%; border-collapse: collapse; margin-bottom: 20px;">
              <tr><td style="padding: 6px 10px; border: 1px solid #ccc; font-weight: bold;">Certificación</td><td style="padding: 6px 10px; border: 1px solid #ccc;">${cert.nombre}</td></tr>
              <tr><td style="padding: 6px 10px; border: 1px solid #ccc; font-weight: bold;">Código</td><td style="padding: 6px 10px; border: 1px solid #ccc;">${cert.codigoRequerimiento}</td></tr>
              <tr><td style="padding: 6px 10px; border: 1px solid #ccc; font-weight: bold;">Responsable</td><td style="padding: 6px 10px; border: 1px solid #ccc;">${cert.administradorQA}</td></tr>
              <tr><td style="padding: 6px 10px; border: 1px solid #ccc; font-weight: bold;">Resultado</td><td style="padding: 6px 10px; border: 1px solid #ccc; font-weight: bold; color: ${cert.estado === "certificada" ? "green" : cert.estado === "no_certificada" ? "red" : "orange"};">${cert.estado === "certificada" ? "CERTIFICADA" : cert.estado === "no_certificada" ? "NO CERTIFICADA" : "EN PROCESO"}</td></tr>
            </table>
            <h3 style="font-size: 14px; margin: 20px 0 10px;">Resumen de resultados</h3>
            <table style="width: 100%; border-collapse: collapse;">
              <tr><td style="padding: 6px 10px; border: 1px solid #ccc;">Total casos</td><td style="padding: 6px 10px; border: 1px solid #ccc;">${certTC.length}</td></tr>
              <tr><td style="padding: 6px 10px; border: 1px solid #ccc;">Aprobados</td><td style="padding: 6px 10px; border: 1px solid #ccc;">${completadosCert}</td></tr>
              <tr><td style="padding: 6px 10px; border: 1px solid #ccc;">Fallidos</td><td style="padding: 6px 10px; border: 1px solid #ccc;">${fallidosCert}</td></tr>
              <tr><td style="padding: 6px 10px; border: 1px solid #ccc;">Defectos altos</td><td style="padding: 6px 10px; border: 1px solid #ccc;">${certDefects.filter(d => d.clasificacion === "alto").length}</td></tr>
              <tr><td style="padding: 6px 10px; border: 1px solid #ccc;">Defectos medios</td><td style="padding: 6px 10px; border: 1px solid #ccc;">${certDefects.filter(d => d.clasificacion === "medio").length}</td></tr>
              <tr><td style="padding: 6px 10px; border: 1px solid #ccc;">Defectos bajos</td><td style="padding: 6px 10px; border: 1px solid #ccc;">${certDefects.filter(d => d.clasificacion === "bajo").length}</td></tr>
            </table>
            <p style="font-size: 12px; color: #666; margin-top: 30px;">Fecha de emisión: ${now}</p>
          </div>
        `;

      case "for4":
        const altoCount = certDefects.filter(d => d.clasificacion === "alto").length;
        const medioCount = certDefects.filter(d => d.clasificacion === "medio").length;
        const bajoCount = certDefects.filter(d => d.clasificacion === "bajo").length;
        return `
          <div style="font-family: Arial, sans-serif; max-width: 800px; margin: 0 auto; padding: 40px;">
            <h1 style="text-align: center; font-size: 18px; margin-bottom: 4px;">GTI-CPP-FOR-4</h1>
            <h2 style="text-align: center; font-size: 16px; color: #555; margin-bottom: 30px;">Matriz de defectos</h2>
            <table style="width: 100%; border-collapse: collapse; margin-bottom: 20px;">
              <tr><td style="padding: 6px 10px; border: 1px solid #ccc; font-weight: bold;">Certificación</td><td style="padding: 6px 10px; border: 1px solid #ccc;">${cert.nombre}</td></tr>
              <tr><td style="padding: 6px 10px; border: 1px solid #ccc; font-weight: bold;">Fecha</td><td style="padding: 6px 10px; border: 1px solid #ccc;">${now}</td></tr>
              <tr><td style="padding: 6px 10px; border: 1px solid #ccc; font-weight: bold;">Total defectos</td><td style="padding: 6px 10px; border: 1px solid #ccc;">${certDefects.length}</td></tr>
              <tr><td style="padding: 6px 10px; border: 1px solid #ccc; font-weight: bold;">Alto / Medio / Bajo</td><td style="padding: 6px 10px; border: 1px solid #ccc;">${altoCount} / ${medioCount} / ${bajoCount}</td></tr>
            </table>
            ${certDefects.length > 0 ? `<table style="width: 100%; border-collapse: collapse;">
              <thead><tr style="background: #f5f5f5;">
                <th style="padding: 8px 10px; border: 1px solid #ccc; text-align: left; font-size: 11px;">ID</th>
                <th style="padding: 8px 10px; border: 1px solid #ccc; text-align: left; font-size: 11px;">Descripción</th>
                <th style="padding: 8px 10px; border: 1px solid #ccc; text-align: left; font-size: 11px;">Clasificación</th>
                <th style="padding: 8px 10px; border: 1px solid #ccc; text-align: left; font-size: 11px;">Estado</th>
                <th style="padding: 8px 10px; border: 1px solid #ccc; text-align: left; font-size: 11px;">Responsable</th>
              </tr></thead>
              <tbody>
                ${certDefects.map(d => `<tr>
                  <td style="padding: 6px 10px; border: 1px solid #ccc; font-size: 11px; font-family: monospace;">${d.identificador}</td>
                  <td style="padding: 6px 10px; border: 1px solid #ccc; font-size: 11px;">${escapeHtml(d.descripcion)}</td>
                  <td style="padding: 6px 10px; border: 1px solid #ccc; font-size: 11px;">${d.clasificacion}</td>
                  <td style="padding: 6px 10px; border: 1px solid #ccc; font-size: 11px;">${d.estado.replace(/_/g, " ")}</td>
                  <td style="padding: 6px 10px; border: 1px solid #ccc; font-size: 11px;">${d.responsableSolucion || "—"}</td>
                </tr>`).join("")}
              </tbody>
            </table>` : '<p style="font-size: 12px; color: #999; text-align: center;">No hay defectos registrados</p>'}
          </div>
        `;

      case "for5":
        return `
          <div style="font-family: Arial, sans-serif; max-width: 800px; margin: 0 auto; padding: 40px;">
            <h1 style="text-align: center; font-size: 18px; margin-bottom: 4px;">GTI-CPP-FOR-5</h1>
            <h2 style="text-align: center; font-size: 16px; color: #555; margin-bottom: 30px;">Registro de lecciones aprendidas QA</h2>
            <table style="width: 100%; border-collapse: collapse; margin-bottom: 20px;">
              <tr><td style="padding: 6px 10px; border: 1px solid #ccc; font-weight: bold;">Certificación</td><td style="padding: 6px 10px; border: 1px solid #ccc;">${cert.nombre}</td></tr>
              <tr><td style="padding: 6px 10px; border: 1px solid #ccc; font-weight: bold;">Código</td><td style="padding: 6px 10px; border: 1px solid #ccc;">${cert.codigoRequerimiento}</td></tr>
              <tr><td style="padding: 6px 10px; border: 1px solid #ccc; font-weight: bold;">Fecha</td><td style="padding: 6px 10px; border: 1px solid #ccc;">${now}</td></tr>
            </table>
            ${cert.leccionesAprendidas.length === 0 ? '<p style="font-size: 12px; color: #999; text-align: center;">No hay lecciones aprendidas registradas</p>' :
              cert.leccionesAprendidas.map(l => `
                <div style="margin-bottom: 16px; padding: 12px; border: 1px solid #eee; border-radius: 4px;">
                  <p style="font-size: 12px; font-weight: bold; margin: 0 0 4px;">${escapeHtml(l.category)}</p>
                  <p style="font-size: 11px; color: #555; margin: 0 0 4px;">${escapeHtml(l.description)}</p>
                  ${l.impact ? `<p style="font-size: 11px; color: #777; margin: 0;"><strong>Impacto:</strong> ${escapeHtml(l.impact)}</p>` : ""}
                  ${l.recommendation ? `<p style="font-size: 11px; color: #777; margin: 0;"><strong>Recomendación:</strong> ${escapeHtml(l.recommendation)}</p>` : ""}
                  <p style="font-size: 10px; color: #999; margin: 4px 0 0;">${new Date(l.date).toLocaleDateString("es-PE")} - ${l.author}</p>
                </div>
              `).join("")}
          </div>
        `;

      default:
        return "<p>Seleccione un formato</p>";
    }
  };

  const handleDownload = () => {
    if (!previewRef.current) return;
    const html = previewRef.current.innerHTML;
    const blob = new Blob([`
      <html><head><meta charset="UTF-8"></head><body>${html}</body></html>
    `], { type: "text/html;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${selectedFormat}_${cert?.codigoRequerimiento || "formato"}.html`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handlePrint = () => {
    if (!previewRef.current) return;
    const html = sanitizeHtml(previewRef.current.innerHTML);
    const safeTitle = escapeHtml(selectedFormat);
    const blob = new Blob([`
      <html><head><meta charset="UTF-8"><title>${safeTitle}</title></head><body>${html}</body></html>
    `], { type: "text/html;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const win = window.open(url, "_blank");
    if (!win) {
      const a = document.createElement("a");
      a.href = url;
      a.download = `${safeTitle}_print.html`;
      a.click();
    }
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <div className="py-6 px-4 max-w-5xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Formatos oficiales</h1>
        <p className="text-sm text-gray-500 dark:text-gray-400">Documentos del proceso GTI-CPP-PRO</p>
      </div>

      {/* Format selection */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
        {FORMATS.map((fmt) => (
          <button key={fmt.id} onClick={() => { setSelectedFormat(fmt.id); setSelectedCert(""); }}
            className={`text-left p-4 rounded-xl border transition-colors ${
              selectedFormat === fmt.id
                ? "border-blue-300 dark:border-blue-700 bg-blue-50 dark:bg-blue-900/20"
                : "border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 hover:border-blue-200"
            }`}>
            <FileText className={`w-8 h-8 mb-2 ${selectedFormat === fmt.id ? "text-blue-600" : "text-gray-400"}`} />
            <p className="text-sm font-semibold text-gray-900 dark:text-white">{fmt.code}</p>
            <p className="text-xs text-gray-500 mt-1">{fmt.name}</p>
            <p className="text-xs text-gray-400 mt-1">{fmt.description}</p>
          </button>
        ))}
      </div>

      {selectedFormat && (
        <>
          {/* Certification selector */}
          <div className="mb-6">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Seleccionar certificación</label>
            <select value={selectedCert} onChange={(e) => setSelectedCert(e.target.value)}
              className="w-full max-w-md px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-sm">
              <option value="">— Seleccione una certificación —</option>
              {certifications.map((c) => (
                <option key={c.id} value={c.id}>{c.codigoRequerimiento} - {c.nombre}</option>
              ))}
            </select>
          </div>

          {cert && (
            <>
              {/* Actions */}
              <div className="flex items-center gap-2 mb-4">
                <button onClick={handleDownload}
                  className="flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-blue-600 bg-blue-50 dark:bg-blue-900/20 rounded-lg hover:bg-blue-100">
                  <Download className="w-4 h-4" /> Descargar HTML
                </button>
                <button onClick={handlePrint}
                  className="flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-gray-600 bg-gray-100 dark:bg-gray-800 rounded-lg hover:bg-gray-200">
                  <Printer className="w-4 h-4" /> Imprimir
                </button>
              </div>

              {/* Preview */}
              <div className="bg-white rounded-xl border border-gray-200 p-8 overflow-auto max-h-[800px]">
                <div ref={previewRef} dangerouslySetInnerHTML={{ __html: sanitizeHtml(generateHTML()) }} />
              </div>
            </>
          )}
        </>
      )}
    </div>
  );
}
