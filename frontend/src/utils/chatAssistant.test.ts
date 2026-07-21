import { describe, expect, it } from "vitest";
import { buildChatReply, type ChatOperationalContext } from "./chatAssistant";

const context: ChatOperationalContext = {
  activeCertifications: 4,
  certificationsWithAlerts: 2,
  executionPercent: 68,
  openDefects: 3,
  documentationPercent: 75,
};

describe("chatAssistant", () => {
  it("answers supported questions using the operational context", () => {
    const reply = buildChatReply("¿Cuántos defectos abiertos hay?", context);

    expect(reply.supported).toBe(true);
    expect(reply.body).toContain("3 defectos abiertos");
    expect(reply.contextLabel).toBe("Datos operativos");
  });

  it("does not invent answers when the knowledge base is not connected", () => {
    const reply = buildChatReply("¿Qué dice el manual de regresión?", context);

    expect(reply.supported).toBe(false);
    expect(reply.body).toContain("base de conocimiento todavía no está conectada");
    expect(reply.contextLabel).toBe("Sin fuente disponible");
  });

  it("recognizes questions regardless of accents or capitalization", () => {
    const reply = buildChatReply("¿QUÉ EJECUCIÓN TENEMOS?", context);

    expect(reply.supported).toBe(true);
    expect(reply.body).toContain("68%");
  });
});
