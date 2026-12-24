import AxeBuilder from '@axe-core/playwright';
import { expect, type Page } from '@playwright/test';

import { resetRateLimits, signInAsDemo, test } from './helpers';

async function confirmIdentity(page: Page) {
    const identity = page.getByRole('dialog', { name: 'Confirm your identity' });
    await identity.getByLabel('Current password').fill('password');
    await identity.getByRole('button', { name: 'Confirm', exact: true }).click();
}

const confirmInDialog = (page: Page, name: string) => page.getByRole('dialog').getByRole('button', { name, exact: true }).click();

test('create and revoke an API token', async ({ page }) => {
    await signInAsDemo(page, 'User');
    await page.goto('/developer/tokens');
    await page.getByLabel('Name', { exact: true }).fill('Deploy script');
    await page.getByRole('button', { name: 'Create token' }).click();
    await confirmIdentity(page);
    await expect(page.getByText('Your new access token')).toBeVisible();

    await page.getByRole('button', { name: 'Revoke Deploy script' }).click();
    await confirmInDialog(page, 'Revoke token');
    await expect(page.getByText('No API tokens yet.')).toBeVisible();
});

test('add, pause and delete a webhook endpoint', async ({ page }) => {
    await signInAsDemo(page, 'User');
    await page.goto('/developer/webhooks');
    // An IP address, so that the server's safety check needs no DNS lookup.
    await page.getByLabel('URL').fill('https://1.1.1.1/webhooks');
    await page.getByRole('button', { name: 'Create endpoint' }).click();
    await confirmIdentity(page);
    await expect(page.getByText('Your signing secret')).toBeVisible();

    await page.getByRole('button', { name: 'Pause' }).click();
    await expect(page.getByRole('button', { name: 'Resume' })).toBeVisible();
    await page.getByRole('button', { name: 'Deliveries' }).click();
    await expect(page.getByText(/No deliveries/)).toBeVisible();

    await page.getByRole('button', { name: 'Delete' }).click();
    await confirmInDialog(page, 'Delete endpoint');
    await expect(page.getByText('No webhook endpoints yet.')).toBeVisible();
});

async function expectAccessible(page: Page, paths: string[]) {
    for (const colorScheme of ['light', 'dark'] as const) {
        resetRateLimits();
        await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' });
        for (const path of paths) {
            await page.goto(path);
            await expect(page.getByRole('heading').first()).toBeVisible();
            await expect(page.getByRole('status', { name: 'Loading' })).toHaveCount(0);
            const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
            const found = violations.flatMap(({ id, nodes }) => nodes.map((node) => `${id}: ${node.target.join(' ')}`));
            expect.soft(found, `${path} (${colorScheme})`).toEqual([]);
        }
    }
}

test('public pages have no detectable accessibility problems, in light and dark', async ({ page }) => {
    await expectAccessible(page, ['/', '/login', '/register', '/forgot-password', '/login/otp', '/faq']);
});

test('workspace pages have no detectable accessibility problems, in light and dark', async ({ page }) => {
    await signInAsDemo(page, 'User');
    await expectAccessible(page, ['/dashboard', '/passes', '/security/account', '/security/mfa', '/account/profile']);
});
