import { expect, test } from "./fixtures";

test.describe("Paneles rápidos de la barra lateral", () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      const now = Date.now();
      window.localStorage.setItem("qa-wiki-visited", JSON.stringify([
        {
          type: "certification",
          id: 901,
          name: "Certificación Portal Ciudadano",
          href: "/certifications/901",
          icon: "📋",
          parentName: "Calidad digital",
          timestamp: now,
        },
      ]));
      window.localStorage.setItem("qa_wiki_favorites", JSON.stringify([
        {
          type: "certification",
          id: 901,
          name: "Portal Ciudadano",
          href: "/certifications/901",
          parentName: "Calidad digital",
          createdAt: now,
        },
      ]));
    });
  });

  test("opens searchable recent and favorite menus without leaving the page", async ({ page }) => {
    await page.goto("/dashboard");

    const recentTrigger = page.getByRole("button", { name: "Recientes", exact: true });
    await expect(recentTrigger).toHaveAttribute("aria-expanded", "false");
    await recentTrigger.click();

    const recentPanel = page.getByRole("dialog", { name: "Recientes" });
    await expect(recentPanel).toBeVisible();
    await expect(recentTrigger).toHaveAttribute("aria-expanded", "true");
    await expect(recentPanel.getByText("Certificación Portal Ciudadano")).toBeVisible();
    await expect(recentPanel.getByRole("link", { name: "Ver todos los elementos recientes" })).toBeVisible();
    await expect(page).toHaveURL(/\/dashboard$/);

    const recentSearch = recentPanel.getByPlaceholder("Buscar elementos recientes");
    await recentSearch.fill("sin coincidencias");
    await expect(recentPanel.getByText("No encontramos coincidencias")).toBeVisible();
    await recentSearch.clear();

    if (process.env.CAPTURE_SIDEBAR_PANEL_SCREENSHOT) {
      await page.screenshot({ path: "test-results/sidebar-recent-panel.png", fullPage: true });
    }

    await page.getByRole("button", { name: "Marcadas como favoritas" }).click();

    const favoritesPanel = page.getByRole("dialog", { name: "Marcadas como favoritas" });
    await expect(favoritesPanel).toBeVisible();
    await expect(recentPanel).toBeHidden();
    await expect(favoritesPanel.getByText("Portal Ciudadano")).toBeVisible();
    await expect(favoritesPanel.getByRole("link", { name: "Ver todos los favoritos" })).toBeVisible();

    await page.keyboard.press("Escape");
    await expect(favoritesPanel).toBeHidden();
  });

  test("keeps the quick menu inside a mobile viewport", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/dashboard");
    await page.getByRole("button", { name: "Abrir navegación" }).click();
    await page.getByRole("button", { name: "Recientes", exact: true }).click();

    await expect(page.getByRole("dialog", { name: "Recientes" })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
  });
});
