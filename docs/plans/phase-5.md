# 第5段階：新幹線・演出・電車コレクション・読み上げ・効果音 実装計画

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 新幹線 6 駅を遊べるようにし、問題の読み上げと効果音、駅クリアの演出、★と地図の駅で増える電車・はたらく くるまのコレクション、ホームの関西路線図を作る。

**Architecture:** 解放の判定（開いた新幹線の駅・増えた電車と車）は「前の save と後の save」を比べる純粋関数にし、リザルト画面が `starsBefore` から計算して演出する（reducer はデータ表を知らないまま）。読み上げと効果音は、ブラウザの API を引数で受け取る小さな工場関数（`createSpeaker`・`createPlayer`）にして、API がない環境でも落ちないことをテストする。電車と車の絵はデータ（ID）から描く自作 SVG の部品 1 つにまとめる。

**Tech Stack:** 既存＋ `canvas-confetti`（dependencies、npm に同梱されるのでオフラインで動く）・`@types/canvas-confetti`（devDependencies）。読み上げは Web Speech API、効果音は Web Audio API（どちらもライブラリなし）。

**Spec:** `docs/design.md` 2-4（新幹線）、3章①③④（ホーム・クイズ・リザルト）、4章（電車コレクションと はたらく くるま）、8章（読み上げの解禁）。親計画 `docs/plan.md` の第5段階。

## Global Constraints

`docs/plan.md` の Global Constraints をすべて引き継ぐ。加えて：

- 読み上げは `ja-JP`・速さ `0.9`。「しゅっぱつ！」を押したときに解禁する。絵文字と（かっこ の中の漢字）は読まない。`display`（大きく出す字）は読まない（答えが分かってしまうため。読むのは `speakText`、なければ `text`）。
- 自動読み上げは `settings.autoSpeak`、効果音は `settings.sound` に従う。🔊 ボタンは設定に関係なく いつでも読む。
- 効果音は やさしく。不正解の音はブザーにしない（間違えても失うものがない、の方針）。
- コレクションの ID は一度決めたら変えない：電車 `futsu` `kaisoku` `tokkyu` `sl` `shinkansen` `kiiro` `shindai` `linear`、車 `vehicle-fire` `vehicle-ladder` `vehicle-ambulance` `vehicle-police` `vehicle-digger` `vehicle-crane`。`save.selectedTrainId` にはこの ID を入れる。
- 電車・車の絵は自作の SVG。実在車両のロゴ・写真・キャラクター（番組・おもちゃ）は使わない。
- 子ども向けの文は ひらがな＋わかち書き（電車の名前の カタカナ・「SL」は そのまま）。

## Review Focus

1. **問題を次々に進めて読み上げが重なる** → 新しく読むときは前の読み上げを止める。→ Task 33 のテスト `speak は 前の読み上げを止めてから読む`
2. **読み上げのない環境**（古いブラウザ・テスト用ブラウザ・音声なし）→ 何も起きず、落ちない。効果音も同じ。→ Task 33 のテスト `speechSynthesis が ない環境では 何もしない`・`AudioContext が ない環境では 何もしない`
3. **読み上げで答えを言ってしまう**（かんじの よみ・かげ あて・大きく出す字）→ 読むのは `speakText` か `text` だけ。→ Task 33 のテスト `かんじの よみの 読み上げに こたえが 入らない`
4. **選んでいた電車が見つからない・まだ なかまでない**（古いセーブ・データの変更）→ ふつう でんしゃ で走る。→ Task 32 のテスト `selectedCollectible は 知らない ID・まだの車なら ふつう でんしゃ`
5. **れんしゅう（まちがえた もんだいを もういちど）や同じ駅の やりなおしで、なかまの演出がまた出る** → 前と後で増えたものだけ出す。★が変わらなければ何も出ない。→ Task 32 のテスト `newlyCollected は 増えたぶんだけ、同じ save なら 空`、Task 31 のテスト `newlyOpenedStations`

---

### Task 31: 新幹線の出題と 開いた新幹線の駅

**Files:**
- Modify: `src/data/areas/kansai.ts`（新幹線 6 駅の `source`）、`src/domain/unlock.ts`
- Test: `src/domain/unlock.test.ts`、`src/data/contentCheck.test.ts`

**Interfaces:**
- Consumes: `isStationUnlocked`（unlock.ts）、`totalStars`（stars.ts）、`resolveMixedCandidates`（quiz.ts）
- Produces: `newlyOpenedStations(before: SaveData, after: SaveData, lines: readonly Line[]): Station[]` — `kind: 'shinkansen'` の路線だけを見て、before では閉じていて after では開いている駅を路線の順で返す。★の合計はそれぞれの save から `totalStars` で数える。

- [ ] **Step 1: 失敗するテストを書く**（unlock.test.ts。builtInLines を使う）
  - `newlyOpenedStations は ★の合計が 10 に とどいた回だけ 京都を返す`：before＝JR 3 駅に★3（合計 9）、after＝before に蛍池 ★1 を足す（合計 10）→ `['shinkansen.kyoto']`。after と after を比べると `[]`。
  - `newlyOpenedStations は ふつうの路線の 次の駅を 返さない`：before＝空、after＝`jr-kyoto` の 1 駅目 ★1 → `[]`。
  - contentCheck.test.ts `しんかんせんの駅は 5 問 作れる、むずかしめの駅は 後ろ半分だけ`：3 路線を `unlockedUpTo` で全部開け、★合計 100 の save で、6 駅とも `buildQuiz` が 5 問。`shinkansen.shin-kobe` の `resolveMixedCandidates` に `jr-kyoto` の 1 駅目（`stations[0]`）が入らず、`shinkansen.kyoto` には入る。
- [ ] **Step 2: 失敗を確認** — Run: `npx vitest run src/domain/unlock.test.ts src/data/contentCheck.test.ts` / Expected: FAIL（`newlyOpenedStations` がない、新幹線の駅は 0 問）
- [ ] **Step 3: 実装** — 京都・新大阪は `{ kind: 'mixed', lineIds: ['jr-kyoto', 'hankyu-kyoto', 'osaka-monorail'], range: 'all' }`、新神戸〜相生は同じ lineIds で `range: 'upper-half'`。`newlyOpenedStations` を unlock.ts に足す。
- [ ] **Step 4: 通ることを確認** — Run: `npm test` / Expected: PASS
- [ ] **Step 5: コミット** — `feat: open shinkansen stations with mixed questions`

### Task 32: コレクションのデータと なかまの判定

**Files:**
- Create: `src/data/trains.ts`、`src/domain/collection.ts`、`src/domain/collection.test.ts`
- Modify: `src/state/reducer.ts`（`selectTrain`・`openCollection`、`ResultInfo.starsBefore`、Screen に `{ name: 'collection' }`）、`src/state/reducer.test.ts`

**Interfaces:**
- Consumes: `VehicleId`・`vehicles`（Task 26）、`totalStars`、駅の `source.rules[].vehicle`（Task 29 の蛍池〜沢良宜）
- Produces:
  - `type Collectible = { id: string; kind: 'train' | 'vehicle'; name: string; unlock: { totalStars: number } | { vehicle: VehicleId } }`
  - 親計画の `newlyUnlockedTrains(before: number, after: number)` は、車が★の合計ではなく駅の★で増えるため `newlyCollected`（save どうしを比べる）に置きかえる
  - `collectibles: readonly Collectible[]`（電車 8 → 車 6 の順。電車：`futsu` ふつう でんしゃ 0、`kaisoku` かいそく 10、`tokkyu` とっきゅう 25、`sl` SL 45、`shinkansen` しんかんせん 70、`kiiro` きいろい てんけんしゃ 100、`shindai` しんだい とっきゅう 130、`linear` リニア 160。車：`vehicle-fire`〜`vehicle-crane`、名前は `vehicles[id].name`）
  - `vehicleStationIds(vehicle: VehicleId, lines: readonly Line[]): string[]`（generator の rule に その vehicle がある駅）
  - `isCollected(c: Collectible, save: SaveData, lines: readonly Line[]): boolean`（電車は★の合計、車は `vehicleStationIds` のどれかで★1 以上）
  - `newlyCollected(before: SaveData, after: SaveData, lines: readonly Line[]): Collectible[]`（`collectibles` の順）
  - `selectedCollectible(save: SaveData, lines: readonly Line[]): Collectible`
  - reducer：`{ type: 'selectTrain'; id: string }`（`save.selectedTrainId` を入れる）、`{ type: 'openCollection' }`（screen `collection`）、`ResultInfo.starsBefore: Record<string, Stars>`（終わる前の `save.stars`）

- [ ] **Step 1: 失敗するテストを書く**（collection.test.ts、builtInLines を使う）
  - `電車の ID は重ならず、しきい値は 0 から 大きくなる順`
  - `はたらく くるまは どれも 1 駅以上で しゅつどうする`：6 台とも `vehicleStationIds` が 1 つ以上、`vehicle-fire` に `osaka-monorail.hotarugaike` と `osaka-monorail.banpaku-kinen-koen`
  - `★の合計で電車が なかまに なる`：合計 9 で `kaisoku` は false、10 で true
  - `しょうぼうしゃは 蛍池で ★1 を とると なかま`：蛍池 ★0 → false、★1 → true
  - `newlyCollected は 増えたぶんだけ、同じ save なら 空`
  - `selectedCollectible は 知らない ID・まだの車なら ふつう でんしゃ`：`'nozomi'` → futsu、蛍池 ★0 で `'vehicle-fire'` → futsu、★1 なら vehicle-fire
  - reducer.test.ts：`selectTrain は selectedTrainId を変える`、`駅が終わると result に starsBefore が入る`（終わる前の stars と等しい）
- [ ] **Step 2: 失敗を確認** — Run: `npx vitest run src/domain/collection.test.ts src/state/reducer.test.ts` / Expected: FAIL
- [ ] **Step 3: 実装** — 上の Interfaces どおり。`collection.ts` は `src/data/trains.ts` を読む。
- [ ] **Step 4: 通ることを確認** — Run: `npm test` / Expected: PASS
- [ ] **Step 5: コミット** — `feat: add train and working-vehicle collection logic`

### Task 33: 読み上げと効果音

**Files:**
- Create: `src/audio/speech.ts`、`src/audio/speech.test.ts`、`src/audio/sound.ts`、`src/audio/sound.test.ts`、`e2e/speech.spec.ts`
- Modify: `src/domain/quiz.ts`（`answerLabel` を QuizScreen から移して export）、`src/screens/StartScreen.tsx`、`src/screens/QuizScreen.tsx`

**Interfaces:**
- Consumes: `Question`、`mapTargetLabel`
- Produces:
  - `cleanForSpeech(s: string): string` — 絵文字（`\p{Extended_Pictographic}` と `️`）と `（…）` を消し、空白をまとめる
  - `questionSpeech(q: Question): string` — `cleanForSpeech(q.speakText ?? q.text)`
  - `feedbackSpeech(q: Question, correct: boolean): string` — 正解：`せいかい！`＋（map_tap の `successText`）＋解説。不正解：`ざんねん。こたえは ${answerLabel(q)}。`＋解説。どちらも `cleanForSpeech` を通す
  - `pickJapaneseVoice<V extends { lang: string; localService: boolean }>(voices: readonly V[]): V | undefined` — `lang` が `ja` で始まるもの、`localService` を優先
  - `createSpeaker(env: { synth?: SpeechSynthesisLike; Utterance?: new (text: string) => UtteranceLike }): { speak(text: string): void; unlock(): void; stop(): void }`、既定のもの `speaker`（window から作る）
  - `noteFreq(note: string): number`（`'A4'` → 440、平均律）
  - `SOUNDS: Record<'correct' | 'wrong' | 'clear' | 'unlock', { note: string; beats: number }[]>`
  - `createPlayer(makeContext?: () => AudioContextLike): { play(name: keyof typeof SOUNDS): void; playNotes(notes: { note: string; beats: number }[], bpm?: number): void; unlock(): void }`、既定のもの `player`
  - `answerLabel(q: Question): string`（quiz.ts）

- [ ] **Step 1: 失敗するテストを書く**
  - speech.test.ts
    - `questionSpeech は 絵文字と かっこ を読まない、display を読まない`：`{ text: '🚓 どろぼうだ！', … }` → `'どろぼうだ！'`、`display: '山'` の問題は `'山'` を含まない
    - `かんじの よみの 読み上げに こたえが 入らない`：`kanji-reading` を 200 シード、`questionSpeech(q).split(/[\s「」、。？！]+/)` に `q.answer` がない
    - `feedbackSpeech は 地図の答えを ひらがなで、漢字の かっこ を読まない`：えひめけん の不正解 → `えひめけん` を含み `愛媛県` を含まない
    - `speak は 前の読み上げを止めてから読む`：にせの synth が `['cancel', 'speak']` を記録、utterance の `lang` は `ja-JP`、`rate` は `0.9`
    - `speechSynthesis が ない環境では 何もしない`：`createSpeaker({}).speak('あ')` が例外を出さない
    - `pickJapaneseVoice は 日本語の 端末内の声を えらぶ`
  - sound.test.ts
    - `noteFreq`：`A4` 440、`C4` 261.63、`C5` 523.25（±0.01）
    - `SOUNDS の音は ぜんぶ 読める、不正解の音は 短く 低め`：wrong の合計 ≤ 2 拍、どの音も correct のいちばん低い音より低い
    - `AudioContext が ない環境では 何もしない`：`createPlayer(undefined).play('correct')` が例外を出さない
  - e2e/speech.spec.ts（`addInitScript` で `window.speechSynthesis` を にせものにし、読んだ文を `window.__spoken` にためる）
    - `よみあげ ON なら 問題が出たときに 読む`：autoSpeak true で JR 1 駅目へ → `__spoken` の最後が 問題文（絵文字なし）
    - `よみあげ OFF でも 🔊 で読む`：autoSpeak false → 出たときは読まない、`speak-button` で読む
    - `こたえると 解説を読む`：autoSpeak true、こたえたあと `__spoken` の最後が `せいかい！` か `ざんねん。` で始まる
- [ ] **Step 2: 失敗を確認** — Run: `npx vitest run src/audio` / Expected: FAIL（モジュールがない）
- [ ] **Step 3: 実装** — speech.ts・sound.ts を上の Interfaces どおりに。sound の音色は sine か triangle、音量は小さめ、音の終わりを なだらかに。StartScreen の「しゅっぱつ！」で `speaker.unlock()` と `player.unlock()`。QuizScreen：問題が出たら（`session.index` が変わったら）autoSpeak のとき `questionSpeech` を読む。問題文の横に 🔊 ボタン（`data-testid="speak-button"`、64px 以上）。こたえたら sound のとき `correct`/`wrong` を鳴らし、autoSpeak のとき 350ms 後に `feedbackSpeech` を読む。クイズを出るときは `speaker.stop()`。
- [ ] **Step 4: 通ることを確認** — Run: `npm test`、`npx playwright test` / Expected: PASS
- [ ] **Step 5: コミット** — `feat: read questions aloud and add sound effects`

### Task 34: 電車と車の絵・コレクション画面・進み具合バー

**Files:**
- Create: `src/components/VehicleArt.tsx`、`src/screens/CollectionScreen.tsx`
- Modify: `src/App.tsx`（`collection` 画面）、`src/components/ProgressTrack.tsx`、`src/screens/QuizScreen.tsx`（runner に選んだ車）、`src/screens/HomeScreen.tsx`（`collection-button`。並べ方は Task 36 で変える）、`e2e/flow.spec.ts`

**Interfaces:**
- Consumes: `collectibles`・`isCollected`・`selectedCollectible`・`vehicleStationIds`（Task 32）、`selectTrain`・`openCollection`
- Produces: `VehicleArt(props: { id: string; size?: number; silhouette?: boolean })`（横向き・右向き、viewBox `0 0 160 80`、`data-testid="art-<id>"`）、`ProgressTrack` の props に `runnerId: string`（runner に `data-testid="runner"` と `data-runner=<id>`）

- [ ] **Step 1: 失敗する e2e を書く**
  - `集めた車を えらぶと 進み具合バーを 走る`：蛍池 ★1 を seed → ホームの `collection-button` → `collect-vehicle-fire` を押す → JR 1 駅目を始める → `runner` の `data-runner` が `vehicle-fire`
  - `まだの電車は えらべない`：`collect-kaisoku` が disabled、`ほし 10こで なかまに なるよ` が見える
- [ ] **Step 2: 失敗を確認** — Run: `npx playwright test` / Expected: 2 failed
- [ ] **Step 3: 実装**
  - VehicleArt：14 種それぞれ形と色で見分けがつく絵（ふつう＝銀に青の帯、かいそく＝銀にオレンジの帯、とっきゅう＝白に赤・丸い先頭、SL＝黒・えんとつ・赤い車輪、しんかんせん＝白に青・長い鼻、きいろい てんけんしゃ＝黄色に青の帯・長い鼻、しんだい とっきゅう＝青に金の帯、リニア＝白・とても長い鼻・車輪なし、しょうぼうしゃ＝赤・小さい はしご・赤いランプ、はしごしゃ＝赤・長い はしご、きゅうきゅうしゃ＝白に赤の帯・ランプ、パトカー＝白と黒・赤いランプ、ショベルカー＝黄色・アームとバケット・キャタピラ、クレーンしゃ＝黄色・長いアームと フック）。文字やロゴは描かない。`silhouette` のときは全部 `#1f2937`。
  - CollectionScreen：「◀ ホームへ」、見出し「でんしゃ コレクション」、「でんしゃ」と「はたらく くるま」の 2 段。カード（`collect-<id>`、高さ 64px 以上）：なかまなら絵と名前、押すと `selectTrain`、選んでいるカードは わくと「のってる！」。まだなら かげの絵と、電車は `ほし ${n}こで なかまに なるよ`、車は `${駅の よみ を「・」でつなぐ}で ほしを とると なかまに なるよ`、押せない。
  - ProgressTrack：🚃 のかわりに `VehicleArt`（`selectedCollectible` の ID）。
- [ ] **Step 4: 通ることを確認** — Run: `npm test`、`npx playwright test` / Expected: PASS
- [ ] **Step 5: コミット** — `feat: add vehicle art, collection screen and runner`

### Task 35: リザルトの演出（紙吹雪・スタンプ・なかま・新幹線）

**Files:**
- Create: `src/components/UnlockCelebration.tsx`
- Modify: `package.json`（`canvas-confetti`、`@types/canvas-confetti`）、`src/screens/ResultScreen.tsx`、`src/screens/LineScreen.tsx`（★1 以上の駅に スタンプ）、`src/index.css`（スタンプの keyframes）、`e2e/flow.spec.ts`

**Interfaces:**
- Consumes: `ResultInfo.starsBefore`、`newlyCollected`（Task 32）、`newlyOpenedStations`（Task 31）、`VehicleArt`（Task 34）、`player`・`speaker`・`cleanForSpeech`（Task 33）
- Produces: `UnlockCelebration(props: { items: ({ kind: 'collectible'; c: Collectible } | { kind: 'station'; station: Station })[]; onRide: (id: string) => void; onDone: () => void })` — 1 枚ずつ出す（`unlock-card`、`unlock-ride`（なかまのときだけ）、`unlock-next`）

- [ ] **Step 1: 失敗する e2e を書く**（地図の駅は `data-target` と既存の `tapPref` で 全問正解できる）
  - `蛍池を クリアすると しょうぼうしゃが なかまに なる`：`unlockedUpTo { 'osaka-monorail': 2 }` で蛍池を全問正解 → `unlock-card` に「しょうぼうしゃ」→ `unlock-ride` → save の `selectedTrainId` が `vehicle-fire`
  - `★が 10 に とどくと かいそく・しょうぼうしゃ・きょうと の順に出る`：JR 1〜3 駅 ★3（合計 9）を seed、蛍池を全問正解 → カードが かいそく → しょうぼうしゃ → きょうと の順（`unlock-next` で進む）
  - `クリアした駅に スタンプ`：上のあと路線画面で `stamp-osaka-monorail.hotarugaike` が見える
- [ ] **Step 2: 失敗を確認** — Run: `npx playwright test` / Expected: 3 failed
- [ ] **Step 3: 実装** — ★1 以上かつ れんしゅうでない：紙吹雪（canvas-confetti を 2 回）、駅スタンプ（赤い丸わくに駅名。押すような動き）、`clear` の音。★0 は今のまま（やさしい文だけ）。なかま・新幹線の駅：`newlyCollected({ ...save, stars: r.starsBefore }, save, builtInLines)` → `newlyOpenedStations(...)` の順で `UnlockCelebration` に渡す。文は `${name}が なかまに なったよ！`、`しんかんせん ${nameKana}えきが ひらいたよ！`。カードごとに `unlock` の音、autoSpeak なら文を読む。「のる！」で `selectTrain`。路線画面は★1 以上の駅に小さな赤いスタンプ（`stamp-<stationId>`）。
- [ ] **Step 4: 通ることを確認** — Run: `npm test`、`npx playwright test` / Expected: PASS
- [ ] **Step 5: コミット** — `feat: celebrate station clears and new collection members`

### Task 36: ホームの関西路線図

**Files:**
- Create: `src/data/areas/kansaiMap.ts`、`src/data/areas/kansaiMap.test.ts`、`src/components/RouteMap.tsx`
- Modify: `src/screens/HomeScreen.tsx`

**Interfaces:**
- Consumes: `builtInLines`、`isStationUnlocked`、`selectedCollectible`・`VehicleArt`
- Produces: `kansaiRouteMap: { viewBox: [number, number, number, number]; routes: { lineId: string; points: [number, number][]; labels: { stationId: string; at: [number, number] }[] }[] }`

- [ ] **Step 1: 失敗するテストを書く**（kansaiMap.test.ts）
  - `どの路線にも 線がある、ラベルの駅は その路線の駅`：builtInLines の 4 路線すべてに route があり、`labels[].stationId` がその路線の駅、点とラベルが viewBox の中
  - `新幹線は 6 駅すべてに ラベル`
- [ ] **Step 2: 失敗を確認** — Run: `npx vitest run src/data/areas/kansaiMap.test.ts` / Expected: FAIL
- [ ] **Step 3: 実装**
  - 路線図：地理に だいたい合わせる（京都が右上、大阪が下、神戸・姫路・相生が左）。JR京都線と阪急京都線が京都〜大阪を並んで走り、モノレールが大阪空港から門真市へ横切って南茨木あたりで交わり、新幹線が京都から新大阪・相生へ。主な駅だけ名前（JR：京都・高槻・大阪、阪急：京都河原町・桂・高槻市・大阪梅田、モノレール：大阪空港・千里中央・南茨木・門真市、新幹線：6 駅）。
  - RouteMap：路線は路線色の太い線。路線ごとに路線名の大きなボタン（`line-<lineId>`、64px 以上。既存 e2e はこれを押す）。新幹線の京都がまだ開いていなければ、線を点線にして 🔒。選んだ車（`home-runner`）が JR京都線の上を ゆっくり行き来する。
  - Home：上に ⭐合計・選んだ車の小さな絵・🔊 ボタン、真ん中に路線図、下に「でんしゃ コレクション」（`collection-button`）。今の路線ボタンの一覧は消す。
- [ ] **Step 4: 通ることを確認** — Run: `npm test`、`npx playwright test` / Expected: PASS（既存 e2e は `line-<lineId>` で通る）
- [ ] **Step 5: コミット** — `feat: draw Kansai route map on home`

### Task 37: 確認と引き継ぎ

- [ ] `npm test`・`npm run build`・`npx playwright test` の出力を確認
- [ ] ブラウザの iPad サイズ（1080×810）で目視：ホームの路線図と走る車、コレクション、クイズの 🔊 と runner、リザルトの紙吹雪・スタンプ・なかまのカード、新幹線の駅。ユーザーのセーブは触る前に退避し、終わったら戻す
- [ ] 読み上げが「しゅっぱつ！」のあとに鳴ることは e2e（にせの speechSynthesis）で確認済み。本物の声は iPad 実機で第8段階に確かめる、と handoff に書く
- [ ] `docs/handoff.md` を第6段階へ更新してコミット — `docs: update handoff for phase 6`
