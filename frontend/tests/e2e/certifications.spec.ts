import { test, expect } from '@playwright/test';

test.describe('Certifications', () => {
  test('should navigate to certifications list', async ({ page }) => {
    await page.goto('/');
    
    await page.locator('text=Ver todas').first().click();
    
    await expect(page).toHaveURL(/\/certifications/);
  });

  test('should show certifications page', async ({ page }) => {
    await page.goto('/certifications');
    
    await expect(page.locator('text=Certificaciones')).toBeVisible();
    await expect(page.locator('button:text("Nueva certificación")')).toBeVisible();
  });

  test('should navigate to create certification', async ({ page }) => {
    await page.goto('/certifications');
    
    await page.locator('button:text("Nueva certificación")').click();
    
    await expect(page.locator('text=Nueva certificación')).toBeVisible();
  });

  test('should show generator page', async ({ page }) => {
    await page.goto('/generator');
    
    await expect(page.locator('text=Generador de Documentos')).toBeVisible();
    await expect(page.locator('text=Configuración del lote')).toBeVisible();
    await expect(page.locator('label:text("Prefijo")')).toBeVisible();
    await expect(page.locator('label:text("Cantidad")')).toBeVisible();
  });
});
