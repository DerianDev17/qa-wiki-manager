import { describe, expect, it } from "vitest";
import { getReopenStatuses } from "./helpers";

describe("certification helpers", () => {
  it("offers reopen states from final certification statuses", () => {
    expect(getReopenStatuses("certificada")).toContain("pendiente_cierre");
    expect(getReopenStatuses("cerrada")).toContain("pendiente_cierre");
  });

  it("does not offer reopen states from active statuses", () => {
    expect(getReopenStatuses("validando_ambiente_qa")).toEqual([]);
  });
});
