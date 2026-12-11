# 第4段階：にほんちず（大阪モノレール・14駅）実装計画

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 日本地図を「しゅつどう！」形式でタップして遊べる大阪モノレール 14 駅を作り、はたらく くるまを さんすう・こくご にも足す。

**Architecture:** 地図の形は jpn-atlas（国土地理院 地球地図日本）からスクリプトで一度だけ作り、`src/maps/japanMap.ts`（パス文字列と外接矩形）としてリポジトリに入れる。React は SVG をデータから描く（タップ判定は `data-pref`）。拡大・移動・タップ判定の計算は純粋関数 `src/maps/viewport.ts` にしてテストする。都道府県の表・地方・はたらく くるまの表から生成器が問題を作る。

**Tech Stack:** 既存＋ devDependencies `jpn-atlas`・`topojson-client`・`@types/topojson-client`（地図を作るスクリプトだけで使う。アプリには入らない）。

**Spec:** `docs/design.md` 2-3（「しゅつどう！」形式・地図の素材・はたらく くるま）、2-4（しんかんせんクイズ）、7章。親計画 `docs/plan.md` の第4段階。

## Global Constraints

`docs/plan.md` の Global Constraints をすべて引き継ぐ。加えて：

- 都道府県 ID は `pref-01`〜`pref-47`（JIS 都道府県コード）、地方 ID は `region-hokkaido` `region-tohoku` `region-kanto` `region-chubu` `region-kinki` `region-chugoku` `region-shikoku` `region-kyushu`（九州に沖縄を含む）。一度決めたら変えない。
- 地図の出典：「国土地理院 地球地図日本（2016）を加工して作成／jpn-atlas（BSD-3-Clause）」を `public/maps/LICENSE.md` に書く。
- キャラクター（番組・おもちゃ）の名前や絵は使わない。車は絵文字と一般名詞（しょうぼうしゃ など）。
- 地図の中だけ `touch-action: none`（ピンチとドラッグを自前で扱う）。ほかの画面は今のまま。
- 問題文の地名は ひらがな（かがわけん）。解説で漢字（香川県）を添える。

## Review Focus

1. **小さい県が押せない**（東京・大阪・香川・神奈川・佐賀）→ 地方の駅は その地方を拡大して始める。拡大後、県の外接矩形の短い辺が 24px 以上。→ Task 25 のテスト `地方に合わせると いちばん小さい県も 24px 以上`
2. **ドラッグで地図を動かしたら答えになってしまう** → 指が 10px 以上動いた操作はタップにしない。→ Task 25 のテスト `isTap`
3. **沖縄が見えない・押せない** → 沖縄は九州の左下の枠に置き、九州に拡大したときも枠ごと見える。→ Task 23 のテスト `沖縄は枠の中`、Task 24 のテスト `九州の範囲は沖縄を含む`
4. **地方の問題で、地方の中のどの県を押しても正解** → 不正解のときの答えは地方の名前。→ Task 27 のテスト
5. **答えたあとにもう一度タップ** → 何も起きない（reducer は無視済み。地図も押せなくする）。→ Task 28 の e2e `答えたあとは地図を押しても変わらない`

---

### Task 23: 地図データを作る

**Files:**
- Create: `scripts/build-japan-map.mjs`, `src/maps/japanMap.ts`（生成物）, `src/maps/japanMap.test.ts`, `public/maps/LICENSE.md`
- Modify: `package.json`（devDependencies と `"build:map": "node scripts/build-japan-map.mjs"`）

**Interfaces:**
- Produces: `export const japanMap: { viewBox: [number, number, number, number]; inset: { x: number; y: number; w: number; h: number }; prefs: { id: string; d: string; bbox: [number, number, number, number] }[] }`（bbox は `[x, y, w, h]`）
- スクリプト：`jpn-atlas/japan/japan.json`（投影済み 850×680、y は下向き）の `prefectures` を `topojson-client` の `feature` で取り出し、
  - 遠い島を省く：東京は y が伊豆大島より南のポリゴン（小笠原・八丈など）、鹿児島は 屋久島より南（奄美など）、沖縄は 大東諸島。
  - 沖縄（47）は 縮小せず平行移動して、九州の左下の枠（`inset`）に入れる。
  - 面積がとても小さいポリゴンは省く（各県で一番大きいポリゴンは必ず残す）。
  - 座標は小数 1 けたに丸め、`M…L…Z` の文字列にする。viewBox は 残したもの全体＋余白。

- [ ] **Step 1: テスト** — `47 県があり ID は pref-01〜pref-47`、`d は M で始まり Z を含む`、`bbox は viewBox の中で 幅・高さ > 0`、`沖縄は枠の中`（pref-47 の bbox が inset に含まれる）、`ファイルが 300KB 未満`（`JSON.stringify(japanMap).length`）
- [ ] **Step 2: FAIL を見る**（モジュールが無い）
- [ ] **Step 3: `npm i -D jpn-atlas topojson-client @types/topojson-client`、スクリプトを書いて `npm run build:map`**
- [ ] **Step 4: PASS**、`npx tsc -b`。生成した地図をブラウザで 1 度表示して形を目で見る（全県の輪郭・沖縄の枠）
- [ ] **Step 5: Commit** `feat: generate Japan prefecture map from GSI Global Map data`

### Task 24: 都道府県と地方の表

**Files:**
- Create: `src/data/prefectures.ts`, `src/data/prefectures.test.ts`

**Interfaces:**
- Produces:
  - `type Pref = { prefId: string; name: string; kana: string; region: RegionId; capital: string; capitalKana: string; hint: string; trivia: string }`、`export const prefectures: readonly Pref[]`（47 行。kana は「かがわけん」「とうきょうと」「おおさかふ」「ほっかいどう」）
  - `hint`：問題文で県名の前につける ほのめかし（「うどんが ゆうめいな」→「うどんが ゆうめいな かがわけんへ しゅつどう！」）。県名を含まない。
  - `trivia`：答えのあとに出す うんちく（「さぬきうどんが ゆうめい。にほんで いちばん ちいさい けんだよ」）。電車・恐竜・野球・はたらく くるま に つながる話を優先（てつどう はくぶつかん、きょうりゅう はくぶつかん、こうしえん、ゆいレール など）。
  - 地方にも `trivia` を 1 つ（「しこくちほうは 4つの けん。しこくには しんかんせんが まだ ないよ」）
  - `type RegionId`、`export const regions: readonly { regionId: RegionId; name: string; kana: string }[]`（8 行）
  - `prefById(id)`, `prefsOfRegion(regionId)`, `regionBBox(regionId): [x,y,w,h]`（その地方の県の bbox の和）
  - `isMapTapCorrect(target: string, tapped: string): boolean`（target が県なら一致、地方ならその地方の県）
  - `mapTargetLabel(target: string): string`（県・地方の かな）
- [ ] **Step 1: テスト** — `hint・trivia が全県にあり、hint に県名が入っていない`、`47 県・ID が地図と一致`、`kana は ひらがな`、`8 地方・どの県もどれかの地方`、`九州の範囲は沖縄を含む`、`isMapTapCorrect`（県・地方・はずれ）、`mapTargetLabel`
- [ ] **Step 2: FAIL** → **Step 3: 実装** → **Step 4: PASS**
- [ ] **Step 5: Commit** `feat: add prefecture and region tables`

### Task 25: 拡大・移動・タップの計算

**Files:**
- Create: `src/maps/viewport.ts`, `src/maps/viewport.test.ts`

**Interfaces:**
- Produces（`type Box = [x, y, w, h]`。画面の大きさは `{ width, height }` px）：
  - `fitBox(target: Box, screen, padding = 0.08): Box` — target が余白つきで画面に収まる viewBox（画面の縦横比に合わせる）
  - `zoomAt(view: Box, factor: number, at: [x, y] /* viewBox 座標 */, limits: { min: number; max: number } /* 幅 */): Box` — at を動かさずに拡大縮小
  - `panBy(view: Box, dxPx, dyPx, screen): Box` — 指の移動（px）ぶん動かす
  - `clampTo(view: Box, world: Box): Box` — 地図の外へ行きすぎない
  - `isTap(start: [px, px], end: [px, px]): boolean` — 動きが 10px 未満
  - `pxPerUnit(view: Box, screen): number`
- [ ] **Step 1: テスト** — `fitBox は target を含み 縦横比が画面と同じ`、`zoomAt は at を動かさない・limits を守る`、`panBy`、`clampTo`、`isTap`、`地方に合わせると いちばん小さい県も 24px 以上`（関東・近畿・四国・九州を 1000×560 に fitBox し、その地方の各県 bbox の短い辺 × pxPerUnit ≥ 24）
- [ ] **Step 2: FAIL** → **Step 3: 実装** → **Step 4: PASS**
- [ ] **Step 5: Commit** `feat: add map viewport math`

### Task 26: はたらく くるまの表と 地図の生成器

**Files:**
- Create: `src/data/vehicles.ts`, `src/generators/map.ts`, `src/generators/map.test.ts`
- Modify: `src/domain/types.ts`, `src/generators/index.ts`

**Interfaces:**
- Produces:
  - `type VehicleId = 'fire' | 'ladder' | 'ambulance' | 'police' | 'digger' | 'crane'`、`export const vehicles: Record<VehicleId, { emoji: string; name: string; call: (place: string) => string; done: string }>`（例 fire：🚒、しょうぼうしゃ、`かじだ！ ${place}へ しゅつどう！`、`けしとめた！`）
  - 型の変更：`MapTapQuestion` に `vehicle?: string`（絵文字）・`successText?: string`。`map-region`・`map-pref` に `vehicle?: VehicleId`（なければ問題ごとにランダム）。
  - `generateMapRegion` — `text: '<emoji> <call(地方のかな)> どこかな？'`、`speakText` は絵文字なし、`target: regionId`、`templateId: 'map:region-…'`、`explanation: '<地方のかな>は ここだよ。<地方の trivia>'`
  - `generateMapPref` — 候補は prefIds ／ regions の県 ／ どちらもなければ 47 県。`target: prefId`、`zoomTo`: 候補がすべて 1 つの地方なら その regionId、`templateId: 'map:pref-…'`、問題文は半分の確率で hint つき（`<call(hint + かな)>`）、`explanation: '<かな>（<漢字>）は <地方のかな>に あるよ。<trivia>'`
  - `generateMapShape` — `{ type: 'shape_choice', text: 'かげ あて！ この かたちは どこ？', mapId: 'japan', shapeOf: prefId, choices: 4 県の かな, answer }`、誤答は 1 つを同じ地方から、残りはほかから、`templateId: 'shape:pref-…'`、`explanation` は県と同じ（うんちくつき）
- [ ] **Step 1: テスト** — `解説に うんちくが入る`、`hint つきと なしの 両方が出る`、`region は 8 地方のどれか`、`pref は候補の中だけ`、`地方 1 つなら zoomTo がその地方`、`vehicle 指定どおりの絵文字と文`、`speakText に絵文字がない`、`shape は 4 択・正解を含む・同じ地方の誤答が 1 つ以上`
- [ ] **Step 2: FAIL** → **Step 3: 実装・登録** → **Step 4: PASS**、`npx tsc -b`
- [ ] **Step 5: Commit** `feat: add dispatch-style map question generators`

### Task 27: 採点・答えの表示・しんかんせん クイズ

**Files:**
- Modify: `src/domain/quiz.ts`, `src/domain/quiz.test.ts`, `src/screens/QuizScreen.tsx`（`answerLabel`）, `src/data/questions/index.ts`
- Create: `src/data/questions/shinkansen.ts`, `src/data/questions/shinkansen.test.ts`

**Interfaces:**
- `isCorrect` の map_tap は `isMapTapCorrect(q.target, given)`。`answerLabel` の map_tap は `mapTargetLabel(q.target)`。
- `shinkansenQuestions`（ID `sk.01`〜、16 問）：choice 6 問（のぞみ・はやぶさが走る線、こまち・はやぶさの色、新大阪から東京へ行くのは、新幹線が走っていない地方）と map_tap 10 問（🚄、こまち→秋田、つばさ→山形、とき→新潟、かもめの終点 長崎、さくらの終点 鹿児島、かがやきの終点 敦賀→福井、はやぶさの終点→北海道、東京駅→東京、新大阪駅→大阪、のぞみの終点 博多→福岡）。`successText: 'とうちゃく！'`。
- [ ] **Step 1: テスト** — `isCorrect は地方の中の県なら正解`、`しんかんせん 15 問以上・ID 重複なし・choice は 4 択・map_tap の target は 47 県のどれか`
- [ ] **Step 2: FAIL** → **Step 3: 実装** → **Step 4: PASS**
- [ ] **Step 5: Commit** `feat: grade map taps and add shinkansen quiz`

### Task 28: 地図の部品と画面

**Files:**
- Create: `src/components/MapView.tsx`, `src/components/MapTapQuestion.tsx`, `src/components/ShapeChoiceQuestion.tsx`
- Modify: `src/screens/QuizScreen.tsx`, `e2e/flow.spec.ts`

**Interfaces:**
- `MapView({ startBox, marks: Record<prefId, 'correct' | 'wrong' | 'hint'>, disabled, onTap(prefId), vehicleAt?: { prefId; emoji } })` — viewBox を state で持ち、Pointer Events で 1 本指ドラッグ＝移動、2 本指＝ピンチ、`isTap` ならタップ（`data-pref` を見る）。沖縄の枠を描く。`data-testid="japan-map"`、各 path に `data-pref`・`data-region`、ルートに `data-target`（テスト用）。
- `MapTapQuestion` — 答える前は押せる。正解：県（地方なら その地方の全県）が緑、車の絵文字が その県の真ん中に出て `successText`／車の `done` を表示。不正解：押した県が赤、正解が点滅（`hint`）。
- `ShapeChoiceQuestion` — 1 県の path を bbox に合わせて黒いかげで大きく描き、答えたら色をつける。下に 4 択（`ChoiceQuestion` を使う）。
- [ ] **Step 1: e2e を書く** — `大阪モノレール 大阪空港で 地方をタップして せいかい`（`data-target` の地方の県を押す）、`ちがう県を押すと ざんねん`、`答えたあとは地図を押しても変わらない`、`南摂津の かげ あてを 5 問`（unlockedUpTo 12）
- [ ] **Step 2: FAIL を見る**（駅に問題がまだない → Task 29 の前に、e2e 用に大阪空港・南摂津だけ先に source を入れる）
- [ ] **Step 3: 部品を作る**
- [ ] **Step 4: PASS** — `npx playwright test`
- [ ] **Step 5: Commit** `feat: add map tap and shape quiz components`

### Task 29: 大阪モノレール 14 駅と はたらく くるま

**Files:**
- Modify: `src/data/areas/kansai.ts`, `src/data/contentCheck.test.ts`, `src/data/words.ts`, `src/data/words.test.ts`, `src/generators/storyTemplates.ts`, `src/generators/story.test.ts`

- 駅：
  - 大阪空港 `map-region`（vehicle なし＝いろいろ）
  - 蛍池 `map-pref prefIds [01 北海道, 47 沖縄, 13 東京, 27 大阪, 26 京都, 23 愛知, 40 福岡, 03 岩手, 20 長野, 15 新潟]` fire
  - 柴原阪大前 `regions [hokkaido, tohoku]` ladder、少路 `[kanto]` police、千里中央 `prefIds [15,16,17,18,19,20]` digger、山田 `[21,22,23]` crane、万博記念公園 `[kinki]` fire、宇野辺 `[chugoku]` ambulance、南茨木 `[shikoku]` police、沢良宜 `[kyushu]` ladder
  - 摂津 `map-pref`（47 県）、南摂津 `map-shape`、大日 list（しんかんせん）、門真市 mix（摂津〜大日を含む 13 駅）
- はたらく くるま：
  - カタカナの ことば に category `work`（パトカー・ブルドーザーを vehicle から移し、ショベルカー・ダンプカー・クレーン・ロードローラー・フォークリフト・トラクター）。南方 `['vehicle', 'work']`、topic「のりもの・はたらく くるま」。kata は変えないので苦手の記録はそのまま。
  - 文章題 tag `work` を 3 つ（しょうぼうしゃ と きゅうきゅうしゃ の しゅつどう、はしごしゃの はしご、しょうぼうしょに のこった くるま）。長岡京 `['train', 'work']`、topic「でんしゃ・はたらく くるま」。
- [ ] **Step 1: テスト** — contentCheck：`osaka-monorail の全駅に問題がある`、`map_tap の target は 47 県か 8 地方`、`shape の shapeOf は 47 県`。words：`work 8 語以上`。story：`work のテンプレートが 3 つ以上`
- [ ] **Step 2: FAIL** → **Step 3: データを書く** → **Step 4: PASS**（`npm test`）
- [ ] **Step 5: Commit** `feat: fill Osaka Monorail map stations and add working vehicles`

### Task 30: 目視・引き継ぎ

- [ ] **Step 1: `npm test`・`npm run build`・`npx playwright test`**
- [ ] **Step 2: 目視（1080×810）**：大阪空港（全体）、少路（関東を拡大して東京・神奈川が押せる）、万博記念公園（大阪が押せる）、南茨木（香川が押せる）、沢良宜（沖縄の枠が見える）、南摂津（かげ）、大日。ピンチ・ドラッグはブラウザペインでは試せないので、ドラッグだけマウスで確認し、ピンチは iPad 実機で確認する項目として handoff に書く。
- [ ] **Step 3: handoff を第5段階に更新して Commit** `docs: update handoff after phase 4`
