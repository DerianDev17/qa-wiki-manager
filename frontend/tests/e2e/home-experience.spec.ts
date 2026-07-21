import { expect, test } from "./fixtures";

test.describe("Experiencia de inicio", () => {
  test("shows project and goal status views", async ({ page }) => {
    await page.goto("/status-updates");

    await expect(page.getByRole("heading", { name: "Actualizaciones de estado" })).toBeVisible();
    await expect(page.getByRole("tab", { name: "Proyectos" })).toHaveAttribute("aria-selected", "true");
    await expect(page.getByText("Según lo previsto", { exact: true })).toBeVisible();
    await expect(page.getByText("En riesgo", { exact: true })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Nuevos proyectos" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Proyectos completados" })).toBeVisible();

    if (process.env.CAPTURE_HOME_EXPERIENCE) {
      await page.screenshot({ path: "test-results/status-updates-projects.png", fullPage: true });
    }

    await page.getByRole("tab", { name: "Metas" }).click();

    await expect(page.getByRole("tab", { name: "Metas" })).toHaveAttribute("aria-selected", "true");
    await expect(page.getByText("Ejecución de casos", { exact: true }).first()).toBeVisible();
    await expect(page.getByText("Documentación obligatoria", { exact: true }).first()).toBeVisible();
    await expect(page.getByRole("heading", { name: "Metas destacadas" })).toBeVisible();
  });

  test("provides a useful work chat on Para ti", async ({ page }) => {
    await page.goto("/for-you");

    await expect(page.getByRole("heading", { name: /¿Qué toca hacer hoy\?/ })).toBeVisible();
    const chatInput = page.getByPlaceholder("Pregunta lo que quieras sobre el trabajo");
    await expect(chatInput).toBeVisible();
    await chatInput.fill("¿Qué requiere atención?");
    await page.getByRole("button", { name: "Enviar pregunta" }).click();

    await expect(page.getByRole("heading", { name: "Resumen de QA" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Visitados con frecuencia" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "¿Y ahora qué?" })).toBeVisible();
    await expect(page.getByRole("button", { name: "En lo que he trabajado" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Con visitas" })).toBeVisible();

    if (process.env.CAPTURE_HOME_EXPERIENCE) {
      await page.screenshot({ path: "test-results/for-you-chat.png", fullPage: true });
    }
  });

  test("removes the redundant Inicio title and stays responsive", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/for-you");
    await page.getByRole("button", { name: "Abrir navegación" }).click();

    const sidebar = page.locator("aside");
    await expect(sidebar.getByText("Inicio", { exact: true })).toHaveCount(0);
    await expect(sidebar.getByRole("link", { name: "Para ti" })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
  });
});
