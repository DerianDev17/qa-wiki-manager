import { test, expect } from '@playwright/test';

test.describe('Dashboard', () => {
  test('should load dashboard page', async ({ page }) => {
    await page.goto('/');
    
    await expect(page.locator('text=Dashboard')).toBeVisible();
    await expect(page.locator('text=Vista general de tu wiki')).toBeVisible();
  });

  test('should show stats cards', async ({ page }) => {
    await page.goto('/');
    
    await expect(page.locator('text=Espacios')).toBeVisible();
    await expect(page.locator('text=Páginas')).toBeVisible();
    await expect(page.locator('text=Casos Aprobados')).toBeVisible();
    await expect(page.locator('text=Casos Pendientes')).toBeVisible();
  });

  test('should show sidebar navigation', async ({ page }) => {
    await page.goto('/');
    
    await expect(page.locator('text=QA Wiki')).toBeVisible();
    await expect(page.locator('text=Dashboard')).toBeVisible();
    await expect(page.locator('text=Espacios')).toBeVisible();
    await expect(page.locator('text=Certificaciones')).toBeVisible();
  });
});
