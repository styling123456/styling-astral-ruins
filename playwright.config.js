import { defineConfig } from '@playwright/test';
import { existsSync } from 'node:fs';
import { createServer } from 'node:net';
if (!process.env.ASTRAL_TEST_PORT) {
  const port = createServer();
  await new Promise((resolve) => port.listen(0, '127.0.0.1', resolve));
  process.env.ASTRAL_TEST_PORT = String(port.address().port);
  await new Promise((resolve) => port.close(resolve));
}
const baseURL = 'http://127.0.0.1:' + process.env.ASTRAL_TEST_PORT;
export default defineConfig({
  testDir: './tests/browser',
  workers: 1,
  timeout: 150000,
  expect: { timeout: 6500 },
  reporter: 'list',
  use: {
    baseURL,
    viewport: { width: 960, height: 600 },
    channel: existsSync('/Applications/Google Chrome.app') ? 'chrome' : undefined,
    launchOptions: { args: ['--enable-unsafe-swiftshader'] },
  },
  webServer: {
    command: 'npm run dev -- --port ' + process.env.ASTRAL_TEST_PORT + ' --strictPort',
    url: baseURL,
    reuseExistingServer: false,
  },
});
