import { expect, test } from '@playwright/test';

// Fixed 12:00 WIB (05:00 UTC) so store is always open during e2e runs
const OPEN_WIB_ISO = '2026-12-14T05:00:00Z';

test.describe('ordering flow — mobile (390px)', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test('select options, check delivery radius, validate, and build wa.me link', async ({
    page,
  }) => {
    await page.clock.install({ time: new Date(OPEN_WIB_ISO) });
    await page.addInitScript(() => {
      (window as unknown as { __openedUrls: string[] }).__openedUrls = [];
      window.open = (url?: string | URL) => {
        if (url) (window as unknown as { __openedUrls: string[] }).__openedUrls.push(String(url));
        return null;
      };
    });

    await page.goto('/menu');

    // Open Mie Ayam Bakso (base 17.000) -> opens mobile Drawer
    const baksoCard = page.locator('#mie-ayam-bakso');
    await baksoCard.getByRole('button', { name: 'Pilih & Tambah' }).click();

    await expect(page.getByRole('heading', { name: 'Mie Ayam Bakso' })).toBeVisible();
    await page.getByText('Jumbo', { exact: true }).click();
    await page.getByText('Pangsit Goreng', { exact: true }).click();
    await page.getByRole('textbox', { name: /Catatan/i }).fill('Kuah dipisah');
    await page.getByRole('button', { name: 'Tambah jumlah' }).click();

    // (17000 + 4000 + 3000) * 2 = 48000
    await page.getByRole('button', { name: /Tambah ke keranjang.*Rp 48\.000/ }).click();

    // Mobile sticky cart bar appears
    const mobileBar = page.locator('[data-mobile-cart-bar]');
    await expect(mobileBar).toBeVisible();
    await expect(mobileBar).toContainText('2 item');
    await expect(mobileBar).toContainText('Rp 48.000');

    // Open cart sheet
    await mobileBar.getByRole('button').click();
    await expect(page.getByRole('heading', { name: 'Keranjang Pesanan' })).toBeVisible();

    // Submit empty form -> focuses name input and keeps sheet open
    await page.getByRole('button', { name: 'Pesan lewat WhatsApp' }).click();
    await expect(page.locator('#checkout-name')).toBeFocused();
    await expect(page.getByText('Masukkan nama pemesan minimal 2 huruf.')).toBeVisible();

    // Fill delivery details + test out-of-radius first
    await page.locator('#checkout-name').fill('Budi Santoso');
    await page.locator('#checkout-wa').fill('081234567890');
    await page.locator('#checkout-address').fill('Jl. Mawar No. 12, Wonogiri');
    await page.locator('#checkout-maps').fill('-7.5600, 110.8200');
    await expect(page.getByText(/melebihi batas antar/i)).toBeVisible();

    // Enter within-radius coordinates -> 0-2 km tier = Rp 5.000
    await page.locator('#checkout-maps').fill('https://www.google.com/maps/@-7.8200,110.9255,17z');
    await expect(page.getByText(/Ongkir Rp 5\.000/)).toBeVisible();
    await expect(page.getByText('Rp 53.000')).toBeVisible();

    // Submit -> opens wa.me without clearing cart yet
    await page.getByRole('button', { name: 'Pesan lewat WhatsApp' }).click();
    const openedUrls = await page.evaluate(
      () => (window as unknown as { __openedUrls: string[] }).__openedUrls,
    );
    expect(openedUrls).toHaveLength(1);
    expect(openedUrls[0]).toMatch(/^https:\/\/wa\.me\/6281234567890\?text=/);
    const decoded = decodeURIComponent(openedUrls[0].split('?text=')[1]);
    expect(decoded).toContain('MAW-');
    expect(decoded).toContain('Mie Ayam Bakso');
    expect(decoded).toContain('Jumbo');
    expect(decoded).toContain('Pangsit Goreng');
    expect(decoded).toContain('Kuah dipisah');
    expect(decoded).toContain('Rp 48.000');
    expect(decoded).toContain('Rp 5.000');
    expect(decoded).toContain('Rp 53.000');

    // Cart still preserved until explicit confirmation
    await expect(page.locator('[data-cart-line]')).toHaveCount(1);
    await page.getByRole('button', { name: 'Ya, kosongkan keranjang' }).click();
    await expect(page.locator('[data-cart-count-badge]').first()).toHaveText('0');
  });
});

test.describe('ordering flow — desktop (1440px)', () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test('same item with different options stays separate & dine-in checkout works', async ({
    page,
  }) => {
    await page.clock.install({ time: new Date(OPEN_WIB_ISO) });
    await page.goto('/');

    // Add Mie Ayam Original (Biasa) from home featured section -> Dialog
    const oriCard = page.locator('#mie-ayam-original');
    await oriCard.getByRole('button', { name: 'Pilih & Tambah' }).click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await page.getByRole('button', { name: /Tambah ke keranjang/ }).click();

    // Add Mie Ayam Original (Jumbo) -> separate cart line
    await oriCard.getByRole('button', { name: 'Pilih & Tambah' }).click();
    await page.getByText('Jumbo', { exact: true }).click();
    await page.getByRole('button', { name: /Tambah ke keranjang/ }).click();

    await expect(page.locator('[data-cart-count-badge]').first()).toHaveText('2');

    // Open cart via header button -> right Sheet
    await page.locator('[data-open-cart]').click();
    await expect(page.locator('[data-cart-line]')).toHaveCount(2);

    // Switch to Makan di Tempat (COD should disappear)
    await page.getByRole('tab', { name: 'Makan di Tempat' }).click();
    await expect(page.getByText('Bayar di Tempat (COD)')).toHaveCount(0);

    await page.locator('#checkout-name').fill('Sari');
    await page.locator('#checkout-table').fill('07');

    // No horizontal overflow with sheet open
    const metrics = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
    }));
    expect(metrics.scrollWidth).toBeLessThanOrEqual(metrics.clientWidth);
  });

  test('flags missing or unavailable cart lines loaded from localStorage', async ({ page }) => {
    await page.clock.install({ time: new Date(OPEN_WIB_ISO) });
    await page.addInitScript(() => {
      window.localStorage.setItem(
        'maw_cart_v1',
        JSON.stringify([
          {
            key: 'menu-lama::',
            itemId: 'menu-lama',
            optionIds: [],
            quantity: 1,
            note: '',
          },
        ]),
      );
    });

    await page.goto('/menu');
    await page.locator('[data-open-cart]').click();

    await expect(page.getByText('Menu tidak tersedia')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Pesan lewat WhatsApp' })).toBeDisabled();

    await page.getByRole('button', { name: /Hapus menu-lama/ }).click();
    await expect(page.getByText('Keranjang masih kosong')).toBeVisible();
  });
});
