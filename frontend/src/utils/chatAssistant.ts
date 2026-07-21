export interface ChatOperationalContext {
  activeCertifications: number;
  certificationsWithAlerts: number;
  executionPercent: number;
  openDefects: number;
  documentationPercent: number;
}

export interface ChatReply {
  body: string;
  supported: boolean;
  contextLabel: "Datos operativos" | "Sin fuente disponible";
}

function normalizeQuestion(question: string) {
  return question
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

export function buildChatReply(
  question: string,
  context: ChatOperationalContext,
): ChatReply {
  const normalized = normalizeQuestion(question);

  if (normalized.includes("defecto") || normalized.includes("bug")) {
    const body = context.openDefects === 0
      ? "No hay defectos abiertos registrados en los datos operativos actuales."
      : `Hay ${context.openDefects} ${context.openDefects === 1 ? "defecto abierto" : "defectos abiertos"} en los datos operativos actuales.`;
    return { body, supported: true, contextLabel: "Datos operativos" };
  }

  if (normalized.includes("document")) {
    return {
      body: `La documentación obligatoria registra un avance promedio de ${context.documentationPercent}% en los datos operativos actuales.`,
      supported: true,
      contextLabel: "Datos operativos",
    };
  }

  if (normalized.includes("ejec") || normalized.includes("casos")) {
    return {
      body: `La ejecución global registrada actualmente es de ${context.executionPercent}%.`,
      supported: true,
      contextLabel: "Datos operativos",
    };
  }

  if (
    normalized.includes("atencion") ||
    normalized.includes("prioridad") ||
    normalized.includes("hoy") ||
    normalized.includes("alerta")
  ) {
    const body = context.certificationsWithAlerts === 0
      ? "No hay certificaciones con alertas en los datos operativos actuales."
      : `${context.certificationsWithAlerts} ${context.certificationsWithAlerts === 1 ? "certificación requiere" : "certificaciones requieren"} atención en los datos operativos actuales.`;
    return { body, supported: true, contextLabel: "Datos operativos" };
  }

  if (
    normalized.includes("certificacion") ||
    normalized.includes("estado") ||
    normalized.includes("resumen")
  ) {
    return {
      body: `Hay ${context.activeCertifications} ${context.activeCertifications === 1 ? "certificación activa" : "certificaciones activas"}; ${context.certificationsWithAlerts} ${context.certificationsWithAlerts === 1 ? "tiene" : "tienen"} alertas.`,
      supported: true,
      contextLabel: "Datos operativos",
    };
  }

  return {
    body: "No puedo responder esa consulta con una fuente verificable porque la base de conocimiento todavía no está conectada. En esta etapa solo puedo consultar el resumen operativo de certificaciones, ejecución, defectos y documentación.",
    supported: false,
    contextLabel: "Sin fuente disponible",
  };
}
