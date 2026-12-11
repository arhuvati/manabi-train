import { defineConfig, devices } from '@playwright/test'

export default defineConfig({
  testDir: 'e2e',
  webServer: {
    // 目視確認用の開発サーバー（5173）と同時に動かせるよう、Vite のロックを回避する
    command: 'npm run dev -- --port 5199 --strictPort --bypass-lock',
    port: 5199,
    reuseExistingServer: true,
  },
  use: { baseURL: 'http://localhost:5199' },
  projects: [{ name: 'ipad', use: { ...devices['iPad (gen 7) landscape'] } }],
})
