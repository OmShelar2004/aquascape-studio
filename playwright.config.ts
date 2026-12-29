import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: 'e2e',
  timeout: 90_000,
  fullyParallel: true,
  workers: 3,
  use: {
    baseURL: 'http://127.0.0.1:3111',
    channel: 'chrome',
    viewport: { width: 1440, height: 860 },
    // Software rendering, so the 3D view also works on machines without a graphics card.
    launchOptions: {
      args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
    },
  },
  webServer: {
    command: 'npm run start -- -p 3111',
    url: 'http://127.0.0.1:3111',
    reuseExistingServer: false,
  },
});
