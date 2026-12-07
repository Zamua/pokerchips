import { expect, test } from '@playwright/test';
import { openTable } from './helpers.js';

test('the client runs under its content security policy without a violation', async ({ page }) => {
  const violations: string[] = [];
  await page.exposeFunction('reportViolation', (v: string) => violations.push(v));
  await page.addInitScript(() =>
    document.addEventListener('securitypolicyviolation', (e) =>
      (window as unknown as { reportViolation(v: string): void }).reportViolation(`${e.violatedDirective} ${e.blockedURI}`),
    ),
  );
  const landing = await page.request.get('/');
  expect(landing.headers()['content-security-policy']).toContain("frame-ancestors 'none'");

  await openTable(page, 'Ana');
  await page.getByRole('button', { name: 'Bet', exact: true }).click();
  await page.getByRole('dialog', { name: 'Bet' }).getByRole('button', { name: 'All-in' }).click();
  await page.getByRole('button', { name: 'Close', exact: true }).click();
  await page.getByRole('button', { name: 'More' }).click();
  await page.getByRole('button', { name: /^Pots/ }).click();
  expect(violations).toEqual([]);
});
