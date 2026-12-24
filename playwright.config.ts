import os from 'node:os';
import path from 'node:path';
import { defineConfig, devices } from '@playwright/test';

const port = 3210;

/** Mở bản đã đóng gói trên Chrome và đi lại như một khách mua sách. Chạy `npm run build` trước. */
export default defineConfig({
  testDir: 'tests/trinh-duyet',
  outputDir: '.data/trinh-duyet',
  timeout: 60_000,
  expect: { timeout: 10_000 },
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['list'], ['github']] : 'list',
  use: { baseURL: `http://localhost:${port}`, locale: 'vi-VN', timezoneId: 'Asia/Ho_Chi_Minh', trace: 'retain-on-failure' },
  projects: [{ name: 'chrome', use: { ...devices['Desktop Chrome'], channel: 'chrome' } }],
  webServer: {
    command: `npx next start -p ${port}`,
    url: `http://localhost:${port}/sitemap.xml`,
    timeout: 120_000,
    // Cơ sở dữ liệu tạm, không đụng tới dữ liệu đang phát triển
    env: { DATABASE_URL: '', POSTGRES_URL: '', CRON_SECRET: '', PGLITE_DIR: path.join(os.tmpdir(), `gstar-${process.pid}`) },
  },
});
