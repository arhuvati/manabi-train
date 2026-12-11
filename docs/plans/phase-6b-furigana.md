# 第6.5段階：ふりがな（問題を 漢字まじり＋ふりがな に） 実装計画

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 組み込みの問題文・説明・うんちく・言葉の選択肢を、図鑑と同じ漢字まじりの書き方にし、すべての漢字の上に ふりがなを出す。読み上げは ふりがなの読みを使う。

**Architecture:** 文の中に `{漢字|よみ}` の記法で読みを書く。記法を読む小さな関数群（`src/domain/ruby.ts`）を 1 か所に置き、画面は `RubyText` 部品で `<ruby>` に、読み上げは「読み」だけの文に、文字数の計算は「漢字の面」の文にする。正誤の比較・記録のキーは 記法の入った文字列のまま（変えない）。データの書き直しは 出どころ（地図・文章題・新幹線と こくご の固定問題）ごとに分け、それぞれ「記法の外に漢字が残っていない」テストで守る。

**Tech Stack:** 既存のまま（辞書・ライブラリなし。HTML の `<ruby>`/`<rt>`）。

**Spec:** `docs/specs/2026-12-11-furigana-design.md`（2026-12-11 ユーザー決定：A 案＝図鑑と同じ書き方・すべての漢字に ふりがな、カタカナは そのまま、作り方は 1 案＝データに読みを書く）。

## Global Constraints

`docs/plan.md` の Global Constraints をすべて引き継ぐ。加えて：

- 記法は `{漢字|よみ}`。よみは ひらがなと長音「ー」だけ。土台（漢字の側）には 漢字が 1 字以上ある。入れ子・空の よみは不可。
- 対象の文では、記法の外に漢字を書かない（すべての漢字に ふりがな）。カタカナ・数字・絵文字・わかち書きの空白は そのまま。
- 対象外：こくごの生成器（`kana-to-katakana`・`katakana-word`・`kanji-reading`・`kanji-word`）の問題すべて、ボタンや案内の文字、特別路線の問題、駅名・路線名（すでに よみの欄がある）、地図の上の県名ラベル（SVG）。
- 問題 ID・テンプレート ID・`prefId` などの記録のキーは変えない（★・苦手の記録が続くように）。文の意味は変えない。
- 書き直しのとき、今ある「いわてけん（岩手県）」のような かっこ書きは `{岩手県|いわてけん}` にする（かっこは残さない）。

## Review Focus

1. **こくごの かんじの よみ・かんじの ことば に ふりがなが付いて 答えが見える** → こくごの生成器の問題には 記法が入らない。→ Task 46 のテスト `こくごの 字の 問題には ふりがなが 入らない`
2. **記法がそのまま画面や読み上げに出る**（`{`・`|` が見える・読み上げが「かっこ」と読む）→ 画面は ruby、読み上げは読みだけ。→ Task 42 のテスト `questionSpeech・feedbackSpeech に 記法が 残らない`、Task 46 の e2e `問題文に 記法の 文字が 出ない`
3. **書き直しの抜け・記法の書きまちがい**（閉じ忘れ・よみが空・よみに漢字）→ すべての対象の問題で `isValidRuby` かつ `hasBareKanji` が false。→ Task 43〜45 の各テストと Task 46 の `どの駅の 問題も ふりがなが そろっている`
4. **記法のぶん文字数が増えて 字の大きさの判定が変わる**（問題文・選択肢がはみ出す）→ 文字数は 漢字の面（`rubyPlain`）で数える。→ Task 42 のテスト `文字の大きさは 漢字の面の 長さで きめる`、Task 46 の目視（県名の 4 択・長い うんちく）
5. **答えの比較・苦手の記録がずれる**（選択肢と答えの記法が ちがう、sameKey が変わる）→ 選択肢と answer は同じ関数で作り、文字列のまま比べる。→ Task 43 のテスト `かげ あての 答えは 選択肢の どれかと 同じ 文字列`

---

### Task 42: ふりがなの しくみ と 表示

**Files:**
- Create: `src/domain/ruby.ts`、`src/domain/ruby.test.ts`、`src/components/RubyText.tsx`、`src/screens/quizText.ts`、`src/screens/quizText.test.ts`
- Modify: `src/audio/speech.ts`（読み上げは読み）、`src/audio/speech.test.ts`、`src/screens/QuizScreen.tsx`（問題文・説明・正解の ひとこと・「こたえは …」を `RubyText`、文字数は `rubyPlain`）、`src/components/ChoiceQuestion.tsx` と `ShapeChoiceQuestion.tsx`（選択肢を `RubyText`、長さは `rubyPlain`）、`src/index.css`（`rt` の大きさ・行の高さ）

**Interfaces:**
- Produces（`src/domain/ruby.ts`）：
  - `type RubySeg = { text: string; ruby?: string }`
  - `parseRuby(s: string): RubySeg[]`（記法でない部分は `{ text }`。壊れた記法は そのまま文字として返す）
  - `rubyPlain(s: string): string`（漢字の面だけ：`{岩手県|いわてけん}へ` → `岩手県へ`）
  - `rubyReading(s: string): string`（読みだけ：→ `いわてけんへ`）
  - `ruby(base: string, reading: string): string`（土台に漢字があれば `{base|reading}`、なければ base のまま。データ表の 名前＋よみ から作るとき用）
  - `hasBareKanji(s: string): boolean`（記法の外に漢字があるか）
  - `isValidRuby(s: string): boolean`（`{` と `}` が対になり、どの記法も「土台に漢字・よみは ひらがな と ー だけ・空でない・入れ子なし」）
  - `RubyText(props: { text: string; className?: string })`：`<ruby>{text}<rt>{ruby}</rt></ruby>` を並べる。記法のない文は今と同じ表示
  - `textSizeFor(q: Question): string`（`src/screens/quizText.ts`。今 `QuizScreen.tsx` にある判定を移し、長さは `rubyPlain(q.text)` で数える）
- Consumes: なし（下の Task はこれを使う）

- [ ] **Step 1: 失敗するテストを書く**
  - ruby.test.ts：
    - `parseRuby`：`'{岩手県|いわてけん}へ {出動|しゅつどう}！'` → `[{text:'岩手県',ruby:'いわてけん'},{text:'へ '},{text:'出動',ruby:'しゅつどう'},{text:'！'}]`、記法なし `'3 + 4 = ?'` → `[{text:'3 + 4 = ?'}]`、壊れた `'{岩手県|いわて'` → `[{text:'{岩手県|いわて'}]`
    - `rubyPlain`・`rubyReading`：上の文 → `'岩手県へ 出動！'`・`'いわてけんへ しゅつどう！'`
    - `ruby`：`ruby('岩手県','いわてけん')` → `'{岩手県|いわてけん}'`、`ruby('さいたま','さいたま')` → `'さいたま'`
    - `hasBareKanji`：`'{電車|でんしゃ}に のる'` → false、`'電車に のる'` → true、`'パトカー 3だい'` → false
    - `isValidRuby`：正しい文 → true、`'{電車|}'`・`'{電車|でん車}'`・`'{でんしゃ|でんしゃ}'`・`'{電車|でんしゃ'`・`'{{電|でん}車|しゃ}'` → false
  - speech.test.ts：`questionSpeech・feedbackSpeech に 記法が 残らない`（text `'{岩手県|いわてけん}へ {出動|しゅつどう}！'` → `'いわてけんへ しゅつどう！'`、explanation に記法があっても 読みだけ。`speakText` があれば今までどおり それを読む）
  - quizText.test.ts：`文字の大きさは 漢字の面の 長さで きめる`（`textSizeFor({ text: '{東京都|とうきょうと}は どこ？' })` は 漢字の面 8 字なので 14 字以下の `text-6xl`。地図の問題は今どおり `text-3xl`）。ChoiceQuestion の長さも `rubyPlain` で数える
- [ ] **Step 2: 失敗を確認** — Run: `npx vitest run src/domain/ruby.test.ts src/audio/speech.test.ts src/screens/quizText.test.ts` / Expected: FAIL
- [ ] **Step 3: 実装** — 上の Interfaces どおり。`rt` は 漢字の 0.45 倍、問題文の `leading` は ふりがなが重ならない高さ（`leading-[1.9]` 目安）。`cleanForSpeech` は記法を読みに直してから今の処理（絵文字・かっこ を除く）をする。
- [ ] **Step 4: 通ることを確認** — Run: `npm test` と `npx playwright test` / Expected: PASS（まだ記法のある問題はないので 見た目は変わらない）
- [ ] **Step 5: コミット** — `feat: render furigana from {kanji|reading} markup`

### Task 43: 地図の問題（県・地方・出動・かげ あて）

**Files:**
- Modify: `src/data/prefectures.ts`（47 県の hint・trivia、8 地方の trivia を漢字まじり＋記法に。`mapTargetLabel` は `ruby(name, kana)` を返す）、`src/data/vehicles.ts`（`call`・`done` を漢字まじり＋記法に）、`src/generators/map.ts`（県名・地方名は `ruby(name, kana)`、説明は `{岩手県|いわてけん}は {東北地方|とうほくちほう}に あるよ。…`、かげ あての選択肢と answer も `ruby(name, kana)`）
- Test: `src/generators/map.test.ts`、`src/data/prefectures.test.ts`（なければ作る）

**Interfaces:**
- Consumes: `ruby`・`hasBareKanji`・`isValidRuby`・`rubyReading`（Task 42）
- Produces: 地図の問題の `text`・`speakText`・`explanation`・`successText`・（かげ あての）`choices`/`answer` が記法つき。`speakText` は `rubyReading` で作る（絵文字なし）

- [ ] **Step 1: 失敗するテストを書く**
  - `県と地方の 文は ぜんぶ ふりがな つき`：47 県の hint・trivia、8 地方の trivia、`mapTargetLabel` のすべてで `isValidRuby` が true・`hasBareKanji` が false、`rubyReading(hint)` は 今の hint と同じ読み（空白を除いて比べる。意味を変えていない確認）
  - `出動の 文は ぜんぶ ふりがな つき`：`map-region`・`map-pref`（どの vehicle でも）・`map-shape` を seed 1〜200 で作り、`text`・`explanation`・`successText`・`choices` が `isValidRuby` かつ `!hasBareKanji`
  - `かげ あての 答えは 選択肢の どれかと 同じ 文字列`（seed 1〜200）
  - 今ある map.test.ts の「説明に 県名が入る」などの期待は `rubyPlain`／`rubyReading` で比べるように直す
- [ ] **Step 2: 失敗を確認** — Run: `npx vitest run src/generators/map.test.ts src/data/prefectures.test.ts` / Expected: FAIL
- [ ] **Step 3: 書き直す** — 例：hint `'りんごが たくさん とれる'` → `'りんごが たくさん とれる'`（漢字がなければ そのまま）、trivia `'おおみそかに おにの すがたの「なまはげ」が いえを まわるよ。しんかんせん こまちが いく けん'` → `'{大晦日|おおみそか}に {鬼|おに}の {姿|すがた}の「なまはげ」が {家|いえ}を まわるよ。{新幹線|しんかんせん} こまちが いく {県|けん}'`。call `かじだ！ ${p}へ しゅつどう！` → `{火事|かじ}だ！ ${p}へ {出動|しゅつどう}！`
- [ ] **Step 4: 通ることを確認** — Run: `npm test` と `npx playwright test` / Expected: PASS
- [ ] **Step 5: コミット** — `feat: furigana for map questions and prefecture trivia`

### Task 44: さんすうの 文章題

**Files:**
- Modify: `src/generators/storyTemplates.ts`（すべてのテンプレートの文。助数詞は `hon`・`hiki` などが `3{本|ぼん}` を返す）
- Test: `src/generators/story.test.ts`

**Interfaces:**
- Consumes: Task 42 の関数
- Produces: 文章題の `text` が記法つき。テンプレート ID・答えの計算は変えない。`speakText` を持つテンプレートは `rubyReading` と同じ読みにそろえる

- [ ] **Step 1: 失敗するテストを書く**
  - `文章題は ぜんぶ ふりがな つき`：すべてのテンプレートを seed 1〜100 で作り、`text` が `isValidRuby` かつ `!hasBareKanji`
  - `助数詞の 読みは 数で かわる`：`hon(3)` → `'3{本|ぼん}'`、`hon(6)` → `'6{本|ぽん}'`、`hon(2)` → `'2{本|ほん}'`、`hiki(3)` → `'3{匹|びき}'`（`hon`・`hiki` を export してテスト）
  - 今ある story.test.ts の文の期待は `rubyReading` で比べる
- [ ] **Step 2: 失敗を確認** — Run: `npx vitest run src/generators/story.test.ts` / Expected: FAIL
- [ ] **Step 3: 書き直す** — 例：`でんしゃに ${a}にん のっています。えきで ${b}にん おりて、${c}にん のりました。いま なんにん？` → `{電車|でんしゃ}に ${a}{人|にん} {乗|の}っています。{駅|えき}で ${b}{人|にん} {降|お}りて、${c}{人|にん} {乗|の}りました。{今|いま} {何人|なんにん}？`
- [ ] **Step 4: 通ることを確認** — Run: `npm test` と `npx playwright test` / Expected: PASS
- [ ] **Step 5: コミット** — `feat: furigana for math story problems`

### Task 45: 新幹線クイズと こくごの 固定問題（はんたい・なかま）

**Files:**
- Modify: `src/data/questions/shinkansen.ts`（16 問の文・選択肢・説明。地図の問題の `speakText` は `rubyReading`）、`src/data/questions/japanese.ts`（はんたい・なかま の問題文・ことば・選択肢を漢字まじり＋記法に。漢字のない ことば（ひらがなで書く ことば）は そのまま）
- Test: `src/data/questions/shinkansen.test.ts`、`src/data/questions/japanese.test.ts`

**Interfaces:**
- Consumes: Task 42 の関数
- Produces: 問題 ID は変えない。choice の `answer` は `choices` のどれかと同じ文字列のまま

- [ ] **Step 1: 失敗するテストを書く**
  - `新幹線クイズは ぜんぶ ふりがな つき`・`はんたい・なかまは ぜんぶ ふりがな つき`：`text`・`choices`・`answer`・`explanation` が `isValidRuby` かつ `!hasBareKanji`、`answer` は `choices` に入っている、ID は今の一覧と同じ
- [ ] **Step 2: 失敗を確認** — Run: `npx vitest run src/data/questions` / Expected: FAIL
- [ ] **Step 3: 書き直す** — 例：はんたい `おおきい|ちいさい|ながい,あかるい,はやい` → `{大|おお}きい|{小|ちい}さい|{長|なが}い,{明|あか}るい,{速|はや}い`（はやい は「速い」にそろえる）
- [ ] **Step 4: 通ることを確認** — Run: `npm test` と `npx playwright test` / Expected: PASS
- [ ] **Step 5: コミット** — `feat: furigana for shinkansen quiz and opposite/group words`

### Task 46: 全体の確認・読みの一覧・引き継ぎ

**Files:**
- Create: `src/data/furigana.test.ts`、`docs/specs/furigana-readings.md`
- Test: `e2e/flow.spec.ts`（1 本追加）
- Modify: `docs/handoff.md`

- [ ] **Step 1: 全体のテストを書く**（furigana.test.ts）
  - `どの駅の 問題も ふりがなが そろっている`：`builtInLines` のすべての駅（こくごの字の生成器だけの駅を除く）で `buildQuiz` を seed 1〜30 で作り、`text`・`explanation`・`successText`・choice の `choices` が `isValidRuby` かつ `!hasBareKanji`
  - `こくごの 字の 問題には ふりがなが 入らない`：`kana-to-katakana`・`katakana-word`・`kanji-reading`・`kanji-word` で作った問題の `text`・`choices`・`answer` に `{` が入らない
  - e2e：`問題文に 記法の 文字が 出ない`（大阪空港と 長岡京の駅で 問題文・説明に `{`・`|` が出ず、`ruby` 要素がある）
- [ ] **Step 2: 走らせる** — Run: `npm test` と `npx playwright test` / Expected: PASS（落ちたら抜けた文を直す）
- [ ] **Step 3: 読みの一覧を作る** — 使っている `{漢字|よみ}` を重複なしで 書きだした `docs/specs/furigana-readings.md`（一度きりのスクリプトを scratchpad で動かす）。まぎらわしい読み（何・上手・一日 など、2 通り以上ある読み）は先頭に まとめる
- [ ] **Step 4: 全体の確認** — Run: `npx tsc -b`、`npx oxlint`、`npm test`、`npx playwright test --repeat-each 3`、`npm run build` / Expected: すべて通る（oxlint は既知の 1 件だけ）
- [ ] **Step 5: 目で見る** — iPad サイズ（1080×810）で：地図の出動の問題と うんちく、かげ あての 4 択（県名の ふりがな）、文章題、新幹線クイズ、はんたい。ふりがなが読める大きさで、ボタンから はみ出さないこと。ユーザーのセーブは触る前に退避し、終わったら戻す
- [ ] **Step 6: 引き継ぎを更新してコミット** — `docs: furigana readings list and handoff`
