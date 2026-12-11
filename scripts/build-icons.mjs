// public/icon.svg から ホーム画面用の PNG を作る（Playwright の WebKit で 撮る）。
//   npm run build:icons
import { readFileSync, mkdirSync } from 'node:fs'
import { webkit } from '@playwright/test'

const svg = readFileSync('public/icon.svg', 'utf8')
const src = `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`
const SKY = '#38bdf8'
const GROUND = '#0f766e'
const GROUND_Y = 420 / 512 // icon.svg の 地面の 高さ

const targets = [
  { file: 'apple-touch-icon.png', size: 180, scale: 1 },
  { file: 'icon-192.png', size: 192, scale: 1 },
  { file: 'icon-512.png', size: 512, scale: 1 },
  // maskable：まわりが 切りとられても いいように 中の 80% に 絵を置く
  { file: 'icon-maskable-512.png', size: 512, scale: 0.8 },
]

mkdirSync('public/icons', { recursive: true })
const browser = await webkit.launch()
for (const t of targets) {
  const page = await browser.newPage({ viewport: { width: t.size, height: t.size } })
  const inner = Math.round(t.size * t.scale)
  // 絵の外も 空と地面が つづくように 塗る
  const groundAt = Math.round((t.size - inner) / 2 + inner * GROUND_Y)
  const bg = `linear-gradient(${SKY} 0 ${groundAt}px, ${GROUND} ${groundAt}px)`
  await page.setContent(
    `<html><body style="margin:0;width:${t.size}px;height:${t.size}px;background:${bg};display:flex;align-items:center;justify-content:center">` +
      `<img src="${src}" width="${inner}" height="${inner}"></body></html>`,
  )
  await page.locator('img').evaluate((img) => img.decode())
  await page.screenshot({ path: `public/icons/${t.file}` })
  await page.close()
  console.log(`public/icons/${t.file}`)
}
await browser.close()
