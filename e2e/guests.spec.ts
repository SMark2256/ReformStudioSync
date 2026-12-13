import type { Page } from '@playwright/test';
import { expect, loginToReception, quickSearchRow, scanBarcode, test, toasts } from './fixtures';

const NEW_GUEST = { lastName: 'Teszt', firstName: 'Elek', barcode: '200001' };
const NEW_GUEST_NAME = `${NEW_GUEST.lastName} ${NEW_GUEST.firstName}`;

/** Az „Új vendég felvétele” űrlap kitöltése és mentése (a recepción és a /demo oldalon azonos). */
async function createGuest(page: Page) {
  await expect(page.getByRole('heading', { name: 'Új vendég felvétele' })).toBeVisible();
  await page.getByPlaceholder('Pl. Kovács').fill(NEW_GUEST.lastName);
  await page.getByPlaceholder('Pl. Anna').fill(NEW_GUEST.firstName);
  await page.getByPlaceholder('Üresen hagyva automatikus').fill(NEW_GUEST.barcode);
  await page.getByRole('button', { name: 'Vendég létrehozása' }).click();
  await expect(page.getByRole('heading', { name: 'Új vendég felvétele' })).toBeHidden();
}

/** A /demo szimulátor panelje („1. Köredzés … Szimulátor”). */
function demoSimulator(page: Page) {
  return page
    .locator('div')
    .filter({ has: page.getByRole('heading', { name: /Kezelés Levonás \(2\.4\) Szimulátor/ }) })
    .filter({ has: page.getByRole('button', { name: /#100001/ }) })
    .last();
}

/** A szimulátor „Bármely vendég beolvasása” választója. */
function simulatorGuestSelect(page: Page) {
  return demoSimulator(page).getByRole('combobox', { name: 'Bármely vendég beolvasása (köredzés)' });
}

test.describe('Új vendég felvétele', () => {
  test('a recepción felvett vendég azonnal megjelenik és beolvasható', async ({ page }) => {
    await loginToReception(page);
    await page.getByRole('button', { name: 'Új vendég', exact: true }).click();
    await createGuest(page);

    const row = quickSearchRow(page, NEW_GUEST.barcode);
    await expect(row.getByRole('button', { name: NEW_GUEST_NAME, exact: true })).toBeVisible();
    await expect(row).toContainText('Nincs aktív bérlet');

    // Bérlet nélkül a beolvasás azonosít, de nem léptet be.
    await scanBarcode(page, NEW_GUEST.barcode);
    await expect(toasts(page)).toContainText(`Belépés elutasítva: ${NEW_GUEST_NAME}`);
    await expect(page.getByRole('heading', { name: NEW_GUEST_NAME, level: 3 })).toBeVisible();
  });

  test('a /demo oldalon felvett vendég megjelenik a vendéglistában', async ({ page }) => {
    await page.goto('/demo');
    await page.getByRole('button', { name: /Új Tesztvendég/ }).click();
    await createGuest(page);
    await expect(page.getByRole('button', { name: NEW_GUEST_NAME, exact: true })).toBeVisible();
  });
});

test.describe('Regresszió: TICKET-3', () => {
  test(
    'TICKET-3: új vendég felvétele után azonnal kiválasztható a beléptető szimulátorban',
    async ({ page }) => {
      await page.goto('/demo');
      await page.getByRole('button', { name: /Új Tesztvendég/ }).click();
      await createGuest(page);

      // A /demo oldalon felvett vendég rögtön ki van választva, és beolvasható.
      await expect(simulatorGuestSelect(page)).toHaveText(`${NEW_GUEST_NAME} (#${NEW_GUEST.barcode})`);
      await expect(demoSimulator(page).getByRole('button', { name: 'Beolvasás', exact: true })).toBeEnabled();
    },
  );

  test(
    'TICKET-3: más fülön (recepción) felvett vendég újratöltés nélkül megjelenik a /demo oldalon',
    async ({ page, context }) => {
      await page.goto('/demo');
      await expect(page.getByRole('button', { name: 'Kovács Anna', exact: true })).toBeVisible();

      const reception = await context.newPage();
      await loginToReception(reception);
      await reception.getByRole('button', { name: 'Új vendég', exact: true }).click();
      await createGuest(reception);

      await page.bringToFront();
      await expect(page.getByRole('button', { name: NEW_GUEST_NAME, exact: true })).toBeVisible();

      // A szimulátor választójában is ott van, és kiválasztható (a zárt választó az opciókat nem rendereli).
      await simulatorGuestSelect(page).click();
      await page.getByRole('option', { name: `${NEW_GUEST_NAME} (#${NEW_GUEST.barcode})` }).click();
      await expect(simulatorGuestSelect(page)).toHaveText(`${NEW_GUEST_NAME} (#${NEW_GUEST.barcode})`);
    },
  );
});
