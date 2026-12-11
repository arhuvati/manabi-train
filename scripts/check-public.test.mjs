import { execFileSync } from 'node:child_process'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { badAuthors, findLeaks, scanHistory } from './check-public.mjs'

describe('findLeaks', () => {
  it('findLeaks は 語のある行を 返す', () => {
    expect(findLeaks([{ path: 'a.md', text: 'x\nひみつの語\n' }], ['ひみつ'])).toEqual([
      { path: 'a.md', line: 2, word: 'ひみつ' },
    ])
  })

  it('findLeaks は 大文字小文字を 区別しない', () => {
    expect(findLeaks([{ path: 'b.md', text: 'Mail@Example.com' }], ['mail@example.com'])).toHaveLength(1)
  })

  it('findLeaks は 何もなければ 空', () => {
    expect(findLeaks([{ path: 'c.md', text: 'ふつうの文\n' }], ['ひみつ'])).toEqual([])
  })
})

describe('badAuthors', () => {
  it('badAuthors は noreply 以外を返す', () => {
    expect(badAuthors(['a@users.noreply.github.com', 'b@gmail.com', 'b@gmail.com'])).toEqual(['b@gmail.com'])
  })
})

describe('scanHistory', () => {
  /** 一時的な git リポジトリで コミットを作り、検査してから 消す */
  function withRepo(fn) {
    const dir = mkdtempSync(join(tmpdir(), 'check-public-'))
    const git = (...args) =>
      execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@users.noreply.github.com', ...args], { cwd: dir, encoding: 'utf8' })
    try {
      git('init', '-q')
      return fn(dir, git)
    } finally {
      rmSync(dir, { recursive: true, force: true })
    }
  }

  it('scanHistory は 後で 消した 語も 見つける', () => {
    withRepo((dir, git) => {
      writeFileSync(join(dir, 'a.md'), 'ひみつの語\n')
      git('add', 'a.md')
      git('commit', '-q', '-m', 'add')
      writeFileSync(join(dir, 'a.md'), 'ふつう\n')
      git('commit', '-q', '-am', 'fix')
      expect(scanHistory(['ひみつ'], 'HEAD', dir).map((h) => h.word)).toContain('ひみつ')
    })
  })

  it('scanHistory は コミットの文も 見る', () => {
    withRepo((dir, git) => {
      writeFileSync(join(dir, 'a.md'), 'ふつう\n')
      git('add', 'a.md')
      git('commit', '-q', '-m', 'ひみつを 直した')
      expect(scanHistory(['ひみつ'], 'HEAD', dir)).toHaveLength(1)
    })
  })

  it('scanHistory は 何もなければ 空', () => {
    withRepo((dir, git) => {
      writeFileSync(join(dir, 'a.md'), 'ふつう\n')
      git('add', 'a.md')
      git('commit', '-q', '-m', 'add')
      expect(scanHistory(['ひみつ'], 'HEAD', dir)).toEqual([])
    })
  })
})
