import { test, expect } from './fixtures';

test.describe('Certifications', () => {
  test('should navigate to certifications list', async ({ page }) => {
    await page.goto('/dashboard');

    await page.getByRole('button', { name: 'Cambiar sitios o aplicaciones' }).click();
    await page.getByRole('button', { name: /Certificaciones GTI/ }).click();
    
    await expect(page).toHaveURL(/\/certifications$/);
    await expect(page.getByRole('heading', { name: 'Certificaciones QA' })).toBeVisible();
  });

  test('should show certifications page', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/certifications');
    
    await expect(page.getByRole('heading', { name: 'Certificaciones QA' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Nueva certificación' })).toBeVisible();
    await expect(page.getByPlaceholder('Buscar por nombre o código...')).toBeVisible();
    await expect(page.getByRole('combobox')).toHaveValue('');
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
  });

  test('should navigate to create certification', async ({ page }) => {
    await page.goto('/certifications');
    
    await page.getByRole('button', { name: 'Nueva certificación' }).click();
    
    await expect(page).toHaveURL(/\/certifications\/new$/);
    await expect(page.getByRole('heading', { name: 'Nueva Certificación' })).toBeVisible();
    await expect(page.getByPlaceholder('Ej: REQ-2024-001')).toBeVisible();
  });

  test('should show official formats page', async ({ page }) => {
    await page.goto('/formats');
    
    await expect(page).toHaveURL(/\/formats$/);
    await expect(page.getByRole('heading', { name: 'Formatos oficiales' })).toBeVisible();
    await expect(page.getByRole('button', { name: /FOR-1/ })).toBeVisible();
    await expect(page.getByRole('button', { name: /FOR-2/ })).toBeVisible();
  });
});
