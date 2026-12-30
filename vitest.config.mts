import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  // Some tests read every model in the library, which takes seconds on a busy machine.
  test: { include: ['src/**/*.test.ts'], testTimeout: 20_000 },
});
