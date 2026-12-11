# まなびれっしゃ 実装計画

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 小学校入学前後の子どもが iPad で遊べる、関西の実在路線を走る学習 PWA「まなびれっしゃ」を、設計書の 8 段階で作る。

**Architecture:** 画面を知らない純粋なロジック（`src/domain`・`src/generators`）と、データ（`src/data`）と、React の画面（`src/screens`・`src/components`）を分ける。ロジックは Vitest で先にテストを書いて固め、画面の流れは Playwright（iPad 横向き・WebKit）で確かめる。状態は Context + useReducer で、reducer は純粋関数にしてテストする。

**Tech Stack:** React + TypeScript + Vite、Tailwind CSS v4（`@tailwindcss/vite`）、Vitest、Playwright、（第5段階から）canvas-confetti、（第8段階で）vite-plugin-pwa

**Spec:** `docs/design.md`（この計画は設計書を根拠にしている。実装者は両方を読む）

**この計画の詳しさ：** 第1段階（骨組み）と第2段階（さんすう：JR京都線）は、手順レベルまで書いてある。ここまでで「JR京都線を最後まで遊べる」状態になる。第3〜8段階は、成果物・ファイル・インターフェース・受け入れ条件までを書いてある。各段階に入るときに writing-plans で手順レベルの計画（`docs/plans/phase-N.md`）を作る（前の段階で分かったことを反映するため）。

## Global Constraints

- 子ども向け画面の文字は **ひらがな＋わかち書き**。漢字は問題文と駅名・路線名（ふりがな付き）だけ。
- ボタンの高さは **64px 以上**。
- **外部 CDN・外部フォントを使わない**（完全オフライン）。フォントは iPad 標準（ヒラギノ）。
- **制限時間・減点・ライフは作らない**。
- 路線・駅・問題の **ID は一度決めたら変えない、使い回さない**。
- 保存キーは `manabi.v1`、壊れたデータの退避先は `manabi.v1.broken`。`attempts` は直近 **500** 件まで。
- ★：全問正解=★3、8割以上=★2、6割以上=★1、それ未満=★0。駅の★は最高記録だけ残す。「もういちど」（練習）は★を変えない。
- 1駅の問題数は 3/5/7、初期値 **5**。
- 開発環境は Windows 11 / PowerShell 5.1 / Node 26 / npm 11。**コマンドは PowerShell で書く**（`&&` は使えないので 1 行ずつ）。
- ロジックの追加・変更はすべて TDD（先に失敗するテスト）。各段階の終わりに verification-before-completion（`npm test`・`npm run build`・`npx playwright test` の出力を確認し、ブラウザの iPad サイズ表示で目視）。
- コミットメッセージの最後に `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>` を付ける。

## Review Focus

1. **答えボタンの連打・二度押し**（小さい子はよくやる）→ 最初の 1 回だけが記録され、二重に数えない。→ Task 9 のテスト `answer は同じ問題に 2 回目が来ても無視する`
2. **クイズの途中でアプリを閉じる・iPad が眠る** → 次に開くと起動画面から始まり、★はそのまま、途中のクイズは★に数えない。→ Task 10 の e2e `クイズ途中で再読み込みしても★は変わらない`
3. **保存できない（容量いっぱい・ブラウザの制限）** → 落ちずに遊べる（保存されないだけ）。→ Task 5 のテスト `writeSave は保存先が例外を投げても false を返して落ちない`
4. **「出さない」で問題が足りない駅** → 残りの問題だけ出し、0 問なら「じゅんび ちゅう」で入れない。★は出した問題数に対する割合。→ Task 7 のテスト `list の駅は出さない問題を除き、足りなければ残りだけ出す`、Task 10 の e2e `問題のない駅は じゅんび ちゅう`
5. **テンキーの変な入力**（0 の連打、4 けた以上、何も入れずに こたえる）→ 先頭の 0 は消え、3 けたまで、空では押せない。→ Task 10 のテスト `numberPadLogic`

---

# 第1段階：骨組み

ゴール：起動画面 →ホーム（路線一覧）→ 路線画面（全駅）→ クイズ → リザルトが動き、JR京都線の計算の駅（1〜4, 6〜10）が遊べて、★と解放が保存される。

## ファイル構成（第1・2段階）

```
package.json / vite.config.ts / tsconfig*.json / index.html / playwright.config.ts / .gitignore
src/
  main.tsx / App.tsx / index.css
  domain/
    types.ts          … 設計書7章の型（Area, Line, Station, Question, GeneratorRule, SaveData …）＋ QuizItem など
    random.ts         … 乱数（seed 付き）と抽選
    stars.ts          … ★の計算
    unlock.ts         … 駅の解放判定
    save.ts           … セーブデータの作成・検証・読み書き・記録
    quiz.ts           … 駅から出題リストを作る・正誤判定
  generators/
    index.ts          … ルール → 問題 の振り分け
    choices.ts        … 数の4択の誤答づくり
    arithmetic.ts     … add / sub / missing / sequence
    story.ts          … ぶんしょうもんだいの生成
    storyTemplates.ts … ぶんしょうもんだいのテンプレート
  data/
    areas/kansai.ts   … 4 路線・全駅
    questions/index.ts… 固定問題の集約（第1・2段階は空）
  state/
    reducer.ts        … 純粋な reducer
    AppState.tsx      … Context・Provider・保存の同期
  screens/  StartScreen / HomeScreen / LineScreen / QuizScreen / ResultScreen (.tsx)
  components/
    ChoiceQuestion.tsx / NumberPad.tsx / numberPadLogic.ts / ProgressTrack.tsx / StationSign.tsx
e2e/  flow.spec.ts
```

テストは対象ファイルの隣に `*.test.ts` で置く。

---

### Task 1: プロジェクトの土台

**Files:**
- Create: `package.json`, `vite.config.ts`, `tsconfig.json`, `index.html`, `src/main.tsx`, `src/App.tsx`, `src/index.css`, `playwright.config.ts`, `.gitignore`, `src/smoke.test.ts`

**Interfaces:**
- Produces: `npm test`（= `vitest run`）、`npm run build`、`npm run dev`、`npx playwright test`

- [ ] **Step 1: 作業フォルダで git を始め、Vite の React + TS テンプレートを作る**

```powershell
git init -b main
npm create vite@latest _scaffold -- --template react-ts
```

`_scaffold` の中身（隠しファイルを含む）をプロジェクト直下へ移して `_scaffold` を消す（既存の `docs/` を上書きの確認なしで守るため）。続けて：

```powershell
npm install
npm install -D tailwindcss @tailwindcss/vite vitest @playwright/test
npx playwright install webkit
```

- [ ] **Step 2: 設定を入れる**
  - `vite.config.ts`：`plugins: [react(), tailwindcss()]`、`base: process.env.BASE_PATH ?? '/'`、`test: { environment: 'node', include: ['src/**/*.test.ts'] }`
  - `src/index.css`：`@import "tailwindcss";` と、`html, body { touch-action: manipulation; -webkit-user-select: none; user-select: none; -webkit-touch-callout: none; overscroll-behavior: none; }`、`font-family: "Hiragino Maru Gothic ProN", "Hiragino Sans", system-ui, sans-serif;`
  - `index.html`：`lang="ja"`、`<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">`、`<title>まなびれっしゃ</title>`
  - `package.json` の scripts：`"test": "vitest run"`、`"test:watch": "vitest"`、`"e2e": "playwright test"`
  - `playwright.config.ts`：`testDir: 'e2e'`、`webServer: { command: 'npm run dev -- --port 5199', port: 5199, reuseExistingServer: true }`、`use: { baseURL: 'http://localhost:5199' }`、`projects: [{ name: 'ipad', use: { ...devices['iPad (gen 7) landscape'] } }]`
  - `.gitignore`：Vite 既定 ＋ `test-results/`、`playwright-report/`

- [ ] **Step 3: 動作確認用のテストを書く** — `src/smoke.test.ts`：`expect(1 + 1).toBe(2)`

- [ ] **Step 4: 確認**

Run: `npm test` → Expected: `1 passed`
Run: `npm run build` → Expected: `dist/` ができ、エラーなし

- [ ] **Step 5: Commit**

```powershell
git add -A
git commit -m "chore: scaffold Vite + React + TS + Tailwind + Vitest + Playwright"
```

---

### Task 2: 型と乱数

**Files:**
- Create: `src/domain/types.ts`, `src/domain/random.ts`
- Test: `src/domain/random.test.ts`

**Interfaces:**
- Produces（types.ts）：設計書7章の `SubjectId`, `Area`, `Line`, `Station`, `Question`, `GeneratorRule`, `CustomLine`, `CustomQuestion`, `AttemptLog`, `SaveData` をそのまま（7章の最新版：`Line.kind` に `"custom"`、`solver?`、`mixed` の `stationIds?/lineIds?`、add/sub の `a/b/sumMax/carry/borrow`、`story` の `tags`）。加えて：
  ```ts
  export type Stars = 0 | 1 | 2 | 3;
  export type QuizItem = { question: Question; statKey: string; sourceStationId: string };
  export type Generated = { question: Question; templateId: string };
  ```
  第1・2段階では `GeneratorRule` の `kana-to-katakana` 以降（こくご・ちず）も型としては入れておく。
- Produces（random.ts）：
  ```ts
  export type Rng = () => number;                       // [0, 1)
  export function createRng(seed: number): Rng;          // mulberry32
  export function randomSeed(): number;                  // Math.random 由来
  export function randInt(rng: Rng, min: number, max: number): number; // 両端を含む
  export function pick<T>(rng: Rng, arr: readonly T[]): T;
  export function shuffle<T>(rng: Rng, arr: readonly T[]): T[];        // 新しい配列
  export function sample<T>(rng: Rng, arr: readonly T[], n: number): T[]; // 重複なし、n > 長さなら全部
  ```

- [ ] **Step 1: 失敗するテストを書く** — `random.test.ts`
  - `同じ seed なら同じ列になる`：`createRng(42)` を 2 つ作り、3 回ずつ呼んだ値が等しい
  - `randInt は両端を含む`：1000 回 `randInt(r, 1, 3)` の値の集合が `{1, 2, 3}`
  - `sample は重複なしで n 個`：`sample(r, [1..10], 5)` の長さ 5、`new Set` の大きさ 5、すべて元の配列の要素
  - `sample で n が長さより大きいと全部`：`sample(r, [1,2,3], 5).sort()` が `[1,2,3]`
  - `shuffle は元の配列を変えない`

- [ ] **Step 2: 失敗を確認** — Run: `npx vitest run src/domain/random.test.ts` → Expected: FAIL（モジュールがない）

- [ ] **Step 3: `types.ts` と `random.ts` を実装する**

- [ ] **Step 4: 通過を確認** — 同じコマンドで PASS。`npx tsc --noEmit` もエラーなし

- [ ] **Step 5: Commit** — `feat: add domain types and seeded random helpers`

---

### Task 3: ★の計算

**Files:**
- Create: `src/domain/stars.ts`
- Test: `src/domain/stars.test.ts`

**Interfaces:**
- Consumes: `Stars`, `Line`, `SaveData`（Task 2）
- Produces:
  ```ts
  export function starsFor(correct: number, total: number): Stars;
  export function totalStars(save: SaveData, lines: readonly Line[]): number;
  ```
  `totalStars` は `lines` の駅の `save.stars` を合計する。`solver === 'adult'` の路線は数えない。`lines` にない駅 ID の★は数えない。

- [ ] **Step 1: 失敗するテストを書く**
  - `starsFor は正答率で★を決める`：`test.each` で `[correct, total, stars]` = `[5,5,3] [4,5,2] [3,5,1] [2,5,0] [3,3,3] [2,3,1] [1,3,0] [7,7,3] [6,7,2] [5,7,1] [4,7,0] [0,0,0]`
  - `totalStars はおとなが とく路線と消えた駅を数えない`：路線 A（child の2駅、★2 と ★3）、路線 B（solver adult、★3）、`save.stars['gone.x'] = 3` → `5`

- [ ] **Step 2: 失敗を確認** — `npx vitest run src/domain/stars.test.ts` → FAIL

- [ ] **Step 3: 実装** — 小数の誤差を避けるため整数で比べる（`correct * 10 >= total * 8` なら ★2 以上）。`total === 0` なら 0。

- [ ] **Step 4: 通過を確認** → PASS

- [ ] **Step 5: Commit** — `feat: add star calculation`

---

### Task 4: 駅の解放判定

**Files:**
- Create: `src/domain/unlock.ts`
- Test: `src/domain/unlock.test.ts`

**Interfaces:**
- Consumes: `Line`, `SaveData`（Task 2）
- Produces:
  ```ts
  export function isStationUnlocked(line: Line, index: number, save: SaveData, totalStars: number): boolean;
  ```
  ルール（設計書 2-0）：`line.kind === 'custom'` なら true。`save.unlockedUpTo[line.lineId] >= index + 1` なら true。それ以外は「(index === 0 または 1 つ前の駅の★ ≥ 1) かつ (minTotalStars がない、または totalStars ≥ minTotalStars)」。

- [ ] **Step 1: 失敗するテストを書く**（3駅の local 路線と、minTotalStars 10/25 の shinkansen 路線をテスト内で作る）
  - `1駅目は最初から開いている`
  - `2駅目は 1駅目が★0 なら閉じていて ★1 で開く`
  - `unlockedUpTo=3 なら ★がなくても 1〜3駅目が開く`
  - `新幹線の1駅目は ★の合計 9 で閉じ 10 で開く`
  - `新幹線の2駅目は 前の駅★1 と 合計25 の両方が必要`（合計 30・前★0 → false、合計 24・前★1 → false、合計 25・前★1 → true）
  - `unlockedUpTo は minTotalStars より優先する`
  - `custom 路線の駅はいつも開いている`

- [ ] **Step 2: 失敗を確認** → FAIL
- [ ] **Step 3: 実装**
- [ ] **Step 4: 通過を確認** → PASS
- [ ] **Step 5: Commit** — `feat: add station unlock rules`

---

### Task 5: セーブデータ

**Files:**
- Create: `src/domain/save.ts`
- Test: `src/domain/save.test.ts`

**Interfaces:**
- Consumes: `SaveData`, `AttemptLog`, `Stars`（Task 2）
- Produces:
  ```ts
  export const SAVE_KEY = 'manabi.v1';
  export const BROKEN_KEY = 'manabi.v1.broken';
  export const MAX_ATTEMPTS = 500;
  export type KeyValueStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;
  export function createInitialSave(): SaveData;
  export function parseSave(raw: unknown): SaveData | null;          // 検証（＋将来の移行）。不正なら null
  export function loadSave(storage: KeyValueStorage): SaveData;       // 空→初期値、壊れ→退避して初期値
  export function writeSave(storage: KeyValueStorage, save: SaveData): boolean; // 失敗しても投げない
  export function recordAnswer(save: SaveData, log: AttemptLog): SaveData;      // stats と attempts を更新（新しいオブジェクト）
  export function recordStationResult(save: SaveData, stationId: string, stars: Stars): SaveData; // 最高記録だけ
  ```
  初期値：`version: 1`、`stars: {}`、`attempts: []`、`stats: {}`、`hiddenQuestionIds: []`、`customLines: []`、`customQuestions: []`、`unlockedUpTo: {}`、`selectedTrainId: 'futsu'`、`settings: { questionsPerStation: 5, autoSpeak: true, sound: true }`。

- [ ] **Step 1: 失敗するテストを書く**（テスト用の `Map` ベースの KeyValueStorage を作る）
  - `createInitialSave は設計書どおりの初期値`（上の値と `toEqual`）
  - `parseSave は正しいデータをそのまま返す`
  - `parseSave は不正なデータに null`：`null`、`'abc'`、`{}`、`version: 99`、`stars` が配列、`settings.questionsPerStation: 4`
  - `loadSave は空なら初期値`
  - `loadSave は壊れた JSON を退避して初期値`：`getItem(BROKEN_KEY)` が元の文字列
  - `writeSave は保存先が例外を投げても false を返して落ちない`（Review Focus 3）
  - `writeSave のあと loadSave で同じものが読める`
  - `recordAnswer は stats を数え attempts を 500 件に保つ`：501 件記録 → 長さ 500、先頭が 2 件目（古いものから捨てる）、`stats[statKey]` の correct/wrong が合う
  - `recordStationResult は★を下げない`：3 → 1 を記録しても 3

- [ ] **Step 2: 失敗を確認** → FAIL
- [ ] **Step 3: 実装** — `parseSave` は手書きの型チェック（ライブラリなし）。`version` は 1 だけ受け付ける（将来、版を上げるときに移行関数を足す）。`recordAnswer` の stats キーは `log.statKey`。
- [ ] **Step 4: 通過を確認** → PASS
- [ ] **Step 5: Commit** — `feat: add save data load/validate/write`

---

### Task 6: 計算問題の生成（add / sub）と数の4択

**Files:**
- Create: `src/generators/choices.ts`, `src/generators/arithmetic.ts`, `src/generators/index.ts`
- Test: `src/generators/choices.test.ts`, `src/generators/arithmetic.test.ts`

**Interfaces:**
- Consumes: `Rng`, `randInt`, `shuffle`（Task 2）、`GeneratorRule`, `Generated`
- Produces:
  ```ts
  // choices.ts
  export function makeNumberChoices(answer: number, rng: Rng): string[]; // 4つ、重複なし、0以上、正解を含む、順番はランダム
  // arithmetic.ts
  export type AddRule = Extract<GeneratorRule, { kind: 'add' }>;
  export type SubRule = Extract<GeneratorRule, { kind: 'sub' }>;
  export function makeAdd(rule: AddRule, rng: Rng): { a: number; b: number; answer: number };
  export function makeSub(rule: SubRule, rng: Rng): { a: number; b: number; answer: number };
  export function generateArithmetic(rule: AddRule | SubRule, rng: Rng, id: string): Generated;
  // index.ts
  export function generateQuestion(rule: GeneratorRule, rng: Rng, id: string): Generated;
  ```
  - 誤答の候補は 答え±1, ±2, ±10。負の数と重複を除き、足りなければ `[max(0, 答え-10), 答え+10]` から補う。
  - `carry: 'none'` = 一の位の和 < 10、`'required'` = ≥ 10、`'any'` = 制限なし。`borrow` も同じ考え方（`a % 10` と `b % 10` を比べる）。sub の答えは必ず 0 以上。add は `a + b <= sumMax`。
  - 条件に合う数は引き直して選ぶ（最大 1000 回。超えたら `Error('generator: impossible rule')`）。
  - 問題文：add は `text: "${a} + ${b} = ?"`・`speakText: "${a} たす ${b} は？"`、sub は `"${a} - ${b} = ?"`・`"${a} ひく ${b} は？"`。`input: 'choice'` なら `type: 'choice'`（`choices` は makeNumberChoices、`answer` は文字列）、`'number'` なら `type: 'number_input'`。`templateId` は `rule.kind`。
  - `generateQuestion` は kind ごとの関数を登録した表で振り分ける。第1段階で登録するのは add / sub だけで、ほかは `Error('generator not implemented: <kind>')`。

- [ ] **Step 1: 失敗するテストを書く**
  - `makeNumberChoices は 4つ・重複なし・0以上・正解を含む`：answer 0〜99 すべてで確認
  - `add carry none は一の位がくりあがらない`：`{a:[10,99], b:[1,9], sumMax:99, carry:'none'}` で 1000 回、`a%10 + b%10 < 10`・範囲内・`a+b<=99`
  - `add carry required は必ずくりあがる`：`{a:[1,99], b:[1,99], sumMax:99, carry:'required'}` で 1000 回、`a%10 + b%10 >= 10`
  - `add sumMax を守る`：`{a:[1,9], b:[1,9], sumMax:10, carry:'any'}` で `a+b <= 10`
  - `sub borrow none / required`：答え ≥ 0、`a%10 >= b%10` ／ `a%10 < b%10`
  - `generateArithmetic choice は4択で正解を含む`、`number は number_input で答えが数`、`templateId が kind`
  - `generateQuestion は未実装の kind で例外`

- [ ] **Step 2: 失敗を確認** — `npx vitest run src/generators` → FAIL
- [ ] **Step 3: 実装**
- [ ] **Step 4: 通過を確認** → PASS
- [ ] **Step 5: Commit** — `feat: add arithmetic generators and number choices`

---

### Task 7: 出題リストづくりと正誤判定

**Files:**
- Create: `src/domain/quiz.ts`
- Test: `src/domain/quiz.test.ts`

**Interfaces:**
- Consumes: `generateQuestion`（Task 6）、`sample`, `pick`（Task 2）
- Produces:
  ```ts
  export type QuizContext = {
    save: SaveData;
    rng: Rng;
    questions: Readonly<Record<string, Question>>; // 固定問題（ID → 問題）
    lines: readonly Line[];                        // mixed で使う（Task 13）
    totalStars: number;                            // mixed で使う（Task 13）
  };
  export function availableCount(station: Station, ctx: QuizContext): number; // generator は Infinity
  export function buildQuiz(station: Station, ctx: QuizContext): QuizItem[];
  export function isCorrect(question: Question, given: string): boolean;
  ```
  - 問題数 = `min(save.settings.questionsPerStation, availableCount)`。
  - `list`：`hiddenQuestionIds` を除いた中から `sample`。`statKey` は問題 ID。
  - `generator`：1 問ごとにルールを `pick`。生成する問題の ID は `${stationId}#${i}`。同じクイズ内で `text` が重ならないよう、最大 20 回引き直す。`statKey` は `gen:${stationId}:${templateId}`。
  - `sourceStationId` は出題元の駅（list / generator では自分）。
  - `mixed` は第1段階では `Error('mixed not implemented')`（Task 13 で実装）。
  - `isCorrect`：choice / shape_choice は `given === answer`。number_input は `given` が数字だけ（1 文字以上）で、`Number(given) === answer` のとき正解。map_tap は `given === target`。

- [ ] **Step 1: 失敗するテストを書く**
  - `generator の駅は設定の問題数だけ作り、問題文が重ならない`：questionsPerStation が 3/5/7 のそれぞれで、長さと `new Set(texts).size` を確認
  - `list の駅は出さない問題を除き、足りなければ残りだけ出す`（Review Focus 4）：6 問中 4 問を hidden → 長さ 2、hidden の ID を含まない
  - `availableCount は全部 hidden なら 0、generator は Infinity`
  - `statKey は list なら問題ID、generator なら gen:駅ID:templateId`
  - `isCorrect`：choice の一致・不一致、number の `"7"`/`"07"` → 正解、`""`/`"7a"` → 不正解、map_tap

- [ ] **Step 2: 失敗を確認** → FAIL
- [ ] **Step 3: 実装**
- [ ] **Step 4: 通過を確認** → PASS
- [ ] **Step 5: Commit** — `feat: build quizzes from stations and judge answers`

---

### Task 8: 関西エリアの路線データ（4路線・全駅）

**Files:**
- Create: `src/data/areas/kansai.ts`, `src/data/questions/index.ts`
- Test: `src/data/areas/kansai.test.ts`

**Interfaces:**
- Consumes: `Area`, `Line`, `Station`（Task 2）、`buildQuiz`（Task 7）
- Produces:
  ```ts
  export const kansai: Area;                       // areaId 'kansai', name 'かんさい'
  export const builtInLines: readonly Line[];      // kansai.lines
  export function findStation(lines: readonly Line[], stationId: string): { line: Line; station: Station; index: number } | undefined;
  // questions/index.ts
  export const fixedQuestions: Readonly<Record<string, Question>>; // 第1・2段階は {}
  ```

路線（`lineId` / `name` / `nameKana` / `kind` / `subject` / `color`）：

| lineId | name | nameKana | kind | subject | color |
|---|---|---|---|---|---|
| `jr-kyoto` | JR京都線 | じぇいあーる きょうとせん | local | math | `#0072BC` |
| `hankyu-kyoto` | 阪急京都線 | はんきゅう きょうとせん | local | japanese | `#7A1E2C` |
| `osaka-monorail` | 大阪モノレール | おおさか ものれーる | local | japan-map | `#F08300` |
| `shinkansen` | 東海道・山陽新幹線 | とうかいどう さんよう しんかんせん | shinkansen | mix | `#1B3F8B` |

駅（`stationId` = `lineId.<下の英字>`、`name`、`nameKana`。`topic` は設計書 2-1〜2-4 の「内容」欄の文をそのまま）：

- **jr-kyoto（17）**：osaka 大阪 おおさか／shin-osaka 新大阪 しんおおさか／higashi-yodogawa 東淀川 ひがしよどがわ／suita 吹田 すいた／kishibe 岸辺 きしべ／senrioka 千里丘 せんりおか／ibaraki 茨木 いばらき／jr-sojiji JR総持寺 じぇいあーるそうじじ／settsu-tonda 摂津富田 せっつとんだ／takatsuki 高槻 たかつき／shimamoto 島本 しまもと／yamazaki 山崎 やまざき／nagaokakyo 長岡京 ながおかきょう／mukomachi 向日町 むこうまち／katsuragawa 桂川 かつらがわ／nishioji 西大路 にしおおじ／kyoto 京都 きょうと
- **hankyu-kyoto（28）**：osaka-umeda 大阪梅田 おおさかうめだ／juso 十三 じゅうそう／minamikata 南方 みなみかた／sozenji 崇禅寺 そうぜんじ／awaji 淡路 あわじ／kamishinjo 上新庄 かみしんじょう／aikawa 相川 あいかわ／shojaku 正雀 しょうじゃく／settsushi 摂津市 せっつし／minami-ibaraki 南茨木 みなみいばらき／ibarakishi 茨木市 いばらきし／sojiji 総持寺 そうじじ／tonda 富田 とんだ／takatsukishi 高槻市 たかつきし／kammaki 上牧 かんまき／minase 水無瀬 みなせ／oyamazaki 大山崎 おおやまざき／nishiyama-tennozan 西山天王山 にしやまてんのうざん／nagaoka-tenjin 長岡天神 ながおかてんじん／nishimuko 西向日 にしむこう／higashimuko 東向日 ひがしむこう／rakusaiguchi 洛西口 らくさいぐち／katsura 桂 かつら／nishikyogoku 西京極 にしきょうごく／saiin 西院 さいいん／omiya 大宮 おおみや／karasuma 烏丸 からすま／kyoto-kawaramachi 京都河原町 きょうとかわらまち
- **osaka-monorail（14）**：osaka-airport 大阪空港 おおさかくうこう／hotarugaike 蛍池 ほたるがいけ／shibahara-handaimae 柴原阪大前 しばはらはんだいまえ／shoji 少路 しょうじ／senri-chuo 千里中央 せんりちゅうおう／yamada 山田 やまだ／banpaku-kinen-koen 万博記念公園 ばんぱくきねんこうえん／unobe 宇野辺 うのべ／minami-ibaraki 南茨木 みなみいばらき／sawaragi 沢良宜 さわらぎ／settsu 摂津 せっつ／minami-settsu 南摂津 みなみせっつ／dainichi 大日 だいにち／kadomashi 門真市 かどまし
- **shinkansen（6）**：kyoto 京都 きょうと（minTotalStars 10）／shin-osaka 新大阪 しんおおさか（25）／shin-kobe 新神戸 しんこうべ（40）／nishi-akashi 西明石 にしあかし（60）／himeji 姫路 ひめじ（80）／aioi 相生 あいおい（100）

第1段階の `source`：
- jr-kyoto 1〜4・6〜10 は下の generator。5（岸辺）・11〜17 は第2段階まで `{ kind: 'list', questionIds: [] }`（＝じゅんび ちゅう）。
- ほかの 3 路線は全駅 `{ kind: 'list', questionIds: [] }`（第3〜5段階で置き換え）。

| 駅 | rules |
|---|---|
| osaka | `add a[1,9] b[1,9] sumMax 10 carry any input choice` |
| shin-osaka | `sub a[2,10] b[1,10] borrow any input choice` |
| higashi-yodogawa | `add a[1,19] b[1,19] sumMax 20 carry any input choice` |
| suita | `sub a[2,20] b[1,20] borrow any input choice` |
| senrioka | `add a[10,98] b[1,9] sumMax 99 carry none input number` |
| ibaraki | `sub a[10,99] b[1,9] borrow none input number` |
| jr-sojiji | `add a[10,89] b[10,89] sumMax 99 carry none input number` と `sub a[20,99] b[10,89] borrow none input number` |
| settsu-tonda | `add a[1,98] b[1,98] sumMax 99 carry required input number` |
| takatsuki | `sub a[10,99] b[1,99] borrow required input number` |

- [ ] **Step 1: 失敗するテストを書く**
  - `路線と駅の数`：jr-kyoto 17、hankyu-kyoto 28、osaka-monorail 14、shinkansen 6
  - `駅名の並び`：各路線の `stations.map(s => s.name)` が上の一覧と等しい（期待値の配列をテストに書く）
  - `stationId はすべてちがい、lineId. で始まる`
  - `nameKana はひらがなだけ`：`/^[ぁ-んー]+$/`（路線の nameKana は空白も可：`/^[ぁ-んー ]+$/`）
  - `topic が空でない`
  - `新幹線のしきい値`：`[10, 25, 40, 60, 80, 100]`
  - `generator の駅はどの seed でも出題できる`：generator の駅ごとに seed 1〜200 で `buildQuiz` が例外なく 5 問を返す

- [ ] **Step 2: 失敗を確認** → FAIL
- [ ] **Step 3: 実装**
- [ ] **Step 4: 通過を確認** → PASS
- [ ] **Step 5: Commit** — `feat: add Kansai lines with all stations`

---

### Task 9: アプリの状態（reducer）

**Files:**
- Create: `src/state/reducer.ts`
- Test: `src/state/reducer.test.ts`

**Interfaces:**
- Consumes: `recordAnswer`, `recordStationResult`（Task 5）、`isCorrect`（Task 7）、`starsFor`（Task 3）
- Produces:
  ```ts
  export type Screen =
    | { name: 'start' } | { name: 'home' } | { name: 'line'; lineId: string }
    | { name: 'quiz' } | { name: 'result' };
  export type AnswerRecord = { given: string; correct: boolean };
  export type Session = { lineId: string; stationId: string; items: QuizItem[]; index: number; answers: AnswerRecord[]; practice: boolean };
  export type ResultInfo = { lineId: string; stationId: string; correct: number; total: number; stars: Stars; bestBefore: Stars; practice: boolean; wrongItems: QuizItem[] };
  export type AppState = { screen: Screen; save: SaveData; session: Session | null; result: ResultInfo | null };
  export type Action =
    | { type: 'start' }                                   // start → home
    | { type: 'goHome' }
    | { type: 'openLine'; lineId: string }
    | { type: 'startQuiz'; lineId: string; stationId: string; items: QuizItem[]; practice: boolean }
    | { type: 'answer'; given: string; at: string }       // at = ISO 日時
    | { type: 'next' }
    | { type: 'toggleAutoSpeak' };
  export function initialState(save: SaveData): AppState; // screen は start
  export function reducer(state: AppState, action: Action): AppState;
  ```
  - `answer`：今の問題がまだ答えていなければ `answers` に追加し、`recordAnswer`（`stationId` は `session.stationId`、`statKey` は item のもの、`practice` は session のもの）。答え済みなら何もしない。
  - `next`：今の問題が答え済みのときだけ進む。最後の問題なら `result` を作って `screen: result`。練習でなければ `recordStationResult`。`bestBefore` は記録前の★。`wrongItems` は間違えた item。
  - 「まちがえた もんだいを もういちど」は、画面側が `startQuiz`（`items: result.wrongItems`、`practice: true`）を送る（専用の action は作らない）。

- [ ] **Step 1: 失敗するテストを書く**（2 問の items を手で作る）
  - `start でホームへ`、`openLine で路線画面へ`、`startQuiz でクイズ画面へ・index 0`
  - `answer は正誤を記録し stats を増やす`
  - `answer は同じ問題に 2 回目が来ても無視する`（Review Focus 1）：2 回送っても `answers.length === 1`、attempts も 1 件
  - `答える前の next は無視する`
  - `最後の next でリザルトへ・★を記録`：2 問中 2 正解 → `stars 3`、`save.stars[stationId] === 3`
  - `練習では★を変えない`：既存★1、練習で全問正解 → `save.stars` は 1 のまま、`result.practice === true`
  - `★は下がらない`：既存★3、今回★1 → 3 のまま、`result.bestBefore === 3`
  - `toggleAutoSpeak で設定が反転する`

- [ ] **Step 2: 失敗を確認** → FAIL
- [ ] **Step 3: 実装**
- [ ] **Step 4: 通過を確認** → PASS
- [ ] **Step 5: Commit** — `feat: add app reducer`

---

### Task 10: 画面（起動・ホーム・路線・クイズ・リザルト）

**Files:**
- Create: `src/state/AppState.tsx`, `src/screens/StartScreen.tsx`, `src/screens/HomeScreen.tsx`, `src/screens/LineScreen.tsx`, `src/screens/QuizScreen.tsx`, `src/screens/ResultScreen.tsx`, `src/components/ChoiceQuestion.tsx`, `src/components/NumberPad.tsx`, `src/components/numberPadLogic.ts`, `src/components/ProgressTrack.tsx`, `src/components/StationSign.tsx`, `e2e/flow.spec.ts`
- Modify: `src/App.tsx`
- Test: `src/components/numberPadLogic.test.ts`, `e2e/flow.spec.ts`

**Interfaces:**
- Consumes: Task 3〜9 のすべて
- Produces:
  ```ts
  // AppState.tsx
  export function AppProvider(props: { children: React.ReactNode }): JSX.Element; // loadSave(localStorage) で開始、save が変わるたびに writeSave
  export function useApp(): { state: AppState; dispatch: React.Dispatch<Action> };
  // numberPadLogic.ts
  export const MAX_DIGITS = 3;
  export function appendDigit(current: string, digit: string): string; // 先頭の0を消す、3けたまで
  export function deleteDigit(current: string): string;
  export function canSubmit(current: string): boolean;                 // 1けた以上
  ```
- 画面の `data-testid`（e2e が使う）：`start-button`、`line-<lineId>`、`station-<stationId>`、`depart-button`、`choice-<0..3>`、`numpad-<0..9>`、`numpad-del`、`numpad-ok`、`next-button`、`result-stars`、`retry-wrong-button`、`next-station-button`、`home-button`、`autospeak-toggle`
- 文言（ひらがな＋わかち書き）：起動「しゅっぱつ！」、路線画面の駅カードのボタン「しゅっぱつ！」、問題数 0 の駅「じゅんび ちゅう」、正解「せいかい！」、不正解「ざんねん。こたえは ○○」、「つぎへ」、リザルト「えき クリア！」（★1 以上）／「もういちど ちょうせん しよう」（★0）、「まちがえた もんだいを もういちど」、「つぎの えきへ」、「ホームへ」

画面の中身：
- **Start**：大きな「しゅっぱつ！」だけ。押すと `start`（第5段階で読み上げの解禁もここで行う）。
- **Home**：上部に ★の合計（`totalStars(save, builtInLines)`）と 🔊 ON/OFF。中央に路線ボタン（路線色、`name` と `nameKana`）。路線図の絵は第5段階。
- **Line**：横スクロールの線路と駅。各駅に 駅名（漢字・ふりがな）・★・🔒（`isStationUnlocked`）。開いたときに「最後に開いている駅」を中央へスクロールする。開いている駅を押すと `StationSign`（前後の駅名と `topic`）が出る。`availableCount === 0` なら「じゅんび ちゅう」で出発できない。「しゅっぱつ！」で `buildQuiz`（`createRng(randomSeed())`）→ `startQuiz`。
- **Quiz**：`ProgressTrack`（電車が index / 問題数 ぶん進む）、問題文、`type` ごとの部品（choice → `ChoiceQuestion`、number_input → `NumberPad`）。答えたら ○✕ と（あれば）解説、「つぎへ」。答えたあとは選択肢とテンキーを押せない。
- **Result**：★（`result-stars` に★の数が分かる表示）、ボタン 3 つ。「つぎの えきへ」は次の駅が開いていれば路線画面でその駅カードを開いた状態に、なければ路線画面へ。

- [ ] **Step 1: テンキーの失敗するテストを書く** — `numberPadLogic.test.ts`
  - `appendDigit('', '0') === '0'`、`appendDigit('0', '7') === '7'`、`appendDigit('12', '3') === '123'`、`appendDigit('123', '4') === '123'`
  - `deleteDigit('12') === '1'`、`deleteDigit('') === ''`
  - `canSubmit('') === false`、`canSubmit('0') === true`

- [ ] **Step 2: 失敗を確認 → 実装 → 通過を確認** — `npx vitest run src/components` → FAIL → 実装 → PASS

- [ ] **Step 3: e2e の失敗するテストを書く** — `e2e/flow.spec.ts`（各テストの前に `localStorage.clear()`）
  - `起動からJR京都線の大阪駅を5問とけてリザルトが出る`：`start-button` → `line-jr-kyoto` → `station-jr-kyoto.osaka` → `depart-button` → 5 回（`choice-0` → `next-button`）→ `result-stars` が見える
  - `最初は新大阪に鍵がかかっている`：`station-jr-kyoto.shin-osaka` に 🔒
  - `★があれば次の駅が開く`：`addInitScript` で `manabi.v1` に `stars: { 'jr-kyoto.osaka': 2 }` を入れた初期データを置く → 新大阪に 🔒 がない
  - `問題のない駅は じゅんび ちゅう`：`line-hankyu-kyoto` → `station-hankyu-kyoto.osaka-umeda` → 「じゅんび ちゅう」が見え、`depart-button` がない
  - `クイズ途中で再読み込みしても★は変わらない`（Review Focus 2）：大阪駅で 2 問答えて `page.reload()` → `start-button` が見え、`localStorage` の `stars` が空のまま
  - `テンキーで答えられる`：`unlockedUpTo: { 'jr-kyoto': 6 }` を置き、千里丘で `numpad-1` → `numpad-ok` → 正誤表示が出る

- [ ] **Step 4: 失敗を確認** — Run: `npx playwright test` → Expected: FAIL

- [ ] **Step 5: 画面を実装する**

- [ ] **Step 6: 通過を確認** — `npx playwright test` → PASS、`npm test` → PASS、`npm run build` → エラーなし

- [ ] **Step 7: 目で確認**（verification-before-completion）— `npm run dev` を開き、iPad 横（1080×810）と縦（810×1080）で、ボタンが 64px 以上・文字が切れない・路線画面が横スクロールできることを確認する。見たことを報告に書く。

- [ ] **Step 8: Commit** — `feat: add start/home/line/quiz/result screens`

---

# 第2段階：さんすう（JR京都線を全駅遊べる）

ゴール：JR京都線の 17 駅すべてに問題が入り、ふくしゅう駅（岸辺）とちょうせん駅（京都）が動く。

### Task 11: □を さがせ・かずの ならび

**Files:**
- Modify: `src/generators/arithmetic.ts`, `src/generators/index.ts`
- Test: `src/generators/arithmetic.test.ts`

**Interfaces:**
- Produces:
  ```ts
  export function makeMissing(max: number, rng: Rng): { a: number; b: number; c: number; op: '+' | '-'; blank: 'a' | 'b' }; // a op b = c、□は a か b
  export function makeSequence(steps: readonly number[], startMax: number, rng: Rng): { terms: number[]; blankIndex: number };
  ```
  - missing：`+` は `a + b = c`（c ≤ max）、`-` は `a - b = c`（a ≤ max、c ≥ 0）。□ の値が答え。0 は □ にしない。問題文の例 `"□ + 4 = 12"`、`speakText` は「しかく たす 4 は 12。しかくに はいる かずは？」の形。`number_input`。templateId は `missing`。
  - sequence：4 項・増える数列（差は `steps` から 1 つ）、初項 0〜startMax、すべて 99 以下。□ の位置は 0〜3 のどれか。問題文の例 `"2, 4, 6, □"`、speakText「□に はいる かずは？」と数列の読み上げ。`number_input`。templateId は `sequence`。

- [ ] **Step 1: 失敗するテストを書く**
  - `makeMissing は式が成り立ち、□は1以上`：max 20 で 1000 回、`op` に応じて `a+b===c` / `a-b===c`、すべて 0〜20、□の値 ≥ 1
  - `makeSequence は差が一定で 99 以下`：steps `[1,2,5,10]`・startMax 20 で 1000 回、差がどれも同じで steps に含まれる、`blankIndex` 0〜3
  - `generateQuestion が missing と sequence を作れる`（number_input・答えが □ の値）
- [ ] **Step 2: 失敗を確認** → FAIL
- [ ] **Step 3: 実装**
- [ ] **Step 4: 通過を確認** → PASS
- [ ] **Step 5: Commit** — `feat: add missing-number and sequence generators`

---

### Task 12: ぶんしょうもんだい

**Files:**
- Create: `src/generators/storyTemplates.ts`, `src/generators/story.ts`
- Modify: `src/generators/index.ts`
- Test: `src/generators/story.test.ts`

**Interfaces:**
- Produces:
  ```ts
  export type StoryTemplate = {
    id: string;                 // 'story.train.1' など（変えない）
    tags: string[];             // 'train' | 'soccer' | 'baseball' | 'dino' | 'bug' | 'shop' | 'compare'
    input: 'choice' | 'number';
    make(rng: Rng): { text: string; speakText?: string; answer: number };
  };
  export const storyTemplates: readonly StoryTemplate[];
  export function generateStory(rule: Extract<GeneratorRule, { kind: 'story' }>, rng: Rng, id: string): Generated; // templateId = template.id
  ```
  - テンプレートの数：train・soccer・baseball・dino・bug・shop はそれぞれ 3 つ以上。そのうち compare タグ（どちらが いくつ おおい／ながい）を付けたものを 3 つ以上。設計書 2-1 の例文はすべて入れる。
  - 文はひらがな＋わかち書き（恐竜や虫の名前はカタカナ）。答えは 0〜99 の整数。
  - choice のテンプレートの選択肢は `makeNumberChoices`。

- [ ] **Step 1: 失敗するテストを書く**
  - `どのテンプレートも 500 回で答えが 0〜99 の整数`
  - `問題文に undefined や NaN や負の数が出ない`（`/undefined|NaN|-\d/` に当たらない）
  - `タグごとのテンプレート数`（上の数以上）
  - `generateStory はタグに合うテンプレートだけを使う`：tags `['shop']` で 200 回、templateId がすべて shop タグのもの
  - `テンプレート ID がちがう`
- [ ] **Step 2: 失敗を確認** → FAIL
- [ ] **Step 3: 実装**
- [ ] **Step 4: 通過を確認** → PASS
- [ ] **Step 5: Commit** — `feat: add themed story problems`

---

### Task 13: ミックスの駅（ふくしゅう・ちょうせん・新幹線の準備）

**Files:**
- Modify: `src/domain/quiz.ts`
- Test: `src/domain/quiz.test.ts`

**Interfaces:**
- Consumes: `isStationUnlocked`（Task 4）
- Produces:
  ```ts
  export function resolveMixedCandidates(station: Station, ctx: QuizContext): Station[];
  ```
  - `stationIds` があればその駅（`mixed` の駅は除く）。
  - `lineIds` があれば、その路線の `mixed` でない駅のうち **開いている駅**だけ。`range: 'upper-half'` なら路線ごとに候補の後ろ半分（`Math.ceil(数 / 2)` 個）。
  - `buildQuiz` の mixed：1 問ごとに、まだ出せる候補の駅を `pick` し、その駅の出し方で 1 問作る。`statKey` と `sourceStationId` は出題元の駅のもの。問題文の重なりは避ける（最大 20 回引き直し）。
  - `availableCount` の mixed：候補の availableCount の合計（generator を含めば Infinity）。

- [ ] **Step 1: 失敗するテストを書く**
  - `stationIds の駅からだけ出す`：`sourceStationId` がすべて指定の駅
  - `lineIds は開いている駅だけ`：3 駅の路線で 1 駅目だけ★ → 候補は 1・2 駅目
  - `upper-half は後ろ半分`：開いている駅が 5 → 候補は 3〜5 駅目
  - `mixed の駅は候補に入らない`
  - `mixed も出さない問題を除く`
- [ ] **Step 2: 失敗を確認** → FAIL
- [ ] **Step 3: 実装**
- [ ] **Step 4: 通過を確認** → PASS
- [ ] **Step 5: Commit** — `feat: support mixed review/challenge stations`

---

### Task 14: JR京都線の残りの駅と問題データの検査

**Files:**
- Modify: `src/data/areas/kansai.ts`
- Create: `src/data/contentCheck.test.ts`

**Interfaces:**
- Produces: `src/data/contentCheck.test.ts` は、あとの段階で路線が増えたら同じ検査が自動でかかるように、`builtInLines` の全駅を回す。

| 駅 | source |
|---|---|
| kishibe | `mixed stationIds [osaka, shin-osaka, higashi-yodogawa, suita] range all` |
| shimamoto | `generator [missing max 20]` |
| yamazaki | `generator [sequence steps [1,2,5,10] startMax 20]` |
| nagaokakyo | `generator [story tags ['train']]` |
| mukomachi | `generator [story tags ['soccer','baseball']]` |
| katsuragawa | `generator [story tags ['dino','bug']]` |
| nishioji | `generator [story tags ['shop','compare']]` |
| kyoto | `mixed stationIds [jr-kyoto のうち mixed でない 15 駅] range all` |

- [ ] **Step 1: 失敗するテストを書く** — `contentCheck.test.ts`（全路線の全駅が対象。`availableCount === 0` の駅は飛ばす）
  - `どの駅も seed 1〜300 で出題できる`（全駅を開けた save で `buildQuiz` が例外を出さない）
  - `choice は 4 つで重複なし、正解を含む`
  - `number_input の答えは 0 以上の整数`
  - `問題文と読み上げ文に undefined / NaN がない`
  - `jr-kyoto の全駅に問題がある`（availableCount > 0）
- [ ] **Step 2: 失敗を確認** → FAIL（jr-kyoto の 8 駅がまだ空）
- [ ] **Step 3: 実装**（上の表のとおりデータを入れる）
- [ ] **Step 4: 通過を確認** → PASS
- [ ] **Step 5: Commit** — `feat: complete JR Kyoto line math stations`

---

### Task 15: 第2段階の確認

**Files:**
- Modify: `e2e/flow.spec.ts`

- [ ] **Step 1: e2e を足す**
  - `ちょうせん駅（京都）を遊べる`：`unlockedUpTo: { 'jr-kyoto': 17 }` を置き、京都駅を最後まで（choice なら `choice-0`、テンキーなら `numpad-1` → `numpad-ok`）→ `result-stars` が見える
  - `ぶんしょうもんだいが表示される`：長岡京駅で問題文が 10 文字以上
- [ ] **Step 2: 実行** — `npx playwright test` → PASS、`npm test` → PASS、`npm run build` → エラーなし
- [ ] **Step 3: 目で確認**（verification-before-completion）— iPad サイズで JR京都線の各駅を 1 回ずつ遊び、問題文の長さ・テンキー・4択の見た目を確認。気になる文があれば報告する
- [ ] **Step 4: Commit** — `test: e2e for JR Kyoto line challenge`
- [ ] **Step 5: `docs/handoff.md` の「次にやること」を第3段階に更新して Commit**

---

# 第3〜8段階（概要。各段階の始めに手順レベルの計画を作る）

### 第3段階：こくご（阪急京都線・28駅）
- **作るもの**：データ表 `src/data/kana.ts`（ひらがな⇔カタカナ。清音・濁音/半濁音・拗音・促音・長音）、`src/data/words.ts`（カタカナ語〈のりもの・きょうりゅう・むし/どうぶつ・スポーツ/たべもの〉と かんじの ことば〈のりもの・スポーツ/あそび・いきもの/しぜん・がっこう/まち〉）、`src/data/kanji.ts`（小1の 80 字を設計書 2-2 の 8 グループに分ける＋小2の字を 4 グループ。字・よみ（ひらがな）・例の ことば・学年・グループ）、固定問題 `src/data/questions/japanese.json`（はんたいの ことば・なかまの ことば：各 15 問以上）。
- **生成器**：`kana-to-katakana`、`katakana-word`、`kanji-reading`（字→よみ、よみ→字の両方向。**かんじが見える問題は `speakText` 必須**で答えを読まない）、`kanji-word`。誤答は同じ表のほかの行から。
- **部品**：`ChoiceQuestion` に `display`（大きな文字）の表示。
- **データ**：hankyu-kyoto の 28 駅の source（ふくしゅう駅は mixed stationIds）。
- **受け入れ**：contentCheck に「かんじを含む問題は speakText がある」「表の字・ことばに重複がない」を追加し全駅通過。e2e で大阪梅田・正雀・京都河原町を遊べる。

### 第4段階：にほんちず（大阪モノレール・14駅）
- **作るもの**：日本地図 SVG（再配布可・都道府県ごとの path。出典とライセンスを `public/maps/LICENSE.md`）、`src/data/prefectures.ts`（47 行：`prefId 'pref-01'〜'pref-47'`、名前、よみ、地方、県庁所在地、よみ）、地方の定義（8 地方＋中部を ①②に分ける表）、地図の登録表 `src/maps/registry.ts`（`mapId → { svg, regions }`）。
- **部品**：`MapView`（ピンチズーム・ドラッグ。地図の中だけ `touch-action` を許可。`zoomTo` で地方を拡大して始める）、`MapTapQuestion`（正解は緑、不正解はタップした県が赤＋正解が点滅）、`ShapeChoiceQuestion`（同じ SVG から 1 県の path だけを拡大描画）。
- **生成器**：`map-region`、`map-pref`、`map-shape`。固定問題 `src/data/questions/shinkansen.json`（15 問以上）。
- **データ**：osaka-monorail の 14 駅。
- **受け入れ**：47 都道府県の path ID が地図にすべてある検査、contentCheck 通過、e2e で地図をタップして正誤が出る。iPad で東京・大阪・香川が押せることを目で確認。

### 第5段階：新幹線・演出・電車・読み上げ・効果音
- **新幹線**：shinkansen 6 駅を `mixed lineIds [jr-kyoto, hankyu-kyoto, osaka-monorail]`（京都・新大阪は `range all`、新神戸〜相生は `upper-half`）。解放演出。
- **電車**：`src/data/trains.ts`（`futsu` 0、`kaisoku` 10、`tokkyu` 25、`sl` 45、`shinkansen` 70、`kiiro` 100、`shindai` 130、`linear` 160 ★）、SVG の自作の絵、`newlyUnlockedTrains(before: number, after: number): Train[]`（テスト付き）、コレクション画面（走らせる電車を選ぶ → `selectedTrainId`）。
- **ホーム路線図**：関西の簡略路線図（駅の座標をデータで持つ SVG、主な駅だけ名前）。
- **読み上げ**：`src/audio/speech.ts`（`unlockSpeech()` を「しゅっぱつ！」で呼ぶ、`speak(text)`、ja-JP 音声、rate 0.9、自動読み上げ ON/OFF、🔊で再読み上げ）。
- **効果音**：`src/audio/sound.ts`（Web Audio で 正解・不正解・クリア音を合成。音階を鳴らせる関数を用意しておく＝将来の音楽用）。
- **演出**：canvas-confetti、駅スタンプ押印、★と電車の解放演出。
- **受け入れ**：新幹線の解放のテスト、電車の解放のテスト、e2e。iPad 実機に近い WebKit で、読み上げが「しゅっぱつ！」の後に鳴ることを目で確認。

### 第6段階：特別路線（もんだいを つくる）
- **ロジック**：`buildCustomLines(save): Line[]`（`kind 'custom'`、`solver`、5 問ごとに駅。駅 ID `"<lineId>.<n>"`、駅名は `stationNames`、端数は駅にしない、出題は入っている問題だけ）、`addCustomQuestion`・`addCustomLine`・`nameCustomStation`（テスト付き）。`totalStars` は adult 路線を数えない（Task 3 で対応済み）。
- **画面**：「🛠 もんだいを つくる」の流れ（設計書 3章⑤の 1〜6）。iPad 標準キーボードで入力（入力欄だけ文字選択を許可）。5 問たまると駅名をつける画面。子ども側からは削除できない。
- **リザルト**：おとなが とく線では「○○ ★3！」、電車の解放演出なし。
- **受け入れ**：ロジックのテスト、e2e で「路線を作る → 5 問作る → 駅名をつける → その駅を遊ぶ」。

### 第7段階：保護者画面
- **入口**：🔧を 3 秒長押し → かけ算パスコード（6〜9 の 2 数をランダムに。`makePasscode(rng)` と `checkPasscode` にテスト）。
- **中身**：学習状況（路線・駅ごとの★・挑戦回数・正答率）、苦手リスト（`stats` から誤答率の高い順。テンプレート単位）、問題一覧（路線 → 駅 → 問題と正答率、「出さない」。生成の駅はテンプレートと例題）、駅の開放（`unlockedUpTo`）、特別路線の管理（追加・名前・色・だれが とくか・削除・問題の修正/削除・駅名の変更）、設定、バックアップ。
- **バックアップ**：`exportSave(save): Blob` と `importSave(text): SaveData | null`（`parseSave` を使う。テスト付き）。書き出しは `navigator.canShare({ files })` が true なら `navigator.share`、そうでなければ `<a download>`。ファイル名 `manabi_backup_YYYYMMDD.json`。進捗リセットは 2 段階確認。
- **受け入れ**：ロジックのテスト、e2e で「パスコード → 駅を開ける → ホームで開いている」「書き出し → 読み込みで元に戻る」。

### 第8段階：PWA 化・公開・iPad 確認
- **PWA**：vite-plugin-pwa（`registerType: 'prompt'`、全アセットをプリキャッシュ。新しい版が来たら**ホーム画面にいるときだけ** `updateSW()` を呼ぶ）。manifest（名前・色・`display: standalone`）、180px のホーム画面アイコン、`apple-mobile-web-app-capable`、ステータスバー色、セーフエリア。
- **公開**：GitHub リポジトリ（ユーザーのアカウント）、`.github/workflows/deploy.yml`（`npm ci` → `npm test` → `npm run build`（`BASE_PATH=/<リポジトリ名>/`）→ Pages へ）。
- **iPad 確認チェックリスト**：ホーム画面に追加できる／機内モードで起動して遊べる／読み上げが鳴る／★が再起動後も残る／バックアップの書き出しと読み込み／更新を push したら次の起動で新しい版になり★が残る。
- **受け入れ**：上のチェックリストを保護者と一緒に確認し、`docs/handoff.md` に結果を書く。
