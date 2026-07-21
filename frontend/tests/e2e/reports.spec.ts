import { expect, test } from "./fixtures";

test.describe("Centro de reportes QA", () => {
  test("shows certification health by default and preserves the time report", async ({ page }) => {
    await page.goto("/time-reports");

    await expect(page.getByRole("heading", { name: "Centro de reportes" })).toBeVisible();
    await expect(page.getByRole("tab", { name: "Certificaciones" })).toHaveAttribute("aria-selected", "true");
    await expect(page.getByRole("heading", { name: "Detalle de certificaciones" })).toBeVisible();
    await expect(page.getByText("Certificaciones activas")).toBeVisible();
    await expect(page.getByText("Defectos abiertos", { exact: true })).toBeVisible();

    if (process.env.CAPTURE_REPORT_SCREENSHOT) {
      await page.screenshot({ path: "test-results/reports-certifications.png", fullPage: true });
    }

    await page.getByRole("tab", { name: "Horas registradas" }).click();

    await expect(page.getByRole("tab", { name: "Horas registradas" })).toHaveAttribute("aria-selected", "true");
    await expect(page.getByText("Tiempo total")).toBeVisible();
    await expect(page.getByRole("link", { name: "Excel" })).toBeVisible();
  });

  test("keeps the certification report free of horizontal scrolling", async ({ page }) => {
    await page.setViewportSize({ width: 768, height: 900 });
    await page.goto("/time-reports");

    await expect(page.getByRole("heading", { name: "Detalle de certificaciones" })).toBeVisible();

    const horizontalScrollContainers = await page.evaluate(() =>
      Array.from(document.querySelectorAll<HTMLElement>("main *"))
        .filter((element) => element.scrollWidth > element.clientWidth + 1)
        .filter((element) => {
          const overflowX = window.getComputedStyle(element).overflowX;
          return overflowX === "auto" || overflowX === "scroll";
        })
        .map((element) => ({
          tag: element.tagName,
          className: element.className,
        })),
    );

    expect(horizontalScrollContainers).toEqual([]);
  });
});
