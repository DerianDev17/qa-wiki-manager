import { describe, expect, it } from "vitest";
import { filterExistingVisitedItems, type VisitedItem } from "./useVisitedItems";

const baseItem = {
  href: "/",
  timestamp: 1,
};

describe("filterExistingVisitedItems", () => {
  it("removes visited certifications that no longer exist", () => {
    const items: VisitedItem[] = [
      {
        ...baseItem,
        type: "certification",
        id: 1,
        name: "atm",
        href: "/certifications/1",
      },
      {
        ...baseItem,
        type: "space",
        id: 2,
        name: "Pruebas QA",
        href: "/spaces/2",
      },
    ];

    const filtered = filterExistingVisitedItems(items, {
      certificationIds: new Set([99]),
      spaceIds: new Set([2]),
    });

    expect(filtered).toEqual([items[1]]);
  });
});
