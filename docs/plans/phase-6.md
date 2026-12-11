# 第6段階：特別路線（もんだいを つくる） 実装計画

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 親子で特別路線を作り、問題を 5 問ためるごとに駅が 1 つでき、子どもが駅に名前をつけ、その駅を ほかの路線と同じように遊べるようにする。

**Architecture:** 特別路線は保存データ（`save.customLines`・`save.customQuestions`）から毎回 `Line` を組み立てる純粋関数（`buildCustomLines`）で作り、組み込みの路線とつないだ `allLines(save)` を すべての画面が使う。問題は `fixedQuestions` と特別路線の問題をまとめた `allQuestions(save)` から引く。作る画面は 1 つの画面（`MakeScreen`）の中で手順を進め、保存は reducer のアクション（ID と日時は画面が作って渡す。reducer は乱数も時計も使わない）。

**Tech Stack:** 既存のまま（ライブラリ追加なし）。文字入力は iPad 標準キーボード（`<input>`・`<textarea>`）、数の答えは既存の `NumberPad`。

**Spec:** `docs/design.md` 2-5（特別路線）、3章①④⑤（ホーム・リザルト・もんだいを つくる）、7章（`CustomLine`・`CustomQuestion`・駅 ID）。親計画 `docs/plan.md` の第6段階。

## Global Constraints

`docs/plan.md` の Global Constraints をすべて引き継ぐ。加えて：

- 特別路線の ID は `"custom-<ランダム 8 文字>"`、問題 ID は `"custom-q-<ランダム 8 文字>"`、駅 ID は `"<lineId>.<n>"`（n は 1 始まり）。一度決めたら変えない（★と学習記録のキー）。
- 駅 n には、その路線の問題を `createdAt` の順に並べた (n-1)×5+1〜n×5 番目が入る。5 問に満たない端数は駅にしない。
- 特別路線の駅は、できた時点で全部開いている（`isStationUnlocked` は対応済み）。出題数の設定が 7 問でも、駅に入っている 5 問だけを出す。
- えらぶ もんだい の答えは **2〜4 こ**（せいかい 1 つ ＋ まちがい 1〜3 つ）。出すときは順番をまぜる。かずの もんだい の答えは 0〜999 の整数（`NumberPad` と同じ 3 けた）。
- 駅の名前は子どもがつける。つけなければ「えき 1」「えき 2」…。
- おとなが とく線：★は電車コレクションにも新幹線の解放にも数えない（`totalStars` は対応済み）。リザルトは名前を出さず「★3！」などだけ。なかま・新幹線の演出は出ない。（2026-12-11 ユーザー判断：とく人は大人とは限らないので名前は出さない）
- 子ども側からは路線も問題も消せない・直せない（第7段階の保護者画面で行う）。
- 読み上げ文（`speakText`）は子どもの作る手順では聞かない（問題文をそのまま読む）。入れたいときは第7段階の保護者画面の問題の修正で足す。
- 子ども向けの文は ひらがな＋わかち書き。入力欄だけ文字選択を許す（`index.css` の `user-select: none` を `input, textarea` では `text` に戻す）。

## Review Focus

1. **空の問題・空白だけの答え・同じ答えが 2 つ・せいかいを選んでいない** → 「ほぞん」を押せない。→ Task 38 のテスト `validateDraft は 足りない ところを 返す`
2. **路線のない問題が保存に残っている**（古いセーブ・第7段階で路線を消したあと）→ 無視して落ちない。→ Task 38 のテスト `路線が ない 問題は 駅に ならない`
3. **駅の名前が空白だけ・路線より駅の名前が多い／少ない** → 空白は「えき n」、余った名前は使わない。→ Task 38 のテスト `駅の名前が なければ えき n`
4. **出題数 7 問の設定で特別路線の駅を遊ぶ** → 5 問で終わり、★は 5 問の正答率。→ Task 41 の e2e `出題数 7 でも 特別路線の駅は 5 問`
5. **おとなが とく線で★をとる** → ★の合計・なかま・新幹線は変わらず、リザルトに演出も名前も出ない。→ Task 38 のテスト `おとなが とく線の★は 合計に 入らない`、Task 41 の e2e `おとなが とく線の リザルトは ★だけ`

---

### Task 38: 特別路線のロジック

**Files:**
- Create: `src/domain/customLines.ts`、`src/domain/customLines.test.ts`
- Modify: `src/state/reducer.ts`（アクション 3 つ、Screen に `{ name: 'make' }`）、`src/state/reducer.test.ts`

**Interfaces:**
- Consumes: `builtInLines`（`src/data/areas/kansai.ts`）、`fixedQuestions`（`src/data/questions`）、型 `CustomLine`・`CustomQuestion`・`Line`・`Question`・`SaveData`
- Produces:
  - `STATION_SIZE = 5`
  - `CUSTOM_COLORS: readonly string[]`（`#E4007F` `#00A0E9` `#8FC31F` `#F39800` `#9B59B6` `#7F5539`。組み込みの路線色と重ならない 6 色）
  - `makeId(prefix: 'custom-' | 'custom-q-', rand?: () => number): string`（prefix ＋ 0-9a-z の 8 文字）
  - `buildCustomLines(save: SaveData): Line[]`：`customLines` の順。`kind 'custom'`、`subject 'custom'`、`nameKana` は `name` と同じ、`solver`・`color` はそのまま。駅は `{ stationId: '<lineId>.<n>', name, nameKana: name, topic: '', source: { kind: 'list', questionIds } }`
  - `allLines(save: SaveData): readonly Line[]`（`[...builtInLines, ...buildCustomLines(save)]`）
  - `allQuestions(save: SaveData): Readonly<Record<string, Question>>`（`fixedQuestions` ＋ 特別路線の問題。`lineId`・`createdAt` は外す）
  - `questionsUntilNextStation(save: SaveData, lineId: string): number`（1〜5。あと何問で次の駅ができるか）
  - `type Draft = { kind: 'choice'; text: string; answer: string; wrongs: string[]; explanation: string } | { kind: 'number'; text: string; answer: string; explanation: string }`
  - `type DraftProblem = 'text' | 'answer' | 'wrongs' | 'same'`
  - `validateDraft(d: Draft): DraftProblem[]`（前後の空白は除いて見る。空なら `[]`＝ほぞん できる）
  - `draftToQuestion(d: Draft, id: string, lineId: string, at: string): CustomQuestion`（choice は `choices = [answer, ...wrongs]`（空の wrongs は除く）、number は `answer: Number(d.answer)`。`explanation` は空なら付けない）
  - reducer：`{ type: 'openMake' }`（screen `make`）、`{ type: 'addCustomLine'; line: CustomLine }`、`{ type: 'addCustomQuestion'; question: CustomQuestion }`、`{ type: 'nameCustomStation'; lineId: string; n: number; name: string }`（`stationNames[n-1]` に入れる。間が空いていれば `''` でうめる）

- [ ] **Step 1: 失敗するテストを書く**（customLines.test.ts。`createInitialSaveForTest` に路線と問題を足した save を使う）
  - `問題 5 問ごとに 駅が 1 つ できる`：4 問 → 駅 0、5 問 → 駅 1（ID `custom-abc.1`、questionIds は createdAt 順の 5 つ）、12 問 → 駅 2
  - `駅には createdAt の順で 入る`：保存の並びと createdAt の順が ちがっても、古い 5 問が駅 1
  - `駅の名前が なければ えき n`：stationNames `['こうえん', '  ']`、問題 15 問 → 「こうえん」「えき 2」「えき 3」。名前が 3 つで駅が 1 つなら 駅は 1 つ
  - `路線が ない 問題は 駅に ならない`：lineId `custom-gone` の問題 5 問 → `buildCustomLines` は `[]`、`allQuestions` には入っても落ちない
  - `questionsUntilNextStation`：0 問 → 5、3 問 → 2、5 問 → 5
  - `おとなが とく線の★は 合計に 入らない`：solver adult の駅 1 に ★3 → `totalStars(save, allLines(save))` は 0、child なら 3
  - `出題数 7 でも 特別路線の駅は 5 問`：`buildQuiz(駅1, { save: questionsPerStation 7, questions: allQuestions(save), lines: allLines(save) … })` の長さが 5
  - `validateDraft は 足りない ところを 返す`：text `'  '` → `['text']`、choice で answer 空 → `['answer']`、wrongs が全部空 → `['wrongs']`、answer と wrongs に同じ字（空白ちがい含む）→ `['same']`、number で answer `'abc'`・`'1000'`・`''` → `['answer']`、`'007'` → `[]`
  - `draftToQuestion`：choice の wrongs `['いぬ', '', 'ねこ']` → choices `['…せいかい', 'いぬ', 'ねこ']`、number `'007'` → answer 7、explanation 空なら キーなし
  - `makeId は prefix と 8 文字`：`/^custom-[0-9a-z]{8}$/`、`rand` を固定すると同じ ID
  - reducer.test.ts：`addCustomLine は 路線を足す`、`addCustomQuestion は 問題を足す`、`nameCustomStation は 駅の名前を入れる`（n=3 で stationNames が空なら `['', '', 'なまえ']`）、`openMake で make 画面`
- [ ] **Step 2: 失敗を確認** — Run: `npx vitest run src/domain/customLines.test.ts src/state/reducer.test.ts` / Expected: FAIL（`customLines` がない）
- [ ] **Step 3: 実装** — 上の Interfaces どおり。保存の形（`SaveData`）は変えない。
- [ ] **Step 4: 通ることを確認** — Run: `npm test` / Expected: PASS
- [ ] **Step 5: コミット** — `feat: build custom lines from saved questions`

### Task 39: 特別路線を ほかの路線と同じに遊べる

**Files:**
- Modify: `src/screens/HomeScreen.tsx`、`LineScreen.tsx`、`QuizScreen.tsx`、`ResultScreen.tsx`、`CollectionScreen.tsx`（`builtInLines` → `allLines(state.save)`、`fixedQuestions` → `allQuestions(state.save)`）、`src/domain/quiz.ts`（choice の順番まぜ）、`src/domain/quiz.test.ts`
- Test: `e2e/custom.spec.ts`（新規。この Task では seed した save で遊ぶ 2 本）

**Interfaces:**
- Consumes: `allLines`・`allQuestions`・`questionsUntilNextStation`（Task 38）
- Produces:
  - ホーム：路線図の下に 特別路線のボタン（`data-testid="custom-line-<lineId>"`、路線の色の帯 ＋「🏠 <name>」、まだ駅がなくても出す）と「🛠 もんだいを つくる」（`data-testid="make-button"`、`openMake`）。路線図の最大幅は 2 段ぶん低く（`calc((100dvh - 360px) * 1000 / 560)`）
  - 路線画面：特別路線では「あと N もんで えきが できるよ」（`data-testid="next-station-hint"`）を出す。駅が 0 なら その文だけ
  - リザルト：路線の `solver` が `adult` なら なかま・新幹線の演出を作らない（`unlocks` を空に）。題は ほかと同じ（名前は出さない）
  - 出題：特別路線の choice は 出すたびに choices の順をまぜる（`buildQuiz` の list の駅で、`question.id` が `custom-q-` で始まる choice だけ `shuffle`。組み込みの問題の並びは今のまま）

- [ ] **Step 1: 失敗するテストを書く**
  - quiz.test.ts：`特別路線の えらぶ もんだいは 答えの順を まぜる`（choices `['あ','い','う']` の問題 5 問の駅で、seed 1〜20 のどれかで 先頭が `'あ'` 以外になり、どの回も 中身の集合は同じ）
  - e2e/custom.spec.ts（`flow.spec.ts` の `baseSave`・`seed` と同じ作り）：`seed した 特別路線の駅を 遊べる`（child 路線・問題 5 問・stationNames `['こうえん']` → ホームの `custom-line-…` → 駅「こうえん」→ 5 問 正解 → ★3、ホームの ★の合計が 3 増える）、`問題が 3 問の 特別路線は あと 2 もん`（路線画面に「あと 2 もんで」）
- [ ] **Step 2: 失敗を確認** — Run: `npx vitest run src/domain/quiz.test.ts` と `npx playwright test e2e/custom.spec.ts` / Expected: FAIL
- [ ] **Step 3: 実装** — 上の Produces どおり。`RouteMap` と `vehicleStationIds` は組み込みの路線のまま（特別路線は路線図に描かない）。
- [ ] **Step 4: 通ることを確認** — Run: `npm test` と `npx playwright test` / Expected: PASS（今までの e2e も）
- [ ] **Step 5: コミット** — `feat: play custom lines from home`

### Task 40: もんだいを つくる 画面

**Files:**
- Create: `src/screens/MakeScreen.tsx`
- Modify: `src/App.tsx`（`make` の画面）、`src/index.css`（`input, textarea { user-select: text; -webkit-user-select: text }`）
- Test: `e2e/custom.spec.ts`

**Interfaces:**
- Consumes: Task 38 の `makeId`・`CUSTOM_COLORS`・`validateDraft`・`draftToQuestion`・`questionsUntilNextStation`・`STATION_SIZE` とアクション、`NumberPad`
- Produces（画面の手順。`useState` で持つ。`data-testid` は e2e が使う）：
  1. **ろせん**：特別路線のボタン（`make-line-<lineId>`）と「＋ あたらしい ろせん」（`make-new-line`）。新しい路線は なまえ（`line-name-input`、空なら つくれない）・いろ（`color-<i>`、6 色、はじめは 0）・だれが とく？（`solver-child`「こどもが とく」／`solver-adult`「おとなが とく」、はじめは child）→「つくる」（`line-create`）
  2. **かたち**：「えらぶ もんだい」（`kind-choice`）／「かずの もんだい」（`kind-number`）
  3. **もんだいぶん**：`<textarea data-testid="text-input">`
  4. **こたえ**：choice は せいかい（`answer-input`、⭕ 付きの欄）と まちがい 3 欄（`wrong-input-0..2`、「なくても いいよ」）。number は `NumberPad` で せいかいの数を入れる（入れた数を大きく表示）
  5. **せつめい**（`explanation-input`、「なくても いいよ」）→「ほぞん」（`save-question`。`validateDraft` が空でなければ押せず、足りない欄の下に ひとこと：text「もんだいを かいてね」、answer「こたえを かいてね」、wrongs「まちがいを 1つ かいてね」、same「おなじ こたえが あるよ」）
  6. ほぞん後：この問題で駅ができたら（`questionsUntilNextStation` が保存前 1）「あたらしい えきが できた！ なまえを つけよう」（`station-name-input`・`station-name-save`。空のまま「あとで」（`station-name-skip`）も できる）。そのあと「もう 1もん つくる」（`make-more`、手順 2 へ。路線はそのまま）と「ホームへ」。駅ができなかったときは「あと N もんで えきが できるよ」
  - どの手順にも「◀ もどる」（1 つ前へ）と「ホームへ」。ID は `makeId`、日時は `new Date().toISOString()` を画面で作ってアクションに渡す

- [ ] **Step 1: 失敗する e2e を書く**（e2e/custom.spec.ts）
  - `路線を作って 5 問つくると 駅ができて 名前をつけられる`：make-button → 新しい路線「おうち線」→ えらぶ もんだい 3 問（まちがい 1 つだけの 2 択を 1 問ふくむ）・かずの もんだい 2 問 → 5 問目のあとに 駅の名前「こうえん」→ ホーム → 「🏠 おうち線」→ 駅「こうえん」を 5 問 遊べる
  - `たりない ところが あると ほぞん できない`：もんだいぶん 空で `save-question` が disabled、同じ答えで「おなじ こたえが あるよ」
  - `4 問目までは あと N もん`：3 問 つくると「あと 2 もんで えきが できるよ」
- [ ] **Step 2: 失敗を確認** — Run: `npx playwright test e2e/custom.spec.ts` / Expected: FAIL（make 画面がない）
- [ ] **Step 3: 実装** — 上の Produces どおり。入力欄は 大きな字（`text-3xl`）・大きな枠。キーボードで画面が隠れても「ほぞん」に届くよう、手順ごとに 1 画面にする。
- [ ] **Step 4: 通ることを確認** — Run: `npm test` と `npx playwright test` / Expected: PASS
- [ ] **Step 5: コミット** — `feat: let the child make questions and name new stations`

### Task 41: 仕上げと確認

**Files:**
- Test: `e2e/custom.spec.ts`
- Modify: `docs/handoff.md`、`docs/design.md`（2-5 と 3章④ に 2026-12-11 の決定：えらぶ もんだい は 2〜4 こ、リザルトに名前を出さない）

- [ ] **Step 1: 失敗する e2e を書く（または 先の Task で通っていれば 追加のみ）**
  - `出題数 7 でも 特別路線の駅は 5 問`（seed で `questionsPerStation: 7`、進み具合バーの駅が 5、5 問で リザルト）
  - `おとなが とく線の リザルトは ★だけ`（adult 路線の駅を 5 問 正解 → `unlock-card` が出ない、ホームの ★の合計は変わらない）
- [ ] **Step 2: 走らせる** — Run: `npx playwright test e2e/custom.spec.ts` / Expected: PASS（落ちたら直してから）
- [ ] **Step 3: 全体の確認** — Run: `npx tsc -b`、`npx oxlint`、`npm test`、`npx playwright test --repeat-each 3`、`npm run build` / Expected: すべて通る（oxlint は既知の AppState.tsx の 1 件だけ）
- [ ] **Step 4: 目で見る** — ブラウザの iPad サイズ（1080×810）で：ホームの特別路線ボタンと もんだいを つくる、作る手順 1〜6、2 択の問題の出方、特別路線の路線画面とリザルト。ユーザーのセーブは触る前に退避し、終わったら戻す
- [ ] **Step 5: 引き継ぎと設計書を更新してコミット** — `docs: record phase 6 decisions and update handoff`
