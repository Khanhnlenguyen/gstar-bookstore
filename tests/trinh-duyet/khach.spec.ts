import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

/** Mỗi trang mở ra đều được theo dõi, có lỗi JavaScript nào thì ca kiểm thử hỏng ngay */
let errors: string[] = [];
test.beforeEach(({ page }) => {
  errors = [];
  page.on('pageerror', error => errors.push(`${page.url()}: ${error.message}`));
});
test.afterEach(() => expect(errors).toEqual([]));

const cartCount = (page: Page, n: number) => expect(page.locator('#nut-gio')).toHaveAttribute('aria-label', `Giỏ hàng, ${n} cuốn`);

test('tìm sách không dấu rồi mở bằng bàn phím', async ({ page }) => {
  await page.goto('/');
  await page.locator('input[name=q]').first().fill('tren doi');
  await expect(page.locator('#goi-y li a').first()).toBeVisible();
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/\/sach\/tren-doi/);
});

test('khách vãng lai mua sách và người lạ không xem được đơn', async ({ page, browser }) => {
  await page.goto('/sach/one-piece-tap-32');
  await page.getByRole('button', { name: 'Tăng số lượng' }).click();
  await page.locator('main').getByRole('button', { name: 'Thêm vào giỏ' }).first().click();
  await cartCount(page, 2);
  await page.goto('/thanh-toan');
  await page.locator('[name=receiver]').fill('Trần Thị Ánh');
  await page.locator('[name=phone]').fill('0912345678');
  await page.locator('[name=email]').fill('anh@example.com');
  await page.locator('[name=street]').fill('12 Nguyễn Văn Bảo');
  await page.locator('[name=province]').selectOption('TP. Hồ Chí Minh');
  await page.locator('[name=ward-tim]').click();
  await expect(page.locator('[role=listbox]:not([hidden]) [role=option]').first()).toBeVisible();
  await page.locator('[name=ward-tim]').fill('hanh thong');
  await page.keyboard.press('Enter');
  await page.getByRole('button', { name: 'Đặt hàng' }).click();
  await expect(page).toHaveURL(/\/don-hang\/GS/);
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Cảm ơn');
  const code = await page.getByTestId('ma-don').innerText();
  const stranger = await browser.newPage();
  expect((await stranger.goto(`/don-hang/${code}`))?.status()).toBe(404);
  await stranger.close();
});

test('đăng ký tài khoản, khách không vào được trang quản trị', async ({ page }) => {
  await page.goto('/dang-ky');
  const form = page.locator('main form');
  await form.locator('[name=name]').fill('Bạn đọc thử');
  await form.locator('[name=email]').fill('doc-thu@example.com');
  await form.locator('[name=password]').fill('matkhau123');
  await form.locator('[name=confirm]').fill('matkhau123');
  await form.locator('button[type=submit]').click();
  await expect(page).toHaveURL(/\/tai-khoan/);
  expect((await page.goto('/admin'))?.status()).toBe(404);
  await page.goto('/tai-khoan/ke-sach');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
});

test('rút một cuốn khỏi tường sách rồi cho vào giỏ', async ({ page }) => {
  await page.goto('/tuong-sach');
  await expect(page.locator('[data-spine]')).toHaveCount(40);
  const spine = page.locator('[data-spine]').nth(2);
  await spine.click();
  await expect(spine).toHaveAttribute('aria-expanded', 'true');
  await page.locator('[aria-live=polite] button', { hasText: /Thêm vào giỏ|Đặt trước/ }).click();
  await cartCount(page, 1);
});

test('đoán sách không để lộ đáp án', async ({ page }) => {
  await page.goto('/doan-sach');
  expect((await page.content()).replaceAll('\\', '')).toContain('"answer":null');
  const picture = await page.request.get('/api/doan-sach');
  expect(picture.headers()['content-type']).toBe('image/png');
  expect(picture.headers()['cache-control']).toContain('no-store');
  await page.locator('#doan').fill('khongcosachnay');
  await page.getByRole('button', { name: 'Đoán', exact: true }).click();
  await expect(page.locator('#doan-loi')).toContainText('Không có cuốn nào khớp');
});

test('tác vụ hằng ngày không chạy liên tục khi chưa có khóa', async ({ request }) => {
  expect((await request.get('/api/cron')).status()).toBe(200);
  expect((await request.get('/api/cron')).status()).toBe(429);
});

test('bảng lệnh Ctrl K đi tới trang cần mở', async ({ page }) => {
  await page.goto('/', { waitUntil: 'networkidle' });
  await page.keyboard.press('Control+k');
  await expect(page.locator('#lenh')).toBeVisible();
  await page.keyboard.type('tuong sach');
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/\/tuong-sach$/);
});

for (const path of ['/', '/sach', '/sach/khong-gia-dinh', '/gio-hang', '/tuong-sach', '/doan-sach', '/combo', '/khuyen-mai', '/dang-nhap', '/ngoai-tuyen']) {
  test(`trang ${path} dễ tiếp cận và vừa màn hình điện thoại`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(path, { waitUntil: 'networkidle' });
    const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
    expect(violations.map(v => `${v.id}: ${v.nodes[0]?.target}`)).toEqual([]);
    for (const width of [320, 390, 768]) {
      await page.setViewportSize({ width, height: 800 });
      await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    }
  });
}
