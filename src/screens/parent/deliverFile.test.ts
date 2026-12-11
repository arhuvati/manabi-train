import { expect, test } from 'vitest'
import { deliverFile } from './deliverFile'

const file = new File(['{}'], 'b.json', { type: 'application/json' })

function setup(shareResult: () => Promise<void>, canShare = true) {
  const downloaded: string[] = []
  const nav = { canShare: () => canShare, share: shareResult }
  return { downloaded, run: () => deliverFile(file, nav, (f) => downloaded.push(f.name)) }
}

test('deliverFile は 共有できれば 共有する', async () => {
  const s = setup(() => Promise.resolve())
  expect(await s.run()).toBe('shared')
  expect(s.downloaded).toEqual([])
})

test('deliverFile は 共有を やめたら 何もしない', async () => {
  const s = setup(() => Promise.reject(new DOMException('x', 'AbortError')))
  expect(await s.run()).toBe('cancelled')
  expect(s.downloaded).toEqual([])
})

test('deliverFile は 共有が 失敗したら ダウンロードに 切りかえる', async () => {
  const s = setup(() => Promise.reject(new DOMException('x', 'NotAllowedError')))
  expect(await s.run()).toBe('downloaded')
  expect(s.downloaded).toEqual(['b.json'])
})

test('deliverFile は 共有できない 端末なら ダウンロード', async () => {
  const s = setup(() => Promise.resolve(), false)
  expect(await s.run()).toBe('downloaded')
  expect(s.downloaded).toEqual(['b.json'])
})
