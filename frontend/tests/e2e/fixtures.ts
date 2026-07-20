import { createHmac } from "node:crypto";
import { expect, test as base } from "@playwright/test";
import { E2E_BACKEND_URL, E2E_SECRET_KEY } from "./config";

interface DevelopmentUser {
  id: number;
  username: string;
  rol: string;
}

function encodeBase64Url(value: object | string): string {
  const text = typeof value === "string" ? value : JSON.stringify(value);
  return Buffer.from(text).toString("base64url");
}

function createAccessToken(user: DevelopmentUser): string {
  const header = encodeBase64Url({ alg: "HS256", typ: "JWT" });
  const payload = encodeBase64Url({
    sub: String(user.id),
    username: user.username,
    rol: user.rol,
    exp: Math.floor(Date.now() / 1000) + 60 * 60,
  });
  const unsignedToken = `${header}.${payload}`;
  const signature = createHmac("sha256", E2E_SECRET_KEY)
    .update(unsignedToken)
    .digest("base64url");

  return `${unsignedToken}.${signature}`;
}

export const test = base.extend({
  page: async ({ page, request }, use) => {
    const response = await request.get(`${E2E_BACKEND_URL}/api/auth/me`);
    expect(response.ok(), "The E2E backend must expose the DEBUG development user").toBeTruthy();

    const user = (await response.json()) as DevelopmentUser;
    const token = createAccessToken(user);

    await page.addInitScript(
      ({ accessToken }) => {
        window.localStorage.setItem("gti-auth-token", accessToken);
      },
      { accessToken: token },
    );

    await use(page);
  },
});

export { expect } from "@playwright/test";
