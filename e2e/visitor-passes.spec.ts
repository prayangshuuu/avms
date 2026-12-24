import { expect } from '@playwright/test';
import { expectNoSidewaysScroll, signInAsDemo, test } from './helpers';

test('resident creates visitor pass, guest views public pass, and admin checks in and out at gate', async ({ page, browser }) => {
    await signInAsDemo(page, 'User');
    await page.goto('/passes');

    await page.getByLabel('Visitor Name').fill('Taylor Brooks');
    await page.getByLabel('Unit / Apartment').fill('B-1204');
    await page.getByRole('button', { name: 'Generate Visitor Pass' }).click();

    await expect(page.getByText('Taylor Brooks').first()).toBeVisible();
    const passRow = page.locator('div', { hasText: 'Taylor Brooks' }).filter({ hasText: 'B-1204' }).first();
    const codeText = (await passRow.locator('.font-mono').first().textContent())?.trim() ?? '';
    expect(codeText).toMatch(/^AVM-[A-Z0-9]{6}$/);

    const openPassHref = await passRow.getByRole('link', { name: 'Open Pass' }).getAttribute('href');
    expect(openPassHref).toBeTruthy();

    // Open public pass in a fresh context (unauthenticated) on a phone-sized viewport
    const guestContext = await browser.newContext({ viewport: { width: 375, height: 812 } });
    const guestPage = await guestContext.newPage();
    await guestPage.goto(openPassHref!);
    await expect(guestPage.getByRole('heading', { name: 'Taylor Brooks' })).toBeVisible();
    await expect(guestPage.getByText(codeText)).toBeVisible();
    await expect(guestPage.getByRole('img', { name: `Visitor pass QR code for ${codeText}` })).toBeVisible();
    await expectNoSidewaysScroll(guestPage);
    await guestContext.close();

    // Sign in as Admin in a fresh context and verify + check in + check out at /gate
    const adminContext = await browser.newContext();
    const adminPage = await adminContext.newPage();
    await signInAsDemo(adminPage, 'Admin');
    await adminPage.goto('/gate');

    await adminPage.getByLabel('Entry code').fill(codeText);
    await adminPage.getByRole('button', { name: 'Verify Code' }).click();

    await expect(adminPage.getByText('Taylor Brooks').first()).toBeVisible();
    await adminPage.getByRole('button', { name: 'Check In' }).first().click();
    await expect(adminPage.getByText('Checked In').first()).toBeVisible();

    await adminPage.getByRole('button', { name: 'Check Out' }).first().click();
    await expect(adminPage.getByText('Checked Out').first()).toBeVisible();
    await adminContext.close();
});
