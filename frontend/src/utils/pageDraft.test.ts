import { describe, expect, it } from "vitest";
import { decidePageDraftUpdate } from "./pageDraft";

describe("decidePageDraftUpdate", () => {
  it("preserves a dirty draft when another user changes the same page", () => {
    expect(decidePageDraftUpdate({
      loadedPageId: 7,
      incomingPageId: 7,
      title: "Mi borrador",
      content: "Trabajo local",
      originalTitle: "Original",
      originalContent: "Original",
      incomingTitle: "Cambio remoto",
      incomingContent: "Original",
    })).toBe("preserve-conflict");
  });

  it("hydrates an untouched draft with remote data", () => {
    expect(decidePageDraftUpdate({
      loadedPageId: 7,
      incomingPageId: 7,
      title: "Original",
      content: "Original",
      originalTitle: "Original",
      originalContent: "Original",
      incomingTitle: "Cambio remoto",
      incomingContent: "Actualizado",
    })).toBe("hydrate");
  });

  it("ignores equivalent refetches while the local draft is dirty", () => {
    expect(decidePageDraftUpdate({
      loadedPageId: 7,
      incomingPageId: 7,
      title: "Mi borrador",
      content: "Trabajo local",
      originalTitle: "Original",
      originalContent: "Original",
      incomingTitle: "Original",
      incomingContent: "Original",
    })).toBe("preserve");
  });
});
