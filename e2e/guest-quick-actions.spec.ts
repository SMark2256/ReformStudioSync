import type { Page } from '@playwright/test';
import { expect, loginToReception, quickSearchRow, quickSearchRowAction, scanBarcode, test, toasts } from './fixtures';

const payment = 'Befizetés';
const deduct = 'Alkalom levonása';

function quickAction(page: Page, name: string) {
  return page.getByRole('group', { name: 'Gyorsműveletek' }).getByRole('button', { name, exact: true });
}

function guestResults(page: Page) {
  return page.getByRole('dialog').getByRole('group', { name: 'Vendég találatok' });
}

async function expectSelected(page: Page, barcode: string) {
  await expect(guestResults(page).getByRole('button', { pressed: true })).toContainText(`#${barcode}`);
}

test.describe('TICKET-71: a gyorsművelet mindig a kiválasztott vendéghez tartozik', () => {
  test.beforeEach(async ({ page }) => {
    await loginToReception(page);
  });

  for (const action of [payment, deduct]) {
    test(`${action} – üresen nyílik, és újranyitáskor ismét választani kell`, async ({ page }) => {
      const dialog = page.getByRole('dialog');
      const search = dialog.getByLabel('Vendég', { exact: true });
      const submit = dialog.getByRole('button', { name: action === payment ? 'Befizetés rögzítése' : /1 Alkalom/ });
      for (let attempt = 0; attempt < 2; attempt++) {
        await quickAction(page, action).click();
        await expect(search).toHaveValue('');
        await expect(guestResults(page).getByRole('button', { pressed: true })).toHaveCount(0);
        await expect(submit).toBeDisabled();
        await search.press('Enter');
        await expect(dialog).toBeVisible();
        await search.fill('Kovács');
        await search.press('Tab');
        await page.keyboard.press('Space');
        await expectSelected(page, '100001');
        await expect(submit).toBeEnabled();
        await page.keyboard.press('Escape');
        await expect(dialog).toBeHidden();
      }
    });
  }

  test('Beléptetés – azonosított vendég nélkül nem léptet be senkit, a kódmezőbe lép', async ({ page }) => {
    await quickAction(page, 'Beléptetés').click();
    await expect(page.getByLabel('Vonalkód vagy kártyaszám')).toBeFocused();
    await expect(toasts(page)).not.toContainText('Kovács Anna');

    await scanBarcode(page, '100001');
    await expect(toasts(page)).toContainText('Kovács Anna');
  });

  test('a részbefizetés csak a második vendég tagdíját csökkenti', async ({ page }) => {
    await quickAction(page, payment).click();
    const dialog = page.getByRole('dialog');
    const amount = dialog.getByLabel('Fizetett összeg (Ft)');
    await guestResults(page).getByRole('button', { name: /#100002/ }).click();
    await expect(amount).toHaveValue('22000');
    await dialog.getByRole('radio', { name: 'Bérlet' }).click();
    await dialog.getByLabel('Bérlet', { exact: true }).click();
    await page.getByRole('option', { name: /Kavitációs/ }).click();
    await dialog.getByLabel('Megjegyzés').fill('Péter bérlete');
    await dialog.getByLabel('Vendég', { exact: true }).fill('100003');
    await dialog.getByLabel('Vendég', { exact: true }).press('Enter');
    await expect(dialog).toBeVisible();
    await guestResults(page).getByRole('button', { name: /#100003/ }).click();
    await expectSelected(page, '100003');
    await expect(dialog.getByLabel('Megjegyzés')).toHaveValue('');
    await expect(amount).toHaveValue('10000');
    await dialog.getByRole('radio', { name: 'Bérlet' }).click();
    await expect(dialog.getByRole('combobox')).toHaveText('Válassz bérletet');
    await expect(dialog.getByRole('button', { name: 'Befizetés rögzítése' })).toBeDisabled();
    await dialog.getByRole('radio', { name: /Tagdíj/ }).click();
    await amount.fill('3000');
    await dialog.getByRole('button', { name: 'Befizetés rögzítése' }).click();
    await expect(toasts(page)).toContainText('Befizetés rögzítve: Szabó Eszter');

    await quickAction(page, payment).click();
    await guestResults(page).getByRole('button', { name: /#100002/ }).click();
    await expect(amount).toHaveValue('22000');
    await guestResults(page).getByRole('button', { name: /#100003/ }).click();
    await expect(amount).toHaveValue('7000');
  });

  test('vendégváltás után csak a második vendég bérletéről von le', async ({ page }) => {
    // Eszter lejárt tagdíját előbb rendezzük, hogy levonásra jogosult legyen.
    await quickAction(page, payment).click();
    const dialog = page.getByRole('dialog');
    await guestResults(page).getByRole('button', { name: /#100003/ }).click();
    await dialog.getByRole('button', { name: 'Befizetés rögzítése' }).click();
    await expect(toasts(page)).toContainText('Befizetés rögzítve: Szabó Eszter');
    await expect(quickSearchRow(page, '100003')).toContainText('Reformer Bérlet (2 alk.)');
    await quickAction(page, deduct).click();
    await guestResults(page).getByRole('button', { name: /#100001/ }).click();
    // Annának többféle bérlete van: a kezelést a recepciós választja ki (TICKET-78).
    await expect(dialog.getByText(/több kezelésre is van bérlete/)).toBeVisible();
    await dialog.getByRole('button', { name: /^Hypoxi/ }).click();
    await expect(dialog.getByRole('button', { name: /Jelenlegi egyenleg 7 \/ 10/, pressed: true })).toBeVisible();
    await guestResults(page).getByRole('button', { name: /#100003/ }).click();
    await expect(dialog.getByText('10 Alkalmas Hypoxi Bérlet')).toHaveCount(0);
    await dialog.getByRole('button', { name: /^Hypoxi/ }).click();
    await expect(dialog.getByText('A vendég érvényes bérlete nem erre a kezelésre szól.')).toBeVisible();
    await dialog.getByRole('button', { name: /^Reformer Pilates/ }).click();
    await expect(dialog.getByRole('button', { name: /Jelenlegi egyenleg 2 \/ 10/, pressed: true })).toBeVisible();
    await dialog.getByRole('button', { name: /1 Alkalom/ }).click();
    await expect(toasts(page)).toContainText('Rögzítve (Figyelem!): Szabó Eszter');
    await expect(quickSearchRow(page, '100003')).toContainText('Reformer Bérlet (1 alk.)');
    await expect(quickSearchRow(page, '100001')).toContainText('Hypoxi Bérlet (7 alk.)');
  });

  test('a beolvasott vendég, a találati sor és az adatlap saját előválasztást ad', async ({ page }) => {
    await scanBarcode(page, '100001');
    await expect(page.getByRole('heading', { name: 'Kovács Anna' })).toBeVisible();
    await scanBarcode(page, '100002');
    await expectSelected(page, '100002');
    await expect(page.getByRole('button', { name: /Kavitációs Bérlet/, pressed: true })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('heading', { name: 'Nagy Péter' })).toBeVisible();
    for (const action of [payment, deduct]) {
      await quickAction(page, action).click();
      await expectSelected(page, '100002');
      await guestResults(page).getByRole('button', { name: /#100001/ }).click();
      await page.keyboard.press('Escape');
      await quickAction(page, action).click();
      await expectSelected(page, '100002');
      await page.keyboard.press('Escape');
    }

    await quickSearchRowAction(page, '100003', 'Kezelés -1');
    await expectSelected(page, '100003');
    await page.keyboard.press('Escape');
    await quickSearchRowAction(page, '100003', 'Adatlap');
    await page.getByRole('radio', { name: /^Kezelések/ }).click();
    await page.getByRole('button', { name: deduct, exact: true }).click();
    await expectSelected(page, '100003');
    await page.keyboard.press('Escape');
    await page.getByRole('radio', { name: /^Befizetések/ }).click();
    await page.getByRole('button', { name: payment, exact: true }).click();
    await expectSelected(page, '100003');
    await expect(page.getByLabel('Fizetett összeg (Ft)')).toHaveValue('10000');
  });
});
