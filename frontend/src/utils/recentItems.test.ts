import { describe, expect, it } from "vitest";
import { buildRecentItems, filterRecentItems } from "./recentItems";
import type { GtiCertification, Space } from "@/types";
import type { VisitedItem } from "@/hooks/useVisitedItems";

const space: Space = {
  id: 10,
  key: "QA",
  name: "Pruebas QA",
  description: null,
  icon: "🏠",
  color: "#2563eb",
  is_public: true,
  status: "active",
  owner_id: null,
  owner_name: null,
  start_date: null,
  end_date: null,
  tags: [],
  banner_url: null,
  created_at: "2026-05-01T00:00:00.000Z",
  updated_at: "2026-05-03T00:00:00.000Z",
};

const cert: GtiCertification = {
  id: 20,
  space_id: 10,
  codigoRequerimiento: "REQ-20",
  nombre: "Certificacion ambiente QA",
  tipo: "requerimiento_interno",
  solicitante: "QA",
  responsableFuncional: "QA",
  administradorQA: "Admin QA",
  testerQA: "Tester QA",
  estado: "nueva_solicitud",
  prioridad: "medium",
  fechaSolicitud: "2026-05-02T00:00:00.000Z",
  fechaPlanInicio: "",
  fechaPlanFin: "",
  descripcion: "",
  documentacion: [],
  suspensiones: [],
  leccionesAprendidas: [],
  historialEstado: [],
  etiquetas: [],
  createdAt: "2026-05-02T00:00:00.000Z",
  updatedAt: "2026-05-04T00:00:00.000Z",
};

describe("recentItems", () => {
  it("builds work items sorted by latest activity", () => {
    const items = buildRecentItems({
      certifications: [cert],
      spaces: [space],
      visitedItems: [],
    });

    expect(items.map((item) => item.title)).toEqual([
      "Certificacion ambiente QA",
      "Pruebas QA",
    ]);
    expect(items[0]).toMatchObject({
      type: "certification",
      href: "/certifications/20",
      context: "Pruebas QA · REQ-20 · nueva solicitud",
    });
  });

  it("keeps visit items sorted by timestamp and filters by title", () => {
    const visitedItems: VisitedItem[] = [
      {
        type: "space",
        id: 10,
        name: "Pruebas QA",
        href: "/spaces/10",
        icon: "🏠",
        timestamp: 2,
      },
      {
        type: "page",
        id: 30,
        name: "Manual de regresion",
        href: "/pages/30/edit",
        timestamp: 3,
      },
    ];

    const items = buildRecentItems({
      certifications: [],
      spaces: [],
      visitedItems,
      source: "visits",
    });

    expect(items.map((item) => item.title)).toEqual([
      "Manual de regresion",
      "Pruebas QA",
    ]);
    expect(filterRecentItems(items, "regresion")).toHaveLength(1);
  });
});
