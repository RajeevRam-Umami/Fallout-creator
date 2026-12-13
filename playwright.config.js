// Playwright config. Run: npm test
// Locally you can point at an installed Chrome with CHROME_PATH=/path/to/chrome npm test
const { defineConfig, devices } = require('@playwright/test');
const launchOptions = process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {};
module.exports = defineConfig({
  testDir: './tests',
  timeout: 45_000,
  fullyParallel: true,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : [['list'], ['html', { open: 'never' }]],
  use: { acceptDownloads: true, trace: 'retain-on-failure', launchOptions },
  projects: [
    { name: 'phone', use: { ...devices['Pixel 7'], browserName: 'chromium', launchOptions } },
    { name: 'desktop', use: { viewport: { width: 1280, height: 900 }, browserName: 'chromium', launchOptions }, testMatch: /smoke\.spec\.js/ },
  ],
});
