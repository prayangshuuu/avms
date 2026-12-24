import { expect } from '@playwright/test';

import { configure, dialog, signInAsDemo, test } from './helpers';

test('publish an FAQ entry', async ({ page }) => {
    await signInAsDemo(page, 'Admin');

    await page.goto('/admin/faq-categories');
    await page.getByRole('button', { name: 'New category' }).click();
    await dialog(page).getByLabel('Name').fill('Building');
    await dialog(page).getByRole('switch', { name: 'Published' }).click();
    await dialog(page).getByRole('button', { name: 'Create', exact: true }).click();
    await expect(page.getByRole('cell', { name: 'Building' })).toBeVisible();

    await page.goto('/admin/faq');
    await page.getByRole('button', { name: 'New question' }).click();
    await dialog(page).getByLabel('Category').selectOption('Building');
    await dialog(page).getByLabel('Question').fill('How do guests enter?');
    await dialog(page).locator('.CodeMirror').click();
    await page.keyboard.type('Show the entry code at the gate.');
    await dialog(page).getByRole('switch', { name: 'Published' }).click();
    await dialog(page).getByRole('button', { name: 'Create', exact: true }).click();
    await expect(page.getByRole('cell', { name: 'How do guests enter?' })).toBeVisible();

    await page.goto('/faq');
    await page.getByRole('button', { name: 'How do guests enter?' }).click();
    await expect(page.getByText('Show the entry code at the gate.')).toBeVisible();
});

test('sensitive changes: publish terms, then close and reopen the app', async ({ page, browser }) => {
    const visitor = await (await browser.newContext()).newPage();
    await signInAsDemo(page, 'Admin');

    await page.goto('/admin/legal');
    await page.getByRole('button', { name: 'New document' }).click();
    await dialog(page).getByLabel('Title').fill('Terms');
    await dialog(page).getByRole('switch', { name: 'Users must accept it' }).click();
    await dialog(page).getByRole('button', { name: 'Submit' }).click();
    await page.getByRole('button', { name: 'New draft' }).click();
    await dialog(page).locator('.CodeMirror').click();
    await page.keyboard.type('Be kind.');
    await dialog(page).getByRole('button', { name: 'Save draft' }).click();
    await page.getByRole('button', { name: 'Publish' }).click();
    await dialog(page).getByLabel('Reason').fill('First version');
    await dialog(page).getByRole('button', { name: 'Confirm' }).click();
    await expect(page.getByRole('button', { name: 'Publish' })).toHaveCount(0);
    await visitor.goto('/legal/terms');
    await expect(visitor.getByText('Be kind.')).toBeVisible();

    const maintenance = async (reason: string) => {
        await configure(page, 'Maintenance mode');
        await dialog(page).getByRole('switch', { name: 'Switched on' }).click();
        await dialog(page).getByLabel('Reason').fill(reason);
        await dialog(page).getByRole('button', { name: 'Save' }).click();
        await expect(page.getByText('Done')).toBeVisible();
    };
    await maintenance('Upgrade');
    expect((await visitor.goto('/faq'))?.status()).toBe(503);
    await maintenance('Finished');
    expect((await visitor.goto('/faq'))?.status()).toBe(200);
});
