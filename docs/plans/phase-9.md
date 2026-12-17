# 第9段階：好きな ものの 話を 今の 駅に まぜる 実装計画

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** さんすう・こくご・ちずの 今の 駅の 問題に、子どもの 好きな もの（新幹線・電車・はたらく くるま・サッカー・野球・恐竜・虫）の 話を まぜる。

**Architecture:**
- テーマの 表と 選び方は、新しい `src/generators/themes.ts` に まとめる。
- 計算だけの 駅と 都道府県の 駅は、ルールに `themed: true` を つけた ときだけ、3 問に 1 問くらい 話に する。今の 単体テストは そのまま 通る。
- 文章題・ことば・固定問題は、表に 足すだけ。今の ID・キーは 変えない。足すのは 末尾だけ。
- 同じ テーマが 続かない ように する。`Generated.theme` を `buildQuiz` が 見て、引き直す。

**Tech Stack:** 既存の まま（React 19・TypeScript・Vitest・Playwright）。新しい 依存は 足さない。

**Spec:** `docs/specs/2026-12-17-interest-theme-design.md`。

## Global Constraints

- `docs/plan.md` と `docs/plans/phase-8.md` の Global Constraints を すべて 引き継ぐ。とくに 公開物に 続柄・年齢・住まい・好きな 番組や 商品の 名前を 入れない。キャラクター名は 使わない。
- 今の 問題の ID・templateId・`kata`・`word` は 変えない。固定問題（はんたい・なかま）は 末尾に だけ 足す（ID が 並び順で 決まるため）。
- 子ども向けの 文の 漢字には `{漢字|よみ}` で ふりがなを つける。ただし こくごの 字の 問題（カタカナの ことば・かんじの ことば）には つけない。答えに なる ことばだから。
- Ruling（設計からの 変更）：設計には「学年より 上の 字も ふりがな つき」と 書いた。けれど、かんじの ことばの 駅は 読みを 当てる 問題なので、問題には ふりがなを つけない。読みは 答えた あとの 解説で 出る（今の 仕組みの まま）。
- 数え方は、どの 数でも 読みが 正しい ものだけを 使う。`hon()`・`hiki()`、または 読みが 変わらない 台・回・個・点。**人は 使わない**（1 人・2 人・4 人で 読みが 変わるため）。
- 割合は `THEMED_RATE = 1 / 3`。テーマの 重みは 電車（train）が 2、ほかは 1。
- 新幹線の 事実（両数・止まる 県）は、書く 前に JR 各社の 公式の 情報で 確かめる。表と 違えば 表を 直して、台帳に Ruling を 書く。
- push の 前に `npm run check:public` を 通す。

## Review Focus

1. 話に した 計算の 答えが、話の 中の 数と 合わない（たす・ひくを 取り違えた など）。→ Task 1 の テストで、文の 中の 数から 答えを 計算しなおす。
2. 数え方の 読みが おかしい（例：「4{人|にん}」を「よんにん」と 読み上げる）。→ Task 1 の テストで、話の 文に `{人|にん}` が 出ない ことを 確かめる。
3. 都道府県の 駅で、新幹線が 止まらない 県に 新幹線で 行く 問題が 出る。→ Task 4 の テストで、表の 県だけに 出る ことを 確かめる。表の 中身は 公式の 情報で 確かめる。
4. 1 回の 中で 同じ テーマが 続く。→ Task 2 の テストで、テーマ付きの 駅を 300 回 作って 確かめる。
5. 足した 固定問題で、今までの 問題の ID と 中身が ずれる。→ 今ある `fixedBefore.fixture.ts` の テストが 守る。Task 3 で 通る ことを 確かめる。

---

### Task 57: テーマの 表と、計算だけの 駅の 話

**Files:**
- Create: `src/generators/themes.ts`、`src/generators/themes.test.ts`
- Modify: `src/domain/types.ts`、`src/generators/arithmetic.ts`、`src/generators/arithmetic.test.ts`

**Interfaces:**
- Produces（`src/domain/types.ts`）:
  - `export type Theme = 'train' | 'work' | 'soccer' | 'baseball' | 'dino' | 'bug'`
  - `Generated` に `theme?: Theme` を 足す。
  - ルール `add`・`sub`・`missing`・`sequence`・`map-pref` に `themed?: boolean` を 足す。
- Produces（`src/generators/themes.ts`）:
  - `export const THEMED_RATE = 1 / 3`
  - `export const THEME_WEIGHTS: Record<Theme, number>`：train 2、ほかは 1。
  - `export function pickTheme(rng: Rng): Theme`：重みつきで 選ぶ。
  - `export type ThemeWords` と `export const themeWords: Record<Theme, ThemeWords>`。中身は 下の とおり。それぞれ ふりがな つきの 文を 返す。
    - `emoji`
    - `have(n: number | null)`：「駅に 新幹線が 3 本 止まって いるよ。」。null なら「何本か」。
    - `gain(n: number | null)`：増える 文。
    - `lose(n: number | null)`：減る 文。
    - `count(n: number)`：数え方つきの 数。
    - `ask`：「{何本|なんぼん}」など。
    - `askGain`：増えた 数を きく 文。
    - `askLose`：減った 数を きく 文。
    - `seqLabel`：かずの ならびの 前に つける 文。例：「🦖 {恐竜|きょうりゅう}の {足|あし}あとを かぞえよう」
  - テーマごとの 中身（文は 作る 人に まかせる）：
    - train：新幹線と 本
    - work：消防車と 台
    - soccer：ボールと 個、または シュートと 回
    - baseball：バットの 素振りと 回
    - dino：恐竜の たまご・化石と 個
    - bug：カブトムシと `hiki()`
- 文の 組み立て（`arithmetic.ts`）。`themed` が true で、`rng() < THEMED_RATE` の ときだけ 話に する。
  - add：`have(a) + gain(b) + {全部|ぜんぶ}で ${ask}？`
  - sub：`have(a) + lose(b) + {残|のこ}りは ${ask}？`
  - missing ＋、□が a：`have(null) + gain(b) + {全部|ぜんぶ}で ${count(c)}。はじめは ${ask}？`
  - missing ＋、□が b：`have(a) + gain(null) + {全部|ぜんぶ}で ${count(c)}。${askGain}`
  - missing －、□が a：`have(null) + lose(b) + {残|のこ}りは ${count(c)}。はじめは ${ask}？`
  - missing －、□が b：`have(a) + lose(null) + {残|のこ}りは ${count(c)}。${askLose}`
  - sequence：`${seqLabel}` の 改行のあとに、今と 同じ 数の 並び。
  - どれも：
    - 先頭に `${emoji} ` を つける。
    - `speakText` は `rubyReading(text)`。
    - 答え・答え方（choice / number）・templateId は 今と 同じ。
    - `theme` を 返す。

- [ ] **Step 1: 失敗する テストを 書く**（`themes.test.ts`。どれも `createRng(seed)`、seed 1〜900）
  - `test('pickTheme は 6 つ すべてを 出し、train は ほかの 約 2 倍')`：train の 回数 ÷ dino の 回数が 1.5〜2.6。
  - `test('themed の add・sub は 3 問に 1 問くらい 話に なり、theme が つく')`：`theme` つきの 割合が 0.25〜0.42。`themed` なしでは 0。
  - `test('話の 中の 数から 計算しなおすと 答えに なる')`：
    - add・sub は、文の 中の 整数の 1 つ目・2 つ目から 答えを 計算しなおす。
    - missing は 文の 中の 3 つの 数を 使う。
    - 使う ルールは JR京都線の 大阪・高槻・島本・山崎の ルール ＋ `themed: true`。
  - `test('話の 文は ふりがなが 正しく、{人|にん} を 使わない')`：`isValidRuby`・`!hasBareKanji`、`not.toContain('{人|にん}')`。6 テーマ × have/gain/lose/count に、n = 1〜99 と null を 入れる。
  - `test('themed なしの 文は 今と 同じ')`：`${a} + ${b} = ?` の 形の まま。今の テストが 通れば よい。
- [ ] **Step 2: 失敗を 確かめる**。Run: `npx vitest run src/generators/themes.test.ts`。Expected: FAIL（`themes.ts` が ない）。
- [ ] **Step 3: 型、`themes.ts`、`arithmetic.ts` を 実装する**（上の Interfaces の とおり）。
- [ ] **Step 4: 通る ことを 確かめる**。Run: `npx vitest run src/generators`。Expected: PASS（今の arithmetic の テストも）。
- [ ] **Step 5: コミット**：`feat: 計算の 問題を 好きな ものの 話に できる ように する`

### Task 58: 駅に つなぐ、同じ テーマを 続けない

**Files:**
- Modify: `src/domain/types.ts`（`QuizItem` に `theme?: Theme`）、`src/domain/quiz.ts`、`src/data/areas/kansai.ts`
- Test: `src/domain/quiz.test.ts`、`src/data/contentCheck.test.ts`

**Interfaces:**
- Consumes: Task 57 の `Generated.theme`・`themed`。
- `oneItem` は `theme` を `QuizItem` に のせる。
- `buildQuiz` の 引き直しの 条件に 次を 足す。今の `sameKey` の 条件と 合わせて、`MAX_REDRAW` 回までに する。
  - 前の 問題と `theme` が 同じ。
  - ただし、どちらかの `theme` が undefined なら 気に しない。
- `kansai.ts`：次の ルールに `themed: true` を つける。
  - JR京都線の 大阪・新大阪・東淀川・吹田・千里丘・茨木・JR総持寺・摂津富田・高槻・島本・山崎
  - 大阪モノレールの 蛍池・柴原阪大前・少路・千里中央・山田・万博記念公園・宇野辺・南茨木・沢良宜・摂津（`map-pref` の 駅）

- [ ] **Step 1: 失敗する テストを 書く**
  - `quiz.test.ts`：`test('テーマ付きの 駅では 同じ テーマが 2 問 続かない')`。`jr-kyoto.osaka` を seed 1〜300 で `buildQuiz` して、となり同士の `theme` が（両方 ある とき）違う。
  - `contentCheck.test.ts`：`test('計算だけの 駅は themed が ついている')`。上の 11 駅の すべての ルールが `themed === true`。
- [ ] **Step 2: 失敗を 確かめる**。Run: `npx vitest run src/domain/quiz.test.ts src/data/contentCheck.test.ts`。Expected: FAIL。
- [ ] **Step 3: 実装する**（上の とおり）。
- [ ] **Step 4: 通る ことを 確かめる**。Run: `npx vitest run`。Expected: 全部 PASS（ふりがなの 全駅検査も）。
- [ ] **Step 5: コミット**：`feat: 計算の 駅に 好きな ものの 話を まぜる（同じ テーマは 続けない）`

### Task 59: 文章題を 足す

**Files:**
- Modify: `src/generators/storyTemplates.ts`
- Test: `src/generators/story.test.ts`

**Interfaces:**
- 今の 表 `storyTemplates` の 末尾に、各テーマの 区切りの 後ろへ 足す。数え方の 決まりは Global Constraints の とおり。
- `generateStory` は `theme` も 返す。値は、テンプレートの tags の うち `Theme` に ある 最初の もの（shop・compare だけなら undefined）。これで 文章題の 駅でも、Task 58 の「同じ テーマを 続けない」が 効く。

| id | tags | input | 中身（数の 範囲） | 答え |
|---|---|---|---|---|
| story.train.4 | train | choice | のぞみは 16 両。前から a 両目まで 見た（a 1〜15）。あと 何両？ | 16 − a |
| story.train.5 | train | choice | はやぶさ 10 両と こまち 7 両が つながって 走る。全部で 何両？ | 17 |
| story.train.6 | train | number | 新幹線の 席が a 席 あいて いる（12〜40）。駅で b 席 うまった（2〜9）。あいて いる 席は？（「{席|せき}」は 読みが 変わらない） | a − b |
| story.train.7 | train | choice | 窓から 新幹線が `hon(a)` 見えた（1〜9）、あとから `hon(b)`（1〜9）。全部で？ | a + b |
| story.train.8 | train, compare | number | のぞみは a 駅、こだまは b 駅に 止まる（a 2〜6、b a+3〜18）。こだまの ほうが 何駅 多い？ | b − a |
| story.work.4〜5、story.soccer.4〜5、story.baseball.4〜5、story.dino.4〜5、story.bug.4〜5 | 各テーマ 1 つ | 1 つは choice、1 つは number | 文と 数は 作る 人に まかせる。20 までの たしざん・ひきざん、または 2 けたの たしざん・ひきざん | — |

- [ ] **Step 1: 失敗する テストを 書く**（`story.test.ts`）
  - `test('新しい 文章題が ある')`：上の 15 個の id が `storyTemplates` に ある。
  - `test('文章題は テーマを 返す')`：story.train.* は `'train'`、story.shop.* は undefined。
  - `test('のぞみ・はやぶさ＋こまちの 両数')`：story.train.4 の 答えが `16 - a`（文から a を 取り出す）、story.train.5 の 答えが 17（seed 1〜50）。
- [ ] **Step 2: 失敗を 確かめる**。Run: `npx vitest run src/generators/story.test.ts`。Expected: FAIL。
- [ ] **Step 3: 実装する**。両数（のぞみ 16 両、はやぶさ 10 両、こまち 7 両）は JR の 公式の 情報で 確かめる。
- [ ] **Step 4: 通る ことを 確かめる**。Run: `npx vitest run`。Expected: 全部 PASS（`storyBefore.fixture` の テスト ＝ 今の 文が 変わって いない ことも）。
- [ ] **Step 5: コミット**：`feat: 新幹線と 好きな ものの 文章題を 足す`

### Task 60: こくごの ことばと 固定問題を 足す

**Files:**
- Modify: `src/data/words.ts`、`src/data/questions/japanese.ts`、`src/data/areas/kansai.ts`（南方の categories に `rail`）
- Test: `src/data/words.test.ts`、`src/data/questions/japanese.test.ts`（なければ 作る）

**Interfaces:**
- `KatakanaWord['category']` に `'rail'` を 足す。
- カタカナを 足す：
  - rail：ホーム/ほーむ、レール/れーる、トンネル/とんねる、ブレーキ/ぶれーき、パンタグラフ/ぱんたぐらふ、ドクターイエロー/どくたーいえろー、ホームドア/ほーむどあ、ダイヤ/だいや
  - sports：ゴール、キーパー、シュート、ホームラン、バット、グローブ
  - dino：アロサウルス、パラサウロロフス
  - bug：コオロギ、ミツバチ、ダンゴムシ
- かんじの ことばを 足す：
  - vehicle：東京/とうきょう、京都/きょうと、大阪/おおさか、新大阪/しんおおさか、名古屋/なごや、博多/はかた、特急/とっきゅう、消防車/しょうぼうしゃ、救急車/きゅうきゅうしゃ
  - play：試合/しあい、投げる/なげる、打つ/うつ
  - nature：恐竜/きょうりゅう、化石/かせき、昆虫/こんちゅう、足あと/あしあと
- `OPPOSITES` の 末尾に 足す：
  - `{上|のぼ}り#{下|くだ}り#{前|まえ},{右|みぎ},{外|そと}`
  - `{勝|か}つ#{負|ま}ける#{走|はし}る,{投|な}げる,{見|み}る`
  - `{乗|の}る#{降|お}りる#{書|か}く,{泳|およ}ぐ,{食|た}べる`
- `NAKAMA` の 末尾に 足す：
  - `{消防車|しょうぼうしゃ}#のぞみ,ひかり,こだま#ほかは {全部|ぜんぶ} {東海道|とうかいどう} {新幹線|しんかんせん}の {名前|なまえ}`
  - `バット#ゴール,キーパー,シュート#ほかは {全部|ぜんぶ} サッカーの {言葉|ことば}`
  - `トンボ#{消防車|しょうぼうしゃ},はしご{車|しゃ},{救急車|きゅうきゅうしゃ}#ほかは {全部|ぜんぶ} はたらく くるま`

- [ ] **Step 1: 失敗する テストを 書く**
  - `words.test.ts`：
    - 今の category の 一覧に `'rail'` を 足す（8 語以上）。
    - `test('好きな ものの ことばが 入っている')`：パンタグラフ・ホームラン・アロサウルス・コオロギの kata と、新大阪・化石の word が ある。
  - `japanese.test.ts`：`test('はんたい・なかまに 好きな ものの 問題が 末尾に ある')`。
    - `oppositeQuestions.at(-3)` の display が `{上|のぼ}り`。
    - `nakamaQuestions.at(-3)` の 答えが `{消防車|しょうぼうしゃ}`。
    - 今までの 数（はんたい 18・なかま 16）より 3 つずつ 多い。
- [ ] **Step 2: 失敗を 確かめる**。Run: `npx vitest run src/data`。Expected: FAIL。
- [ ] **Step 3: 実装する**（上の とおり）。
- [ ] **Step 4: 通る ことを 確かめる**。Run: `npx vitest run`。Expected: 全部 PASS（`fixedBefore`・カタカナの 文字・ふりがなの 検査も）。
- [ ] **Step 5: コミット**：`feat: こくごに 好きな ものの ことばと 問題を 足す`

### Task 61: ちず：新幹線で 県へ 行く

**Files:**
- Create: `src/data/shinkansenStops.ts`
- Modify: `src/generators/map.ts`
- Test: `src/generators/map.test.ts`

**Interfaces:**
- `export const shinkansenStops: Readonly<Record<string, string>>`：県の ID → その 県の 駅に **止まる** 列車名（ひらがな）。
- 確かめる 前の 表。止まる ことを JR 各社の 公式の 停車駅で 確かめてから 書く。
  - pref-01 はやぶさ、02 はやぶさ、03 はやぶさ、04 はやぶさ、05 こまち、06 つばさ、07 やまびこ
  - 09 やまびこ、10 とき、11 はやぶさ、13 のぞみ、14 のぞみ、15 とき、16 かがやき、17 かがやき、18 かがやき、20 あさま
  - 21 ひかり、22 ひかり、23 のぞみ、25 こだま、26 のぞみ、27 のぞみ、28 のぞみ
  - 33 のぞみ、34 のぞみ、35 こだま
  - 40 のぞみ、41 かもめ、42 かもめ、43 さくら、46 さくら
- `generateMapPref` の 動き。`rule.themed` が true で、県が 表に あり、`rng() < THEMED_RATE` の ときだけ、次の 問題に する。
  - text：`🚄 {新幹線|しんかんせん} ${列車名}で ${prefName}へ！ どこかな？`
  - speakText：`rubyReading` で 作る。
  - vehicle：`'🚄'`
  - successText：`'とうちゃく！'`
  - explanation：`${prefExplanation(p)} ${列車名}が {止|と}まる {駅|えき}が あるよ`
  - theme：`'train'`
  - templateId は 今と 同じ `map:${prefId}`。`zoomTo` も 今と 同じ。
- それ以外は 今と 同じ（はたらく くるまが 出動。theme なし）。

- [ ] **Step 1: 失敗する テストを 書く**（`map.test.ts`）
  - `test('新幹線の 表の 県 ID は 全部 ある')`：`prefById` で 見つかる。四国（36〜39）・沖縄（47）は 入って いない。
  - `test('themed の 都道府県の 駅では 新幹線で 行く 問題が 出る、表に ない 県には 出ない')`。四国の ルール（`regions: ['region-shikoku'], themed: true`）では、seed 1〜300 で 🚄 が 0 回。近畿の ルールでは 1 回以上。🚄 の 問題の target は、いつも 表に ある 県。
  - `test('新幹線の 問題の 苦手の 記録は 県ごとの まま')`：templateId が `map:${target}`。
- [ ] **Step 2: 失敗を 確かめる**。Run: `npx vitest run src/generators/map.test.ts`。Expected: FAIL。
- [ ] **Step 3: 表と 生成を 実装する**。表を 公式の 情報で 直したら、台帳に Ruling を 書く。
- [ ] **Step 4: 通る ことを 確かめる**。Run: `npx vitest run`。Expected: 全部 PASS。
- [ ] **Step 5: コミット**：`feat: ちずに 新幹線で 県へ 行く 問題を まぜる`

### Task 62: 全体の 確認と 引き継ぎ

**Files:**
- Modify: `docs/handoff.md`（第9段階の 中身・Ruling・確かめた 事実の 出どころ）

- [ ] **Step 1: 全部の 確認**。次を 実行する。
  - `npx vitest run`
  - `npx tsc -b`
  - `npx oxlint`（今まで どおりの 1 件だけ）
  - `npx playwright test`
  - `npm run test:pwa`
  - Expected: 全部 PASS。
- [ ] **Step 2: ブラウザの iPad 表示で 確かめる**。JR京都線の 大阪駅・長岡京駅、阪急の 南方駅・西山天王山駅、モノレールの 万博記念公園駅を 遊ぶ。話の 問題・🚄 の 問題が 出て、読み上げの 文が おかしくない ことを 見る。
- [ ] **Step 3: handoff を 更新して、`npm run check:public` を 通して コミット**：`docs: 第9段階の 引き継ぎ`
