// npx playwright test  -> renderer tests in Chromium + an Electron start-up test.
const { defineConfig } = require('@playwright/test');

module.exports = defineConfig({
  testDir: 'e2e',
  timeout: 60000,
  workers: 1,
  retries: 1, // the settings-window test once grabbed the window while it was still loading (see replica/bugs.md)
  use: { baseURL: 'http://localhost:5179' },
  webServer: {
    command: 'python -m http.server 5179',
    url: 'http://localhost:5179/index.html',
    reuseExistingServer: true,
  },
});
