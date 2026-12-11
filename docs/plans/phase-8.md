# 第8段階：PWA 化・公開・iPad 確認 実装計画

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 家族が わかる書き方を ぼかしてから GitHub Pages に公開する。iPad の「ホーム画面に追加」で 電波がなくても遊べ、更新は ホーム画面で切りかわるようにする。

**Architecture:**
- 公開してよいかの検査は `scripts/check-public.mjs`。禁止語は 公開しない `docs/private/public-check.txt` から読む（禁止語そのものを公開しないため）。
- PWA は vite-plugin-pwa。更新を当てるかの判断は 純粋関数 `shouldApplyUpdate`、登録は `src/pwa/PwaUpdater.tsx`。
- アイコンは 自作 SVG を Playwright（入っている WebKit）で PNG にする。
- 公開用の git 記録は 1 から作る（今の記録は push しない）。

**Tech Stack:** 既存＋ `vite-plugin-pwa`・`workbox-window`（devDependencies）。オフライン確認だけ Playwright の Chromium（`npx playwright install chromium`）。

**Spec:** `docs/specs/2026-12-11-publish-design.md`。親計画 `docs/plan.md` の第8段階、`docs/design.md` 5章「更新の流れ」・6章。

## Global Constraints

`docs/plan.md` の Global Constraints をすべて引き継ぐ。加えて：

- 公開する ファイル・コミットの文・作者に 次を入れない：
  - メールアドレス（作者は `…@users.noreply.github.com` だけ）
  - 年齢の数字
  - 続柄の言葉
  - 住まいの手がかり
  - 好きな番組・商品名
  - 作業フォルダ・ユーザー名・家の IP
- 言いかえの決まり：
  - 子ども → 「子ども」「小学校入学前後の子ども」
  - 親 → 「おとな」「保護者」
- 元の詳しい情報は `docs/private/profile.md`（git に入れない）に移す。
- 検索よけ：`<meta name="robots" content="noindex, nofollow">`。
- 更新は ホーム画面（`screen.name === 'home'`）にいるときだけ当てる。
- base は `BASE_PATH`（公開は `/manabi-train/`）。絶対パス `/…` の ファイル参照を作らない。
- 外部 CDN なし。Service Worker で すべてを プリキャッシュ。
- push は ユーザーの ログインが要る。push の前に必ず `node scripts/check-public.mjs` が 通ること。

## Review Focus

1. **クイズ中に 新しい版が届く** → 切りかえない。ホームに もどったときに 切りかわる。→ Task 54 のテスト `shouldApplyUpdate はホームのときだけ true`
2. **電波のない 2 回目の起動** → 起動画面が出て 遊べる。→ Task 54 の e2e `オフラインでも 起動できる`
3. **`/manabi-train/` の下に置いたときの パスずれ**（アイコン・manifest・JS が 404）→ すべて読める。→ Task 54 の e2e `base の下で 404 がない`
4. **あとの コミットに 禁止語や 個人のメールが まぎれこむ** → push の前の検査で止まる。→ Task 53 のテスト `findLeaks`・`badAuthors`。handoff に「push の前に 検査」と書く
5. **更新しても ★が消えない** → 保存は localStorage のまま、SW は触らない。→ Task 54 の e2e `オフラインでも 起動できる`（seed した ★が 出る）、Task 56 の iPad 確認

---

### Task 53: 公開前の ぼかしと 検査

**Files:**
- Create:
  - `docs/private/profile.md`、`docs/private/public-check.txt`（どちらも git に入れない）
  - `scripts/check-public.mjs`、`scripts/check-public.test.mjs`
- Modify:
  - `.gitignore`（`docs/private/`）
  - `vite.config.ts`（vitest の include に `scripts/**/*.test.mjs`）
  - `docs/design.md`・`docs/handoff.md`・`docs/plan.md`・`docs/specs/2026-12-11-furigana-design.md`・`docs/specs/2026-12-11-publish-design.md`、ほか検査に かかった所
  - `package.json`（`"check:public": "node scripts/check-public.mjs"`）

**Interfaces:**
- `findLeaks(files: { path: string; text: string }[], words: string[]): { path: string; line: number; word: string }[]`
  - 大文字・小文字は区別しない。空行と `#` で始まる行は 語に しない（読み込み側で）。
- `badAuthors(emails: string[]): string[]`：`@users.noreply.github.com` で終わらない ものを 重複なしで返す。
- CLI：
  - 語の一覧がないと 理由を出して exit 1。
  - `git ls-files` の 中身（バイナリ＝NUL を含むものは とばす）と、`git log --format=%ae%n%ce <ref>`（`--ref` 既定 `HEAD`）を調べる。
  - `--files-only` で 作者を調べない（今の記録は 個人のメールなので Task 53 では これを使う）。
  - 見つかれば 一覧を出して exit 1。

- [ ] **Step 1: 失敗するテストを書く**（`scripts/check-public.test.mjs`）
  - `findLeaks は 語のある行を 返す`：`[{ path: 'a.md', text: 'x\nひみつの語\n' }]`・`['ひみつ']` → `[{ path: 'a.md', line: 2, word: 'ひみつ' }]`
  - `findLeaks は 大文字小文字を 区別しない`：`'Mail@Example.com'` と `['mail@example.com']` → 1 件
  - `findLeaks は 何もなければ 空`
  - `badAuthors は noreply 以外を返す`：`['a@users.noreply.github.com', 'b@gmail.com', 'b@gmail.com']` → `['b@gmail.com']`
- [ ] **Step 2: 失敗を確認** — Run: `npx vitest run scripts` / Expected: FAIL（モジュールがない）
- [ ] **Step 3: 実装**（`scripts/check-public.mjs`。テストから import できるよう 実行は `import.meta.url` と `process.argv[1]` が同じときだけ）
- [ ] **Step 4: 通ることを確認** — Run: `npm test` / Expected: PASS
- [ ] **Step 5: 元の情報を 移して ぼかす**
  - `docs/private/profile.md` に、`docs/design.md` 0 章と handoff の 個人的な部分を そのまま写す。
  - `docs/private/public-check.txt` に 禁止語を書く。少なくとも：
    - 本人の メール（`git config user.email` の値）、Windows のユーザー名
    - 年齢の数字（全角・半角・空白入りも）と 続柄の言葉
    - 個人を特定しうる 言い回し
    - 好きな番組・商品名（design.md 0 章のもの）
    - 作業フォルダの 同期サービス名、家の IP の 先頭
  - 公開する docs を 言いかえの決まりで直す。
  - handoff の先頭に「個人的な前提は `docs/private/profile.md`（この PC だけ）」と書く。
- [ ] **Step 6: 検査が通ることを確認** — Run: `node scripts/check-public.mjs --files-only` / Expected: `OK`、exit 0。（語の一覧を消して実行 → exit 1 と理由、も 1 度確かめる）
- [ ] **Step 7: コミット** — `chore: blur personal details and add public check`

### Task 54: PWA（オフライン・アイコン・更新・検索よけ）

**Files:**
- Create:
  - `public/icon.svg`（アイコンの元。ふつうの電車の正面。キャラクターにしない）
  - `scripts/build-icons.mjs` → `public/icons/apple-touch-icon.png`（180）・`icon-192.png`・`icon-512.png`・`icon-maskable-512.png`（まわりに 余白）
  - `src/pwa/update.ts`・`src/pwa/update.test.ts`、`src/pwa/PwaUpdater.tsx`
  - `playwright.pwa.config.ts`、`e2e-pwa/pwa.spec.ts`
- Modify:
  - `vite.config.ts`（VitePWA）、`index.html`、`src/App.tsx`（AppProvider の中に `<PwaUpdater />`）
  - `src/index.css`（セーフエリア）
  - `tsconfig.app.json`（`vite-plugin-pwa/client` の型）
  - `package.json`（`build:icons`、`test:pwa`）
  - `public/favicon.svg`（Vite の既定 → アイコンと同じ絵）

**Interfaces:**
- `shouldApplyUpdate(needRefresh: boolean, screen: Screen['name']): boolean`（`needRefresh && screen === 'home'`）
- `PwaUpdater`：
  - `registerSW({ onNeedRefresh })`（`virtual:pwa-register`）で 新しい版を知る。
  - `shouldApplyUpdate` が true になったら `updateSW(true)`。
  - 画面が 前に出たとき（`visibilitychange` で visible）に `registration.update()` で 新しい版を探す。
  - 何も描かない（`null`）。
- VitePWA：
  - `registerType: 'prompt'`、`injectRegister: false`
  - `workbox.globPatterns: ['**/*.{js,css,html,svg,png,webmanifest}']`
  - manifest：
    - `name`・`short_name`：`まなびれっしゃ`、`lang: 'ja'`
    - `display: 'standalone'`、`orientation: 'any'`
    - `background_color: '#f0f9ff'`、`theme_color: '#f0f9ff'`
    - `start_url: '.'`、`scope: '.'`
    - `icons`：192・512・maskable 512
- index.html：
  - `apple-touch-icon`、`apple-mobile-web-app-capable`（yes）、`mobile-web-app-capable`
  - `apple-mobile-web-app-title`（まなびれっしゃ）、`apple-mobile-web-app-status-bar-style`（default）
  - `theme-color`、robots noindex
- セーフエリア：`#root` に 左右と下の `env(safe-area-inset-*)` の余白（上は status-bar-style default なので 0）。

- [ ] **Step 1: 失敗するテストを書く**
  - `src/pwa/update.test.ts`：`shouldApplyUpdate はホームのときだけ true`（`(true,'home')` → true、`(true,'quiz')`・`(true,'result')`・`(true,'parent')`・`(false,'home')` → false）
  - `e2e-pwa/pwa.spec.ts`（Chromium、`BASE_PATH=/manabi-train/` で build した `vite preview` に対して）：
    - `base の下で 404 がない`：`/manabi-train/` を開いて 400 以上の応答が 0 件。manifest を取ると `name` が まなびれっしゃ、icons が 3 つ。`apple-touch-icon` の href が `/manabi-train/` で始まる。`meta[name=robots]` が noindex
    - `オフラインでも 起動できる`：
      - ★のあるセーブを seed して開く。`navigator.serviceWorker.ready` を待ち、もう一度 読み込む。
      - `context.setOffline(true)` → 読み込み直す → `start-button` が出て、押すと `ほし 3こ`。
- [ ] **Step 2: 失敗を確認** — Run: `npx vitest run src/pwa` と `npm run test:pwa` / Expected: FAIL（`update` がない／manifest がない）
- [ ] **Step 3: アイコンを作る** — `public/icon.svg` を描き、`npm run build:icons`（WebKit で 各サイズを screenshot。maskable は 中の 80% に絵）。目で見て 確かめる。
- [ ] **Step 4: 実装** — 上の Interfaces どおり。
- [ ] **Step 5: 通ることを確認** — Run: `npx tsc -b`、`npm test`、`npm run test:pwa`、`npx playwright test`、`npm run build` / Expected: PASS（dev の e2e は SW なしで今までどおり）
- [ ] **Step 6: コミット** — `feat: installable offline PWA with home-screen updates`

### Task 55: 自動公開の準備と 公開（ユーザーと一緒）

**Files:**
- Create: `.github/workflows/deploy.yml`
- Modify: `docs/handoff.md`（公開の手順・push の前の検査）

**Interfaces:**
- deploy.yml：
  - いつ動くか：`on: push (main)` と `workflow_dispatch`
  - `permissions: contents: read, pages: write, id-token: write`、`concurrency: pages`
  - build：`actions/checkout@v7` → `actions/setup-node@v7`（`node-version: 'lts/*'`、`cache: npm`）→ `npm ci` → `npm test` → `npm run build`（`env: BASE_PATH: /${{ github.event.repository.name }}/`）→ `actions/upload-pages-artifact@v5`（`dist`）
  - deploy：`actions/deploy-pages@v5`、`environment: github-pages`

- [ ] **Step 1: deploy.yml を書き、handoff に 公開の手順を書いて コミット** — `ci: deploy to GitHub Pages`
- [ ] **Step 2: ここで止まり、ユーザーに 頼む**
  - GitHub で 空の公開リポジトリ `manabi-train` を作る（README なし）。
  - Settings → Pages → Source を「GitHub Actions」にする。
  - Settings → Emails の noreply アドレスと、表示したい名前（アカウント名）を 教えてもらう。
  - 「Keep my email addresses private」と「Block command line pushes that expose my email」を オンにすると 安心、と伝える。
- [ ] **Step 3: 公開用の記録を作る**
  ```powershell
  git branch -m main archive/local-history
  git checkout --orphan main
  git config user.name "<アカウント名>"
  git config user.email "<noreply アドレス>"
  git add -A
  git commit -m "まなびれっしゃ 初版"
  ```
  - 作業ツリーは そのまま。`git status` が きれい、`git log --oneline` が 1 行。
- [ ] **Step 4: 検査** — Run: `node scripts/check-public.mjs` / Expected: `OK`（作者も noreply だけ）
- [ ] **Step 5: push**（ユーザーが ブラウザで ログイン）
  - 送り先 `origin` は 登録済み（`git remote -v` で 確かめるだけ）。
  - `git push -u origin main`。`archive/local-history` は push しない。
  - push のあと `git ls-remote origin` に `main` だけが 出る。
- [ ] **Step 6: 公開の確認**
  - Actions の 実行が 成功する（ブラウザで見る）。
  - `https://<アカウント名>.github.io/manabi-train/` が開き、`noindex` が入っている（`curl.exe -s <URL> | Select-String robots`）。
  - 失敗したら handoff の「初めての 公開が 失敗したら」を見る。

### Task 56: iPad 確認と 引き継ぎ

**Files:**
- Modify: `docs/handoff.md`

- [ ] **Step 1: iPad の確認**（保護者と一緒。結果を 1 つずつ記録）
  - 先に：ホーム画面の アプリと Safari は 保存場所が 別（★は 引きつがれない）。ホーム画面の アイコンを 消すと その ★も 消えるので、消す前に バックアップ。
  1. Safari で開き「ホーム画面に追加」→ アイコンと名前が出る
  2. ホーム画面から開くと ブラウザの枠がない
  3. ホーム画面から 一度 開いて 起動画面で 数秒 待つ → アプリを 完全に 閉じる → 機内モードで起動して 1 駅 遊べる
  4. 読み上げが鳴る（声と速さを聞く）
  5. ★が アプリを閉じて開き直しても 残る
  6. 保護者画面の 書き出し（共有シート → ファイルに保存）と 読み込み
  7. 小さな変更を push → Actions 成功の あと 数分 待つ（GitHub の キャッシュ 約 10 分）→ アプリを 開き直す（1〜2 回）と ホームのときに 新しい版になり、★が残る
  8. 画面の 端（下）が 切れていない（保護者画面の「ホームへ」が 下の バーに 近すぎないかも 見る）
  9. 別の アプリに 切りかえて 戻っても 効果音が 鳴る
- [ ] **Step 2: 結果を handoff に書き、だめだった所は 直す**（直すときは TDD）
- [ ] **Step 3: 携帯用の 試しサーバー（vite preview の 5174）を止めてよいか ユーザーに聞く**
- [ ] **Step 4: コミット**
  - 文：`docs: iPad check results`
  - push の前に `node scripts/check-public.mjs` を流す
