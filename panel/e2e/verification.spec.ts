import { randomBytes, randomUUID } from 'node:crypto';
import { expect, test, type Page } from '@playwright/test';
import { createFixtures } from './fixtures.ts';

const PASSWORD = randomBytes(16).toString('hex');

let pdfs: Awaited<ReturnType<typeof createFixtures>>;

test.beforeAll(async () => {
  pdfs = await createFixtures();
});

async function register(page: Page): Promise<string> {
  const email = `e2e.${randomUUID()}@example.com`;
  await page.goto('/');
  await page.getByRole('button', { name: 'Hesabın yok mu? Kayıt ol' }).click();
  await page.getByLabel('E-posta').fill(email);
  await page.getByLabel('Parola').fill(PASSWORD);
  await page.getByRole('button', { name: 'Kayıt ol', exact: true }).click();
  await expect(page.getByText(email)).toBeVisible();
  return email;
}

async function upload(page: Page, name: string, buffer: Buffer): Promise<void> {
  await page.getByLabel('PDF dosyası').setInputFiles({ name, mimeType: 'application/pdf', buffer });
  await page.getByRole('button', { name: 'PDF yükle' }).click();
}

function row(page: Page, name: string) {
  return page.getByRole('row').filter({ has: page.getByRole('link', { name, exact: true }) });
}

test('shows a valid signature for a signed PDF and signs out', async ({ page }) => {
  await register(page);
  await upload(page, 'signed.pdf', pdfs.signed);
  await expect(row(page, 'signed.pdf')).toContainText('İncelendi');
  await page.getByRole('link', { name: 'signed.pdf' }).click();
  await expect(page.getByText('İmza geçerli')).toBeVisible();
  await expect(page.getByRole('cell', { name: 'Geçti', exact: true })).toHaveCount(5);

  await page.getByRole('button', { name: 'Çıkış yap' }).click();
  await expect(page.getByRole('button', { name: 'Giriş yap' })).toBeVisible();
  await expect(page.getByText('signed.pdf')).toHaveCount(0);
});

test('tells a changed PDF and an unsigned PDF apart', async ({ page }) => {
  await register(page);
  await upload(page, 'tampered.pdf', pdfs.tampered);
  await expect(row(page, 'tampered.pdf')).toContainText('İncelendi');
  await upload(page, 'unsigned.pdf', pdfs.unsigned);
  await expect(row(page, 'unsigned.pdf')).toContainText('İncelenemedi');
  await page.getByRole('link', { name: 'tampered.pdf' }).click();
  await expect(page.getByText('İmza geçersiz')).toBeVisible();
});

test('does not show a record to another user who has its address', async ({ browser }) => {
  const owner = await (await browser.newContext()).newPage();
  await register(owner);
  await upload(owner, 'private.pdf', pdfs.signed);
  await owner.getByRole('link', { name: 'private.pdf' }).click();
  await expect(owner.getByText('İmza geçerli')).toBeVisible();
  const address = new URL(owner.url()).pathname;

  const other = await (await browser.newContext()).newPage();
  const email = `e2e.${randomUUID()}@example.com`;
  await other.goto(address);
  await other.getByRole('button', { name: 'Hesabın yok mu? Kayıt ol' }).click();
  await other.getByLabel('E-posta').fill(email);
  await other.getByLabel('Parola').fill(PASSWORD);
  const answer = other.waitForResponse((response) =>
    response.url().includes(address.replace('/records/', '/verifications/')),
  );
  await other.getByRole('button', { name: 'Kayıt ol', exact: true }).click();
  expect((await answer).status()).toBe(404);
  await expect(other.getByRole('alert')).toBeVisible();
  await expect(other.getByText('private.pdf')).toHaveCount(0);
});
