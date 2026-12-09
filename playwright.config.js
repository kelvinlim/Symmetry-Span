const { defineConfig, devices } = require("@playwright/test");

module.exports = defineConfig({
  testDir: "test",
  testMatch: "**/*.spec.js",
  timeout: 180000,
  expect: { timeout: 20000 },
  fullyParallel: false,
  retries: 0,
  reporter: "list",
  use: {
    baseURL: "http://127.0.0.1:8765",
  },
  webServer: {
    command: "python3 -m http.server 8765 --bind 127.0.0.1",
    url: "http://127.0.0.1:8765/test/mock-qualtrics.html",
    reuseExistingServer: !process.env.CI,
    timeout: 20000,
  },
  projects: [
    {
      name: "iphone-webkit",
      use: { ...devices["iPhone 13"], browserName: "webkit" },
    },
    {
      name: "android-chromium",
      use: { ...devices["Pixel 5"], browserName: "chromium" },
    },
  ],
});
