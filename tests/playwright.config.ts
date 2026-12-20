import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { defineConfig } from '@playwright/test';

// Playwright no lee el .env del worktree por su cuenta. Las variables ya exportadas mandan sobre las del fichero.
const env = join(import.meta.dirname, '..', '.env');
if (existsSync(env)) process.loadEnvFile(env);

export default defineConfig({
  // El frontend también para la API, que va por su proxy. Con localhost: ng serve no escucha en 127.0.0.1.
  use: { baseURL: `http://localhost:${process.env.FRONTEND_PORT || 4200}` },
  projects: [
    { name: 'api', testDir: 'api' },
    { name: 'e2e', testDir: 'e2e', use: { browserName: 'chromium' } },
  ],
});
