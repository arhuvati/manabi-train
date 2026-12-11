# 第7段階：保護者画面 実装計画

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 親が 子どもの進み具合を見て、問題を「出さない」にしたり、駅を開けたり、特別路線を直したり、設定とバックアップをしたりできる 保護者画面を作る。入口は 🔧 の 3 秒長押しと かけ算パスコード。

**Architecture:**
- 計算は 純粋関数に分ける。
  - `src/domain/backup.ts`：書き出し・読み込み・リセット
  - `src/domain/parent.ts`：パスコード・表の行・にがて・例題
- 保存の変更は reducer のアクションで行う。画面は 1 つ（`ParentScreen`）で、左タブで 6 つの中身（`src/screens/parent/*Tab.tsx`）を切りかえる。
- 駅ごとの 回数・正答率は 保存データの新しい欄 `stationStats` に記録する。

**Tech Stack:** 既存のまま（ライブラリ追加なし）。書き出しは Web Share API（`navigator.canShare({ files })`）、使えなければ `<a download>`。読み込みは `<input type="file" accept="application/json">`。

**Spec:** `docs/specs/2026-12-11-parent-screen-design.md`（この段階の決定）、`docs/design.md` 3章⑥・7章。親計画 `docs/plan.md` の第7段階。

## Global Constraints

`docs/plan.md` の Global Constraints をすべて引き継ぐ（子ども向けの 64px・ひらがなの決まりは 保護者画面には当てはめない）。加えて：

- 保護者画面・パスコード画面は 漢字で書く。押す所は 44px 以上。
- パスコードは 6〜9 の 2 数の かけ算。まちがえたら 別の問題に変える。
- `stationStats` は本番だけ数える（`practice: true` の答えと終わりは数えない）。古いセーブに欄がなければ `parseSave` が `{}` を入れる。`version` は 1 のまま。
- 「出さない」にできるのは list の駅の問題（固定問題・特別路線の問題）だけ。自動で作る問題は 例題と正答率を見せるだけ。
- 読み込みは 中身を確かめて、だめなら何も変えずにエラーを出す。よければ確認してから置きかえる。
- 進捗リセットは 2 回確認する。初期に戻すのは `stars`・`attempts`・`stats`・`stationStats`・`unlockedUpTo`・`selectedTrainId`（`'futsu'`）。特別路線・出さない・設定は残す。
- 消す操作（問題・路線）は 確認してから行う。路線を消すと その路線の問題・★・`stationStats`・出さないの ID も消える。
- 書き出しの ファイル名は `manabi_backup_YYYYMMDD.json`（端末の日付）。

## Review Focus

1. **壊れた・ちがうアプリの・空のファイルを読み込む** → 何も変わらず エラーが出る。→ Task 47 のテスト `importSave は 読めない中身で null`、Task 52 の e2e `こわれた ファイルを 読み込んでも データは 変わらない`
2. **`stationStats` のない 古いセーブ** → 退避（broken）されずに そのまま読める。→ Task 47 のテスト `stationStats の ない 古いセーブも 読める`
3. **🔧 を すぐ離す・子どもが連打する** → 入れない。→ Task 49 の e2e `🔧を すぐ離すと 入れない`
4. **問題を消して 駅の問題が 5 問に足りなくなる・路線を消す** → 最後の駅が消える（確認の文に書く）。ほかの路線の データは そのまま。→ Task 47 のテスト `deleteCustomLine は その路線だけ消す`・`deleteCustomQuestion は 問題と 出さないの ID を消す`
5. **出さないを全部つけた駅** → 保護者画面で「出せる問題 0 問」と出る。子ども側は 今の「じゅんび ちゅう」のまま。→ Task 48 のテスト `questionRows は 出さない を数えない`

---

### Task 47: 記録・バックアップ・パスコード・アクション

**Files:**
- Create: `src/domain/backup.ts`、`src/domain/backup.test.ts`、`src/domain/parent.ts`、`src/domain/parent.test.ts`（パスコードだけ。Task 48 が足す）
- Modify:
  - `src/domain/types.ts`（`StationStat`、`SaveData.stationStats`）
  - `src/domain/save.ts`（初期値・`parseSave`・`recordAnswer`・`recordStationResult`）、`src/domain/save.test.ts`
  - `src/domain/testFixtures.ts`（必要なら `stationStats: {}`）
  - `src/state/reducer.ts`、`src/state/reducer.test.ts`

**Interfaces:**
- Produces:
  - `type StationStat = { plays: number; correct: number; wrong: number }`、`SaveData.stationStats: Record<string, StationStat>`
  - `recordAnswer`：`practice` が false なら `stationStats[log.stationId]` の correct／wrong を 1 足す
  - `recordStationResult`：`stationStats[stationId].plays` を 1 足す。`finish` は 練習では呼ばないので、そのままで本番だけになる
  - `backupFileName(d: Date): string`（`manabi_backup_20261211.json`、端末の日付）
  - `exportSave(save: SaveData): string`（JSON）
  - `importSave(text: string): SaveData | null`（`JSON.parse` ＋ `parseSave`。例外は null）
  - `resetProgress(save: SaveData): SaveData`（Global Constraints の欄だけ初期に戻す）
  - `src/domain/parent.ts`：`makePasscode(rng: Rng): { a: number; b: number }`（6〜9）、`checkPasscode(p, input: string): boolean`
  - reducer の Screen：`{ name: 'passcode' }`、`{ name: 'parent' }`
  - reducer の Action：
    - 画面：`openPasscode`、`openParent`
    - 問題・駅：`setQuestionHidden { id; hidden }`、`setUnlockedUpTo { lineId; n }`（n が 0 なら キーを消す）
    - 設定・データ：`setSettings { settings: Partial<SaveData['settings']> }`、`replaceSave { save }`（画面は home）、`resetProgress`
    - 特別路線：`updateCustomLine { lineId; patch: Partial<Pick<CustomLine, 'name' | 'color' | 'solver'>> }`、`deleteCustomLine { lineId }`、`updateCustomQuestion { question: CustomQuestion }`（同じ id を置きかえる）、`deleteCustomQuestion { id }`

- [ ] **Step 1: 失敗するテストを書く**
  - save.test.ts：
    - `stationStats の ない 古いセーブも 読める`：欄を消したセーブを `loadSave` → `stationStats` は `{}`、`manabi.v1.broken` は書かれない
    - `stationStats が 変な形なら 読めない`：`{ 'a.b': { plays: -1, correct: 0, wrong: 0 } }` → `parseSave` は null
    - `本番の 答えと 終わりだけ 駅ごとに 数える`：本番の正解 1・不正解 1 → `{ correct: 1, wrong: 1 }`。練習の答えは変えない。`recordStationResult` で plays 1
  - backup.test.ts：
    - `backupFileName`：`new Date(2026, 11, 1)` → `manabi_backup_20261201.json`
    - `書き出して 読み込むと 同じ`：`importSave(exportSave(save))` が `save` と等しい（特別路線・stationStats 入り）
    - `importSave は 読めない中身で null`：`''`・`'{'`・`'[]'`・`'{"version":2}'`・ほかのアプリの JSON `{"foo":1}` → null
    - `resetProgress`：★・記録・正答率・駅の開放・電車を初期に戻す。特別路線・出さない・設定は そのまま
  - parent.test.ts：
    - `makePasscode は 6〜9`：seed 1〜200 で a・b が 6〜9。6 と 9 の 両方が出る
    - `checkPasscode`：7×8 に `'56'` → true、`'57'`・`''`・`'56a'` → false
  - reducer.test.ts：
    - `setQuestionHidden`：つける → ID が入る（二度つけても 1 つ）、外す → 消える
    - `setUnlockedUpTo`：3 → `{ 'jr-kyoto': 3 }`、0 → キーなし
    - `setSettings`：一部だけ変わる
    - `replaceSave`：画面が home
    - `deleteCustomLine は その路線だけ消す`：路線 A・B → A の問題・★（`A.1`）・stationStats・出さないの ID が消え、B は そのまま
    - `deleteCustomQuestion は 問題と 出さないの ID を消す`
    - `updateCustomLine`・`updateCustomQuestion`
- [ ] **Step 2: 失敗を確認** — Run: `npx vitest run src/domain src/state` / Expected: FAIL（`backup`・`parent` がない、`stationStats` がない）
- [ ] **Step 3: 実装** — 上の Interfaces どおり。
- [ ] **Step 4: 通ることを確認** — Run: `npx tsc -b` と `npm test` / Expected: PASS
- [ ] **Step 5: コミット** — `feat: station stats, backup, passcode and parent actions`

### Task 48: 保護者画面の 表の計算

**Files:**
- Modify: `src/domain/parent.ts`、`src/domain/parent.test.ts`

**Interfaces:**
- Consumes: Task 47 の `stationStats`。既存の `isStationUnlocked`・`totalStars`・`generateQuestion`・`createRng`・`rubyPlain`・`allLines`・`allQuestions`
- Produces:
  - `rate(s: { correct: number; wrong: number } | undefined): number | null`（0〜1。答えが 0 回なら null）
  - `statusRows(save, lines): { lineId; name; stations: { stationId; name; stars; plays; rate: number | null; unlocked: boolean }[] }[]`
  - `parseStatKey(key: string): { kind: 'question'; id: string } | { kind: 'gen'; stationId: string; templateId: string }`（`gen:<stationId>:<templateId>`。templateId には `:` が入ることがある）
  - `templateExamples(station: Station, tries = 300): { templateId: string; question: Question }[]`（seed 1〜tries で作り、種類ごとに最初の 1 つ。見つかった順）
  - `weakList(save, lines, questions, limit = 20): { statKey; correct; wrong; rate; label: string; stationName?: string; hideableId?: string }[]`
    - 3 回以上答えたもの。並びは まちがいの割合が高い順、同じなら回数が多い順
    - 問題なら label は `rubyPlain(text)`。display があれば `「…」` を足す。`hideableId` を付ける
    - 自動で作る問題なら 例題の label。見つからなければ templateId
  - `questionRows(station, save, questions): { available: number; rows: { id; text; answer; rate: number | null; hidden: boolean }[] }`（list の駅だけ。text・answer は `rubyPlain`。map の答えは使わない）
  - `questionToDraft(q: CustomQuestion): Draft`（choice：answer と、ほかの choices を wrongs に。number：`String(answer)`）

- [ ] **Step 1: 失敗するテストを書く**（parent.test.ts）
  - `statusRows`：★2・plays 3・正解 4／不正解 1 の駅 → `rate 0.8`、未挑戦 → `rate null`、開いていない駅 → `unlocked false`。特別路線も入る
  - `parseStatKey`：`'ja.opposite.01'` → question、`'gen:osaka-monorail.minami-settsu:shape:pref-08'` → stationId `osaka-monorail.minami-settsu`、templateId `shape:pref-08`
  - `templateExamples`：長岡京（story）の結果に `story.train.1` があり、templateId が重ならない
  - `weakList`：2 回だけの問題は入らない。割合 0.75 → 0.5 の順。固定問題の label に問題文、`hideableId` あり。`gen:` の label は例題の文（`{` を含まない）
  - `questionRows は 出さない を数えない`：大山崎で 2 問を出さない → `available` が 全体−2、その 2 行が `hidden true`
  - `questionToDraft` → `draftToQuestion(…, 同じ id, lineId, createdAt)` で元の問題に戻る（choice・number とも）
- [ ] **Step 2: 失敗を確認** — Run: `npx vitest run src/domain/parent.test.ts` / Expected: FAIL
- [ ] **Step 3: 実装**
- [ ] **Step 4: 通ることを確認** — Run: `npm test` / Expected: PASS
- [ ] **Step 5: コミット** — `feat: parent screen tables`

### Task 49: 入口（🔧 長押し・パスコード）と 画面のわく

**Files:**
- Create:
  - `src/components/LongPressButton.tsx`
  - `src/screens/PasscodeScreen.tsx`、`src/screens/ParentScreen.tsx`
  - `src/screens/parent/`（6 つのタブは 中身なしの見出しだけ）
  - `e2e/parent.spec.ts`
- Modify: `src/screens/HomeScreen.tsx`（右上に 🔧）、`src/App.tsx`（画面の切りかえ）

**Interfaces:**
- `LongPressButton(props: { ms?: number; onLongPress: () => void; testId: string; label: string; children })`
  - pointerdown で 輪が満ち始める（3000ms）
  - pointerup・pointerleave・pointercancel で やめて 輪を戻す
  - 長押しメニューは出さない
- PasscodeScreen：
  - `passcode-question`（「7 × 8 = ?」）、`NumberPad`（`submitLabel` は「決定」）、`passcode-back`
  - まちがえたら `passcode-wrong` を出して 問題を作り直す
- ParentScreen：
  - `parent-screen`、`parent-home`
  - タブ `tab-status`・`tab-weak`・`tab-questions`・`tab-unlock`・`tab-custom`・`tab-settings`
- ホームの 🔧：`parent-button`

- [ ] **Step 1: 失敗する e2e を書く**（parent.spec.ts。`page.mouse.down()` → `waitForTimeout` → `up()`）
  - `🔧を 3秒 長押しして かけ算に こたえると 保護者画面`：問題文から a・b を読んで 答える
  - `🔧を すぐ離すと 入れない`：0.5 秒で離すと ホームのまま。クリックの連打でも ホームのまま
  - `かけ算を まちがえると 別の問題になり 入れない`
  - `保護者画面から ホームへ もどれる`
- [ ] **Step 2: 失敗を確認** — Run: `npx playwright test e2e/parent.spec.ts` / Expected: FAIL（`parent-button` がない）
- [ ] **Step 3: 実装**
- [ ] **Step 4: 通ることを確認** — Run: `npm test` と `npx playwright test` / Expected: PASS
- [ ] **Step 5: コミット** — `feat: parent screen entrance with long press and passcode`

### Task 50: 学習状況・にがて・問題・駅の開放

**Files:**
- Modify: `src/screens/parent/StatusTab.tsx`・`WeakTab.tsx`・`QuestionsTab.tsx`・`UnlockTab.tsx`、`e2e/parent.spec.ts`

**Interfaces:**
- Consumes: Task 48 の関数、Task 47 の `setQuestionHidden`・`setUnlockedUpTo`
- testid：
  - 学習状況：`status-<stationId>`
  - にがて：`weak-row`、`weak-hide-<hideableId>`
  - 問題：`q-line-select`、`q-station-select`、`available-count`、`hide-<questionId>`（チェック）
  - 駅の開放：`unlock-select-<lineId>`（`<select>`。値 0〜駅の数、0 は「開けない」）

- [ ] **Step 1: 失敗する e2e を書く**
  - `駅の開放で 開けた駅が ホームの路線で 開いている`：阪急で 5 を選ぶ → ホーム → 阪急 → 5 番目の駅に入れる
  - `問題で 出さないに した問題は 出せる問題の数が へる`：大山崎で 1 つ外す → `available-count` が 1 へる。保護者画面を出て入り直しても 残っている
  - `学習状況に 遊んだ駅の ★と 回数が出る`：大阪駅を 1 回遊んでから 入る → `status-jr-kyoto.osaka` に `1回`
- [ ] **Step 2: 失敗を確認** — Run: `npx playwright test e2e/parent.spec.ts` / Expected: FAIL
- [ ] **Step 3: 実装**
  - 学習状況は 路線ごとの表。
  - にがては 0 件なら「まだ ありません（3 回以上 答えた問題が 出ます）」と出す。
  - 自動で作る駅の「問題」は `templateExamples` の例題と正答率を表にする。ふくしゅう駅は「ほかの駅から まぜて出します」と出す。
- [ ] **Step 4: 通ることを確認** — Run: `npm test` と `npx playwright test` / Expected: PASS
- [ ] **Step 5: コミット** — `feat: parent status, weak list, questions and unlock tabs`

### Task 51: 特別路線の管理

**Files:**
- Modify: `src/screens/parent/CustomTab.tsx`、`e2e/parent.spec.ts`（または `e2e/custom.spec.ts` の作る手順を まねる）

**Interfaces:**
- Consumes: Task 47 の `updateCustomLine`・`deleteCustomLine`・`updateCustomQuestion`・`deleteCustomQuestion`、既存の `nameCustomStation`・`openMake`・`CUSTOM_COLORS`・`validateDraft`・`draftToQuestion`、Task 48 の `questionToDraft`
- testid：
  - 路線：`custom-name-<lineId>`、`custom-color-<lineId>-<i>`、`custom-solver-<lineId>-child|adult`、`custom-station-name-<lineId>-<n>`
  - 問題：`custom-q-edit-<id>`、`custom-q-delete-<id>`、編集の欄（`edit-text`・`edit-answer`・`edit-wrong-<i>`・`edit-explanation`・`edit-speak`）、`edit-save`
  - 消す・確認・作る：`custom-line-delete-<lineId>`、`confirm-yes`・`confirm-no`、`go-make`
- 問題の修正：
  - 同じ id・lineId・createdAt のまま `draftToQuestion` で作り直す。
  - 「読み上げ文」を入れたら `speakText` を付ける（第6段階で ここで足すと決めた）。
  - `validateDraft` の問題があれば 保存できない。
- 問題を消す確認の文：「消すと 後ろの問題が前に つめられます。5 問に足りない 最後の駅は なくなります」

- [ ] **Step 1: 失敗する e2e を書く**（保存データを seed して始める）
  - `路線の 名前と 色を 変えると ホームの ボタンが 変わる`
  - `問題を 直すと 遊ぶときに 直した文が出る`：5 問の路線で 1 問目の文を変える → その駅を遊ぶと 出る文の どれかが 新しい文
  - `問題を 消すと 駅が なくなる`：5 問の路線で 1 問消す（確認で はい）→ ホームの路線に 駅がない
  - `路線を 消すときに いいえ なら 残る`、`はい なら ホームから 消える`
- [ ] **Step 2: 失敗を確認** — Run: `npx playwright test e2e/parent.spec.ts` / Expected: FAIL
- [ ] **Step 3: 実装** — 特別路線が 0 本なら「まだ ありません」と `go-make`。
- [ ] **Step 4: 通ることを確認** — Run: `npm test` と `npx playwright test` / Expected: PASS
- [ ] **Step 5: コミット** — `feat: manage custom lines from parent screen`

### Task 52: 設定・バックアップ と 仕上げ

**Files:**
- Modify: `src/screens/parent/SettingsTab.tsx`、`e2e/parent.spec.ts`、`docs/handoff.md`、`docs/design.md`（7章の SaveData に `stationStats`）

**Interfaces:**
- Consumes: Task 47 の `setSettings`・`replaceSave`・`resetProgress`・`exportSave`・`importSave`・`backupFileName`
- testid：
  - 設定：`qps-3`・`qps-5`・`qps-7`、`setting-autospeak`、`setting-sound`
  - バックアップ：`export-button`、`import-input`、`import-error`、`import-confirm`
  - リセット：`reset-button`、`reset-confirm-1`、`reset-confirm-2`
- 書き出しの流れ：
  - `new File([exportSave(save)], backupFileName(new Date()), { type: 'application/json' })` を作る。
  - `navigator.canShare?.({ files: [file] })` なら `navigator.share({ files: [file] })` で開く。取り消し（AbortError）は 何もしない。
  - それ以外は `URL.createObjectURL` と `<a download>` で保存する。
- 地図の出典を 1 行出す（`public/maps/LICENSE.md` と同じ内容）。

- [ ] **Step 1: 失敗する e2e を書く**
  - `出題数を 3 に すると 駅の問題が 3 問`
  - `書き出して リセットして 読み込むと 元に戻る`
    - ★のあるセーブで始め、`page.waitForEvent('download')` で書き出す。
    - リセットを 2 回確認すると ホームの★が 0 になる。
    - 書き出した ファイルを `import-input` に入れ、`import-confirm` を押すと ★が元に戻る。
  - `こわれた ファイルを 読み込んでも データは 変わらない`：`'{'` を入れる → `import-error` が出て、★は そのまま
  - `リセットの 2 回目で やめると 何も 変わらない`
- [ ] **Step 2: 失敗を確認** — Run: `npx playwright test e2e/parent.spec.ts` / Expected: FAIL
- [ ] **Step 3: 実装**
- [ ] **Step 4: 全体の確認** — Run: `npx tsc -b`、`npx oxlint`、`npm test`、`npx playwright test --repeat-each 3`、`npm run build` / Expected: すべて通る（oxlint は既知の 1 件だけ）
- [ ] **Step 5: 目で見る**
  - 大きさ：iPad サイズ（1080×810）。
  - 見る所：入口の輪とパスコード、6 つのタブ、長い表のスクロール、編集の欄（キーボードで かくれないか）、確認の文。
  - ユーザーのセーブは 触る前に退避し、終わったら戻す。
- [ ] **Step 6: 引き継ぎを更新してコミット** — `docs: parent screen handoff`
