import { test, expect } from './fixtures';

test.describe('Spaces', () => {
  test('should navigate to create space page', async ({ page }) => {
    await page.goto('/spaces/manage');

    await page.getByRole('link', { name: 'Crear espacio' }).click();
    
    await expect(page).toHaveURL(/\/spaces\/new$/);
    await expect(page.getByRole('heading', { name: 'Crear nuevo espacio' })).toBeVisible();
  });

  test('should show create space form', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/spaces/new');
    
    await expect(page.getByPlaceholder('ej: QA, DEV, PROYECTO-X')).toBeVisible();
    await expect(page.getByPlaceholder('Nombre del espacio')).toBeVisible();
    await expect(page.getByPlaceholder('Descripción opcional')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Crear espacio' })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
  });

  test('should navigate back from create space', async ({ page }) => {
    await page.goto('/spaces/manage');
    await page.getByRole('link', { name: 'Crear espacio' }).click();
    
    await page.getByRole('button', { name: 'Volver' }).click();
    
    await expect(page).toHaveURL(/\/spaces\/manage$/);
  });
});
