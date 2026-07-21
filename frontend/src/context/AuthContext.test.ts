import { describe, expect, it } from "vitest";
import type { AuthUser } from "@/types";
import { userHasPermission } from "./AuthContext";

const baseUser: AuthUser = {
  id: 1,
  username: "qa",
  nombre: "QA",
  rol: "tester_qa",
};

describe("userHasPermission", () => {
  it("allows super admins to use every permission", () => {
    expect(userHasPermission({ ...baseUser, super_admin: true }, "cert:close")).toBe(true);
  });

  it("does not allow testers to close certifications", () => {
    expect(userHasPermission(baseUser, "cert:close")).toBe(false);
  });

  it("does not allow testers to assign certifications", () => {
    expect(userHasPermission(baseUser, "cert:assign-tester")).toBe(false);
  });

  it("allows QA administrators to assign certifications", () => {
    expect(
      userHasPermission(
        { ...baseUser, rol: "administrador_qa" },
        "cert:assign-tester",
      ),
    ).toBe(true);
  });
});
