import { test, expect } from '@playwright/test';
test('administrator sets up a branch and warehouse using the live API', async ({
  page,
}) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toContainText(
    'Every bottle',
  );
  await page.getByRole('link', { name: 'Sign in', exact: true }).click();
  await expect(page).toHaveURL(/\/login$/);
  await expect(
    page.getByRole('heading', { name: 'Welcome back.' }),
  ).toBeVisible();
  await page.getByLabel('Work email').fill('admin@example.test');
  await page
    .getByLabel('Password', { exact: true })
    .fill('Browser-test-password-123!');
  await page.getByRole('button', { name: 'Sign in to workspace' }).click();
  await expect(page.getByRole('heading', { name: /^Welcome, / })).toBeVisible();
  await expect(page).toHaveURL(/\/dashboard$/);
  for (const width of [390, 1280]) {
    await page.setViewportSize({ width, height: 850 });
    await expect(
      page.getByRole('heading', { name: 'Stock alerts' }),
    ).toBeVisible();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(width);
  }
  await page.getByRole('button', { name: /Low stock/ }).click();
  await expect(page.getByLabel('Stock alerts')).toHaveValue('low');
  await page
    .getByRole('navigation')
    .getByRole('button', { name: 'Overview' })
    .click();
  await page.getByRole('button', { name: 'Products & stock' }).click();
  await page.getByRole('button', { name: 'Add record' }).click();
  await page.getByRole('dialog').getByLabel('Name').fill('Beverages');
  await page.getByRole('button', { name: 'Confirm' }).click();
  await expect(page.getByRole('cell', { name: 'beverages' })).toBeVisible();
  await page.getByRole('button', { name: 'Products', exact: true }).click();
  await page.getByRole('button', { name: 'Add record' }).click();
  await page
    .getByRole('dialog')
    .getByRole('combobox')
    .selectOption({ label: 'beverages' });
  await page.getByRole('dialog').getByLabel('Name').fill('Orange Spark');
  await page.getByRole('button', { name: 'Confirm' }).click();
  await expect(page.getByRole('cell', { name: 'Orange Spark' })).toBeVisible();
  await page
    .getByRole('navigation')
    .getByRole('button', { name: 'Overview' })
    .click();
  await page.getByRole('button', { name: 'Add a branch', exact: true }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Name', { exact: true }).fill('Lagos Test Branch');
  await dialog.getByLabel('Code').fill('LAGOS-TEST');
  await dialog
    .getByLabel('Address', { exact: true })
    .fill('24 Test Avenue, Lagos');
  await dialog
    .getByLabel('Operating hours')
    .fill('Monday to Saturday, 08:00–18:00');
  await dialog.getByRole('button', { name: 'Save branch' }).click();
  await expect(dialog).not.toBeVisible();
  await expect(
    page.getByRole('cell', { name: 'Lagos Test Branch' }),
  ).toBeVisible();
  await page
    .getByRole('navigation')
    .getByRole('button', { name: 'Warehouses' })
    .click();
  await page.getByRole('button', { name: 'Add warehouse' }).click();
  await dialog.getByLabel('Name', { exact: true }).fill('Main Test Warehouse');
  await dialog.getByLabel('Code').fill('MAIN');
  await dialog
    .getByLabel('Address', { exact: true })
    .fill('24 Test Avenue, Lagos');
  await dialog
    .getByRole('combobox', { name: 'Branch', exact: true })
    .selectOption({ label: 'Lagos Test Branch' });
  await dialog.getByRole('button', { name: 'Save warehouse' }).click();
  await expect(
    page.getByRole('cell', { name: 'Main Test Warehouse' }),
  ).toBeVisible();
  await page
    .getByRole('navigation')
    .getByRole('button', { name: 'Audit trail' })
    .click();
  await expect(
    page.getByRole('cell', { name: 'warehouse.created' }),
  ).toBeVisible();
  await page
    .getByRole('navigation')
    .getByRole('button', { name: 'Overview', exact: true })
    .click();
  await page.screenshot({
    path: 'test-results/management-desktop.png',
    fullPage: true,
  });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({
    path: 'test-results/management-mobile.png',
    fullPage: true,
  });
  await page.getByRole('button', { name: 'Toggle navigation' }).click();
  await page.getByRole('button', { name: 'Sign out', exact: true }).click();
  await expect(page).toHaveURL(/\/login$/);
  await page.goto('/dashboard');
  await expect(page).toHaveURL(/\/login$/);
  await expect(
    page.getByRole('heading', { name: 'Welcome back.' }),
  ).toBeVisible();
});
test('customer registration creates an account and supports logout', async ({
  page,
}) => {
  await page.goto('http://localhost:3101');
  await page
    .getByRole('button', { name: 'New to BevFlow? Create an account' })
    .click();
  await page.getByLabel('Full name').fill('Ada Customer');
  await page.getByLabel('Email address').fill('ada@example.test');
  await page
    .getByLabel('Password', { exact: true })
    .fill('Customer-test-password-123!');
  await page
    .getByRole('button', { name: 'Create account', exact: true })
    .click();
  await expect(
    page.getByRole('heading', { name: 'Hello, Ada.' }),
  ).toBeVisible();
  await page.screenshot({
    path: 'test-results/customer-account.png',
    fullPage: true,
  });
  await page.getByRole('button', { name: 'Sign out' }).click();
  await expect(
    page.getByRole('heading', { name: 'Join BevFlow.' }),
  ).toBeVisible();
});
