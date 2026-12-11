// 公開してよいかの検査。
// 禁止語は 公開しない docs/private/public-check.txt から読む（1 行 1 語、空行と # 行は無視）。
//   node scripts/check-public.mjs              … 今の ファイルと、push される 全コミット（中身・文・作者）を 調べる
//   node scripts/check-public.mjs --files-only … 今の ファイルだけ（コミット前の 確認用）
//   node scripts/check-public.mjs --ref main   … コミットを 調べる 範囲（既定 HEAD）
import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const WORDS_FILE = 'docs/private/public-check.txt'
const NOREPLY = '@users.noreply.github.com'

/**
 * @param {{ path: string; text: string }[]} files
 * @param {string[]} words
 * @returns {{ path: string; line: number; word: string }[]}
 */
export function findLeaks(files, words) {
  const lowered = words.map((w) => w.toLowerCase())
  const hits = []
  for (const file of files) {
    const lines = file.text.split(/\r?\n/)
    lines.forEach((text, i) => {
      const lower = text.toLowerCase()
      lowered.forEach((w, j) => {
        if (lower.includes(w)) hits.push({ path: file.path, line: i + 1, word: words[j] })
      })
    })
  }
  return hits
}

/**
 * @param {string[]} emails
 * @returns {string[]}
 */
export function badAuthors(emails) {
  const bad = emails.filter((e) => e !== '' && !e.toLowerCase().endsWith(NOREPLY))
  return [...new Set(bad)]
}

/** @param {string} text */
export function parseWords(text) {
  return text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l !== '' && !l.startsWith('#'))
}

function git(args, cwd = process.cwd()) {
  return execFileSync('git', args, { cwd, encoding: 'utf8', maxBuffer: 256 * 1024 * 1024 })
}

/**
 * ref から たどれる 全コミットの 作者名・文・差分を 調べる。
 * 後で 消した 行も push すれば 公開されるので、今の ファイルだけでは 足りない。
 * @param {string[]} words
 * @param {string} ref
 * @param {string} [cwd]
 */
export function scanHistory(words, ref, cwd = process.cwd()) {
  const shas = git(['rev-list', ref], cwd).split(/\r?\n/).filter(Boolean)
  const files = shas.map((sha) => ({
    path: `コミット ${sha.slice(0, 7)}`,
    text: git(['show', '--no-color', '--format=%an%n%cn%n%B', sha], cwd),
  }))
  return findLeaks(files, words)
}

function main(argv) {
  const filesOnly = argv.includes('--files-only')
  const refAt = argv.indexOf('--ref')
  const ref = (refAt >= 0 && argv[refAt + 1]) || 'HEAD'

  if (!existsSync(WORDS_FILE)) {
    console.error(`禁止語の一覧 ${WORDS_FILE} が ありません。検査できないので 止めます。`)
    return 1
  }
  const words = parseWords(readFileSync(WORDS_FILE, 'utf8'))
  if (words.length === 0) {
    console.error(`禁止語の一覧 ${WORDS_FILE} が 空です。検査できないので 止めます。`)
    return 1
  }

  const files = []
  for (const path of git(['ls-files', '-z']).split('\0').filter(Boolean)) {
    if (!existsSync(path)) continue
    const buf = readFileSync(path)
    if (buf.includes(0)) continue // バイナリ
    files.push({ path, text: buf.toString('utf8') })
  }
  const leaks = findLeaks(files, words)

  let authors = []
  if (!filesOnly) {
    leaks.push(...scanHistory(words, ref))
    authors = badAuthors(git(['log', '--format=%ae%n%ce', ref]).split(/\r?\n/))
  }

  if (leaks.length === 0 && authors.length === 0) {
    console.log('OK')
    return 0
  }
  for (const l of leaks) console.log(`${l.path}:${l.line}  「${l.word}」`)
  for (const a of authors) console.log(`作者・コミッターに noreply 以外: ${a}`)
  console.log(`NG（${leaks.length} 件の語、${authors.length} 件の作者）`)
  return 1
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  process.exit(main(process.argv.slice(2)))
}
