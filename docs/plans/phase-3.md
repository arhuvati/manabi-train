# 第3段階：こくご（阪急京都線・28駅）実装計画

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 阪急京都線の全28駅に こくごの問題を入れ、大阪梅田から京都河原町まで遊べるようにする。

**Architecture:** 第2段階と同じ形。データ表（`src/data/kana.ts`・`words.ts`・`kanji.ts`）を純粋なデータとして置き、生成器（`src/generators/japanese.ts`）が表から4択を作る。誤答は同じ表のほかの行から選び、「別の正解になりうるもの」は除く。固定問題（はんたい・なかま）は `src/data/questions/japanese.ts`。

**Tech Stack:** 既存のまま（React 19 / TypeScript / Vitest / Playwright）。

**Spec:** `docs/design.md` 2-2、5章（問題データの自動検査）、7章（GeneratorRule）。親計画 `docs/plan.md` の「第3段階」。

## Global Constraints

`docs/plan.md` の Global Constraints をすべて引き継ぐ。加えて：

- かんじが見える問題（`display` か選択肢に漢字がある）は **`speakText` 必須**。字→よみ の問題の `speakText` は **答えのよみを含まない**。
- 4択は選択肢 4 つ・重複なし・正解をちょうど 1 つ含む。**誤答が別の正しい答えになってはいけない**（例：「日」の よみ に「ひ」と「か」がある → 「火」の問題の誤答に「日」を出さない）。
- 表の ID・字・ことばは重複しない。テンプレート ID（苦手の集計キー）は表の行から作り、行を並べ替えても変わらない。
- 駅 ID は変えない。topic（駅名標の説明）は変えてよい。

## Review Focus

1. **よみが複数ある漢字の誤答**（日=にち/ひ/か、火=か/ひ、月=げつ/つき/がつ）→ 誤答が正解にもなる問題を作らない。→ Task 18 のテスト `誤答は問われた字のどのよみとも一致しない`・`よみ→字 の誤答の字は そのよみを持たない`
2. **読み上げで答えがばれる** → 字→よみ と カタカナ→よみ の speakText は答えを含まない。→ Task 21 の contentCheck `かんじ・カタカナを読ませる問題は speakText が答えを言わない`
3. **長い選択肢（ティラノサウルス・じどうしゃ）がボタンからはみ出す** → 6 文字以上の選択肢があれば小さい文字にする。→ Task 22 の目視確認（1080×810）
4. **ちいさい「ゃ」の問題で誤答が 1 文字になり簡単すぎる** → 誤答は答えと同じ文字数を優先。→ Task 16 のテスト `extended の誤答は答えと同じ文字数`
5. **表を書き間違えて小1・小2の字が抜ける・重なる** → 学年別配当表の文字列と突き合わせる。→ Task 18 のテスト `小1は 80 字、小2は 160 字で配当表と一致`

---

### Task 16: かな表と ひらがな→カタカナ

**Files:**
- Create: `src/data/kana.ts`, `src/generators/japanese.ts`, `src/generators/japanese.test.ts`, `src/data/kana.test.ts`
- Modify: `src/generators/choices.ts`（`pickDistractors` を足す）, `src/generators/choices.test.ts`, `src/generators/index.ts`

**Interfaces:**
- Produces:
  - `type KanaRow = { hira: string; kata: string; set: 'basic' | 'extended' }`、`export const kanaRows: readonly KanaRow[]`
  - basic = 清音 46（あ〜ん）。extended = 濁音・半濁音 25 ＋ 拗音 33（きゃ〜ぴょ）＋ 促音・長音の短いことば 10（こっぷ→コップ、けーき→ケーキ など。ひらがな側も「ー」を使う）。
  - `pickDistractors(answer: string, pool: readonly string[], rng: Rng, prefer?: readonly string[]): string[]` — pool から answer と重複を除いて 3 つ。prefer にあるものを先に使う。3 つ作れなければ throw `'choices: not enough distractors'`。
  - `generateKana(rule, rng, id): Generated` — `templateId: 'kana:<hira>'`、`{ type:'choice', text:'カタカナは どれ？', display: hira, speakText: '<hira> の カタカナは どれ？', choices, answer: kata }`。誤答は同じ set の kata。似た字（シ/ツ、ソ/ン、ウ/ワ、ク/ケ、ヌ/ス、ノ/メ、ア/マ、コ/ユ）を prefer に入れ、extended は答えと同じ文字数の行を prefer に入れる。

- [ ] **Step 1: 失敗するテストを書く**
  - `kana.test.ts`：`basic は 46 行`、`hira・kata に重複がない`、`kata はすべてカタカナ（/^[゠-ヿ]+$/）`
  - `choices.test.ts`：`pickDistractors は答えと重複を除いて 3 つ`、`prefer を先に使う`、`足りなければ throw`
  - `japanese.test.ts`：`kana は display の kata が answer`（seed 1〜200）、`basic のルールは basic の行だけ`、`extended の誤答は答えと同じ文字数`（拗音の答えのとき誤答も 2 文字）、`シ の問題には ツ が選択肢に入る`（シ を 50 回出して毎回）
- [ ] **Step 2: 走らせて失敗を見る** — `npx vitest run src/data/kana.test.ts src/generators` → Expected: モジュールが無い／関数が無いで FAIL
- [ ] **Step 3: 実装して登録表に `'kana-to-katakana': generateKana` を足す**
- [ ] **Step 4: 通るのを見る** — 同じコマンド → PASS、`npx tsc -b` きれい
- [ ] **Step 5: Commit** `feat: add kana table and hiragana-to-katakana generator`

### Task 17: カタカナの ことば

**Files:**
- Create: `src/data/words.ts`, `src/data/words.test.ts`
- Modify: `src/generators/japanese.ts`, `src/generators/japanese.test.ts`, `src/generators/index.ts`

**Interfaces:**
- Produces:
  - `type KatakanaWord = { kata: string; hira: string; category: 'vehicle' | 'dino' | 'bug' | 'animal' | 'sports' | 'food' }`、`export const katakanaWords`（各 category 8 語以上。hira はカタカナの音をそのまま ひらがなにしたもの、長音は「ー」）
  - `generateKatakanaWord(rule, rng, id)` — 2 方向を半々：
    - かく：`text:'カタカナで かくと どれ？'`, `display: hira`, `speakText:'<hira> を カタカナで かくと どれ？'`, 答え kata、誤答は同じ categories の kata
    - よむ：`text:'なんて よむ？'`, `display: kata`, `speakText:'この ことばは なんて よむ？'`, 答え hira、誤答は同じ categories の hira
    - `templateId: 'kword:<kata>:write' | 'kword:<kata>:read'`

- [ ] **Step 1: テスト** — `words.test.ts`：`各 category 8 語以上`、`kata・hira に重複がない`。`japanese.test.ts`：`katakana-word は rule の categories の語だけ`、`2 方向とも出る`、`よむ の speakText は答えを含まない`
- [ ] **Step 2: FAIL を見る**
- [ ] **Step 3: 実装・登録**
- [ ] **Step 4: PASS**、`npx tsc -b`
- [ ] **Step 5: Commit** `feat: add katakana word questions`

### Task 18: かんじ表と かんじの よみ

**Files:**
- Create: `src/data/kanji.ts`, `src/data/kanji.test.ts`
- Modify: `src/generators/japanese.ts`, `src/generators/japanese.test.ts`, `src/generators/index.ts`

**Interfaces:**
- Produces:
  - `type KanjiRow = { char: string; readings: string[]; example: string; grade: 1 | 2; group: string }` — `readings[0]` が出題するよみ（ひらがな）、ほかは子どもが知っていそうな別のよみ（誤答から除くため）。`example` は れい の ことば（解説に使う）。
  - `export const kanjiRows`。group：
    - 小1：`g1-kazu`（一〜十・百・千）、`g1-shizen`（山川林森空雨天石花草竹田気夕犬虫貝）、`g1-karada`（目口耳手足力）、`g1-hito`（人男女子王村町車）、`g1-youbi`（月火水木金土日年。よみは曜日の音：げつ・か・すい・もく・きん・ど・にち）、`g1-iro`（白赤青大小中上下左右）、`g1-gakkou`（学校先生字文本名）、`g1-nokori`（入出立休見音早正玉糸円）
    - 小2：`g2-shizen`（しぜん・きせつ・とき 40 字）、`g2-hito`（ひと・からだ・いきもの・たべもの 40 字）、`g2-gakkou`（がっこう・ことば・かず 40 字）、`g2-machi`（まち・のりもの・うごき 40 字）
  - `generateKanjiReading(rule: { kind:'kanji-reading'; group }, rng, id)` — 2 方向を半々：
    - 字→よみ：`text:'この かんじの よみかたは どれ？'`, `display: char`, `speakText:'この かんじの よみかたは どれ？'`, 答え `readings[0]`。誤答は同じ group のほかの字の `readings[0]` で、問われた字の readings のどれとも一致しないもの。
    - よみ→字：`text:'「<よみ>」は どの かんじ？'`, `speakText` 同じ, 答え char。誤答は同じ group の字で readings にそのよみを含まないもの。
    - `explanation: '「<char>」は 「<よみ>」と よむよ。れい：<example>'`、`templateId: 'kanji:<char>:read' | 'kanji:<char>:write'`

- [ ] **Step 1: テスト** — `kanji.test.ts`：`小1は 80 字、小2は 160 字で配当表と一致`（テスト内に学年別漢字配当表の文字列を置き、集合として比べる）、`字に重複がない`、`各 group 4 字以上`、`readings はひらがなだけで 1 つ以上`。`japanese.test.ts`：`誤答は問われた字のどのよみとも一致しない`（全 group・seed 1〜300）、`よみ→字 の誤答の字は そのよみを持たない`、`字→よみ の speakText は display も答えも含まない`、`2 方向とも出る`
- [ ] **Step 2: FAIL を見る**
- [ ] **Step 3: 実装・登録**
- [ ] **Step 4: PASS**、`npx tsc -b`
- [ ] **Step 5: Commit** `feat: add kanji table and kanji reading questions`

### Task 19: かんじの ことば

**Files:**
- Modify: `src/data/words.ts`, `src/data/words.test.ts`, `src/generators/japanese.ts`, `src/generators/japanese.test.ts`, `src/generators/index.ts`

**Interfaces:**
- Produces:
  - `type KanjiWord = { word: string; reading: string; category: 'vehicle' | 'play' | 'nature' | 'town' }`、`export const kanjiWords`（各 category 8 語以上。例：電車・自動車／野球・何回／金魚・花火／先生・学校）
  - `generateKanjiWord(rule, rng, id)` — Task 18 と同じ 2 方向（`'この ことばの よみかたは どれ？'` / `'「<よみ>」は どれ？'`）、誤答は同じ categories のほかの行（同じよみ・同じ字面は除く）、`templateId: 'kword-kanji:<word>:read' | ':write'`

- [ ] **Step 1: テスト** — `words.test.ts`：`かんじの ことばは各 category 8 語以上・重複なし`。`japanese.test.ts`：`kanji-word は categories の語だけ`、`よむ の speakText は答えを含まない`
- [ ] **Step 2: FAIL** → **Step 3: 実装・登録** → **Step 4: PASS**、`npx tsc -b`
- [ ] **Step 5: Commit** `feat: add kanji word questions`

### Task 20: はんたいの ことば・なかまの ことば（固定問題）

**Files:**
- Create: `src/data/questions/japanese.ts`, `src/data/questions/japanese.test.ts`
- Modify: `src/data/questions/index.ts`

**Interfaces:**
- Produces:
  - `export const oppositeQuestions: ChoiceQuestion[]`（ID `ja.opposite.01`〜、16 問）：`text:'はんたいの ことばは どれ？'`, `display:'おおきい'`, `speakText:'おおきい の はんたいの ことばは どれ？'`, 4択。
  - `export const nakamaQuestions: ChoiceQuestion[]`（ID `ja.nakama.01`〜、16 問）：`text:'なかま はずれは どれ？'`, 4択、`explanation:'ほかは ぜんぶ くだもの'` のように理由を書く。
  - `fixedQuestions` は この 2 つを ID → 問題 にまとめたもの。
- Ruling（親計画との差）：固定問題は JSON ではなく TS で書く（型チェックが効く。ID は同じ）。

- [ ] **Step 1: テスト** — `japanese.test.ts`：`はんたい・なかま は各 15 問以上`、`ID が重複しない`、`4択で正解を含み重複なし`、`fixedQuestions に全部入っている`
- [ ] **Step 2: FAIL** → **Step 3: 書く** → **Step 4: PASS**
- [ ] **Step 5: Commit** `feat: add opposite and odd-one-out questions`

### Task 21: 阪急京都線 28駅のデータと検査

**Files:**
- Modify: `src/data/areas/kansai.ts`, `src/data/contentCheck.test.ts`, `e2e/flow.spec.ts`（「問題のない駅は じゅんび ちゅう」を大阪モノレールの駅に付け替える）

**Interfaces:**
- Consumes: Task 16〜20 のルールと固定問題 ID。
- 駅の source：
  - 大阪梅田 `kana-to-katakana basic`、十三 `extended`
  - 南方 `katakana-word ['vehicle']`、崇禅寺 `['dino']`、淡路 `['bug','animal']`、上新庄 `['sports','food']`
  - 相川 mix（大阪梅田〜上新庄）
  - 正雀〜上牧 `kanji-reading g1-kazu … g1-nokori`（topic の順）
  - 水無瀬 mix（正雀〜上牧）
  - 大山崎 list（はんたい）、西山天王山 list（なかま）
  - 長岡天神〜洛西口 `kanji-word ['vehicle'] ['play'] ['nature'] ['town']`
  - 桂 mix（長岡天神〜洛西口）
  - 西京極・西院・大宮・烏丸 `kanji-reading g2-shizen / g2-hito / g2-gakkou / g2-machi`（topic に「：しぜん・とき」などを足す）
  - 京都河原町 mix（mixed 以外の 24 駅）

- [ ] **Step 1: contentCheck にテストを足す** — `hankyu-kyoto の全駅に問題がある`、`かんじ・カタカナを読ませる問題は speakText が答えを言わない`（display があり、display か選択肢に漢字を含む問題は speakText があり、answer を含まない。kana の かく問題はよみを読んでよいので display がひらがなだけのものは除く）
- [ ] **Step 2: FAIL を見る**（hankyu の駅が空）
- [ ] **Step 3: 駅のデータを書く**
- [ ] **Step 4: PASS** — `npx vitest run src/data`、`npx tsc -b`
- [ ] **Step 5: Commit** `feat: fill Hankyu Kyoto line Japanese stations`

### Task 22: 画面・e2e・目視・引き継ぎ

**Files:**
- Modify: `src/components/ChoiceQuestion.tsx`, `e2e/flow.spec.ts`, `docs/handoff.md`

- [ ] **Step 1: e2e を足す** — `阪急 大阪梅田で大きな ひらがなが出る`（display が見え、5問で result-stars）、`正雀を遊べる`（unlockedUpTo hankyu-kyoto 8）、`京都河原町を遊べる`（unlockedUpTo 28）。display に `data-testid="question-display"` を付ける。
- [ ] **Step 2: FAIL を見る**（testid が無い）
- [ ] **Step 3: 実装** — display に testid。選択肢に 6 文字以上があれば `text-3xl`、4〜5 文字は `text-4xl`、それ以下は今の `text-5xl`。
- [ ] **Step 4: PASS** — `npx playwright test`、`npm test`、`npm run build`
- [ ] **Step 5: 目視**（1080×810）：大阪梅田・十三・崇禅寺（ティラノサウルス）・正雀・西山天王山・烏丸。はみ出しがないこと。
- [ ] **Step 6: handoff の「進み具合」「次にやること」を第4段階に更新して Commit** `test: e2e for Hankyu Kyoto line` / `docs: update handoff after phase 3`
