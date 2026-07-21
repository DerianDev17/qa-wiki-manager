import { expect, test } from "./fixtures";

test.describe("Dashboard", () => {
  test("should load the QA control panel", async ({ page }) => {
    const response = await page.goto("/dashboard");

    await expect(page).toHaveURL(/\/dashboard$/);
    await expect(page.getByRole("heading", { name: "Panel de control QA", exact: true })).toBeVisible();
    await expect(page.getByText("Prioridades, ejecución y carga del equipo en una sola vista.")).toBeVisible();
    await expect(page.getByRole("link", { name: "Ver reportes" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Nueva certificación" })).toBeVisible();
    expect(response?.headers()["content-security-policy"]).toContain("frame-ancestors 'none'");
    expect(response?.headers()["content-security-policy"]).not.toContain("'unsafe-eval'");
  });

  test("should show operational priorities and portfolio health", async ({ page }) => {
    await page.goto("/dashboard");

    await expect(page.getByText("Certificaciones activas", { exact: true })).toBeVisible();
    await expect(page.getByText("Casos ejecutados", { exact: true })).toBeVisible();
    await expect(page.getByText("Defectos abiertos", { exact: true })).toBeVisible();
    await expect(page.getByText("Documentación lista", { exact: true })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Atención inmediata" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Carga del equipo" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Actividad reciente" })).toBeVisible();

    if (process.env.CAPTURE_DASHBOARD_SCREENSHOT) {
      await page.screenshot({ path: "test-results/dashboard-improved.png", fullPage: true });
    }
  });

  test("should provide mobile sidebar navigation without horizontal overflow", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/dashboard");

    const mobileMenu = page.getByRole("button", { name: "Abrir navegación" });
    await expect(mobileMenu).toBeVisible();
    await mobileMenu.click();

    await expect(page.getByRole("link", { name: "QA Wiki" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Para ti" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Recientes", exact: true })).toBeVisible();
    await expect(page.getByRole("link", { name: "Etiquetas" })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
  });
});
