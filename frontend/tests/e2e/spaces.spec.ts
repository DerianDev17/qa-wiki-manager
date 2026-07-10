import { test, expect } from '@playwright/test';

test.describe('Spaces', () => {
  test('should navigate to create space page', async ({ page }) => {
    await page.goto('/');
    
    await page.locator('text=Crear primer espacio').click();
    
    await expect(page.locator('text=Crear nuevo espacio')).toBeVisible();
  });

  test('should show create space form', async ({ page }) => {
    await page.goto('/spaces/new');
    
    await expect(page.locator('label:text("Clave del espacio")')).toBeVisible();
    await expect(page.locator('label:text("Nombre")')).toBeVisible();
    await expect(page.locator('label:text("Descripción")')).toBeVisible();
    await expect(page.locator('button:text("Crear espacio")')).toBeVisible();
  });

  test('should navigate back from create space', async ({ page }) => {
    await page.goto('/spaces/new');
    
    await page.locator('text=Volver').click();
    
    await expect(page).toHaveURL('/');
  });
});
