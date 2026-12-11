import { defineConfig, devices } from '@playwright/test'

// 本番と同じ /manabi-train/ の下で build したものを Chromium で開き、
// Service Worker（オフライン起動）と manifest を確かめる。
// 先に `npx playwright install chromium` が要る。
export default defineConfig({
  testDir: 'e2e-pwa',
  webServer: {
    command: 'npx vite build --outDir dist-pwa && npx vite preview --outDir dist-pwa --port 5198 --strictPort --bypass-lock',
    env: { BASE_PATH: '/manabi-train/' },
    port: 5198,
    reuseExistingServer: false,
    timeout: 180_000,
  },
  use: { baseURL: 'http://localhost:5198' },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
})
