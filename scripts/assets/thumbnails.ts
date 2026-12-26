import { mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';
import { chromium } from '@playwright/test';
import sharp from 'sharp';
import { createServer } from 'vite';
import type { AssetDefinition } from '../../src/assets/catalogue.ts';

/** Photographs each GLB in Chrome, so the library shows exactly what will be placed. */
export async function renderThumbnails(root: string, assets: AssetDefinition[]) {
  const server = await createServer({
    root,
    configFile: false,
    logLevel: 'error',
    css: { postcss: { plugins: [] } },
    server: { host: '127.0.0.1', port: 5199 },
    optimizeDeps: { entries: ['scripts/assets/studio.html'] },
  });
  await server.listen();
  const browser = await chromium.launch({
    channel: 'chrome',
    args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  });
  try {
    const page = await browser.newPage();
    page.on('pageerror', (error) => console.error(error));
    await page.goto(`${server.resolvedUrls!.local[0]}scripts/assets/studio.html`);
    await page.waitForFunction(() => 'photograph' in window);
    const folder = resolve(root, 'public/assets/thumbnails');
    await mkdir(folder, { recursive: true });
    for (const asset of assets) {
      const data = await page.evaluate(
        (path) =>
          (window as unknown as { photograph: (p: string) => Promise<string> }).photograph(path),
        asset.modelPath,
      );
      await sharp(Buffer.from(data.split(',')[1], 'base64'))
        .resize(256, 256)
        .webp({ quality: 84 })
        .toFile(resolve(folder, `${asset.id}.webp`));
    }
  } finally {
    await browser.close();
    await server.close();
  }
}
