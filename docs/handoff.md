# 引き継ぎメモ（2026-12-17 時点・第9段階まで）

新しいセッションで最初にこのファイルを読んでもらう。

> 個人的な前提は `docs/private/profile.md`（この PC だけ・git に入れない）にある。公開する docs には書かない。push の前に必ず `npm run check:public`。

## プロジェクト
小学校入学前後の子ども向け、iPad で動く鉄道すごろく風の学習 PWA「まなびれっしゃ」（仮称）。
- 設計書：`docs/design.md`（元の設計書を 子ども向けに調整済み）
- 作業フォルダ：`C:\dev\manabi-train`（同期フォルダの外に置く。node_modules の同期・ロックを避けるため）
- スマホの Claude アプリから Remote Control で指示できるようにする（PC が起きている間だけ）

## 決まっていること（ヒアリング結果）
- 子ども：小学校入学前後。文字は読める。2桁のたし算・ひき算ができる。日本地図・世界地図は図鑑やパズルである程度知っている。知識に偏りがあるので、遊ばせながら難易度を調整していく
- 興味：乗り物（特に鉄道）、サッカー、野球、恐竜、虫 → さんすうの文章問題のテーマに使う
- モチーフ：鉄道（路線＝単元、駅＝ステージ）
- v1 の教科：さんすう・こくご・にほんちず（世界地図は v2）＋ 保護者が問題を足す「おうち線」
- さんすう：単純な計算だけでなく、問題文に工夫のある文章問題を入れる
- 読み上げ：入れる。自動読み上げの ON/OFF は子どもの画面からも切り替えられる
- 問題の追加・削除：アプリ内の保護者画面で行う
- 公開：GitHub Pages（https）→ iPad の Safari で「ホーム画面に追加」。GitHub アカウントはユーザー本人が用意する（まだ確認していない）

## 環境
- Windows 11 / PowerShell 5.1
- Node.js v26.15.0、npm 11.21.3、Git 2.56.1 を winget で入れた
  - 古いターミナルでは PATH が反映されていないことがある。そのときはターミナルを開き直す
- Superpowers プラグインはアカウントで有効にした（このセッションから使える想定）

## 2026-12-10 の追加決定（設計書は確定済み）
- 路線は実在の関西の路線・全駅：さんすう＝JR京都線（17駅）、こくご＝阪急京都線（28駅）、にほんちず＝大阪モノレール本線（14駅）、全教科ミックス＝東海道・山陽新幹線 京都〜相生（6駅）
- 得意・不得意の差は、保護者画面の「この駅まで開ける」で調整
- 特別路線（親子で作る）は何本でも作れる。路線ごとに「こどもが とく／おとなが とく」
- 将来：音楽・理科・世界地図、飛行機・宇宙の路線図、問題の更新。仕組みは設計書5章

## 進み具合（2026-12-11）
- 第1段階（骨組み）・第2段階（さんすう：JR京都線 17駅）・第3段階（こくご：阪急京都線 28駅）・第4段階（にほんちず：大阪モノレール 14駅）・第5段階（新幹線・読み上げ・効果音・コレクション・演出・路線図）・第6段階（特別路線：もんだいを つくる）・第6.5段階（ふりがな）・第7段階（保護者画面）完了。単体テスト 348件・e2e 51件が通過
- 第7段階で足したもの（設計メモ `docs/specs/2026-12-11-parent-screen-design.md`）：
  - 入口：ホーム右上の 🔧 を 3 秒 長押し（`src/components/LongPressButton.tsx`、輪が満ちる）→ 6〜9 の かけ算（`src/screens/PasscodeScreen.tsx`。まちがえると 別の問題）
  - 保護者画面 `src/screens/ParentScreen.tsx`：左の 6 タブ（`src/screens/parent/*Tab.tsx`）。保護者画面は 漢字で書き、押す所は 44px 以上
    - 学習状況：路線ごとの ★・回数・正答率（保存データの新しい欄 `stationStats`。本番だけ数える）
    - にがて：3 回以上 答えた問題を 正答率の低い順に 20 件。固定問題は ここから「出さない」にできる
    - 問題：駅ごとの一覧。list の駅は 1 問ずつ「出さない」（出せる問題の数も出る）。自動で作る駅は 種類ごとの 例と 正答率だけ
    - 駅の開放：路線ごとに「◯駅目まで」を選ぶ（`unlockedUpTo`）
    - 特別路線：名前・色・答える人・駅の名前・問題の 直す／消す（読み上げ文もここで入れる）・路線を消す。消すときは 確認
    - 設定：出題数 3/5/7・自動読み上げ・効果音、バックアップ（書き出し＝共有シート、なければ ダウンロード。読み込みは 中身を確かめてから 確認して置きかえ）、進捗リセット（2 回確認。特別路線・出さない・設定は残る）、地図の出典
  - 計算は `src/domain/parent.ts`（パスコード・表・にがて・例題）と `src/domain/backup.ts`（書き出し・読み込み・リセット）。保存の変更は reducer のアクション
  - ★は 駅 ID ごとに記録している。組みこみの 駅 ID を変えると その駅の★が 見えなくなるので、駅を作りかえるときは 引き継ぎも 作る
- 第6.5段階で足したもの（設計メモ `docs/specs/2026-12-11-furigana-design.md`）：
  - 組みこみの問題は 漢字まじり＋ふりがな（図鑑ふう）。データには `{漢字|よみ}` と書く。カタカナ・数字は そのまま
  - しくみ `src/domain/ruby.ts`（parseRuby・rubyPlain・rubyReading・ruby・hasBareKanji・isValidRuby）、表示 `src/components/RubyText.tsx`。読み上げは よみだけ、字の大きさの判定は 漢字の面で数える。ふりがなは 0.45em（12px より小さくしない）
  - 対象：県・地方の ほのめかし・うんちく、出動の文、かげ あて、文章題、新幹線クイズ、はんたい・なかま。**こくごの 字の問題（カタカナ・かんじの よみ・かんじの ことば）には 付けない**（答えが見えるため）。UI の文言・特別路線の問題・駅名・地図の文字も対象外
  - 県の表・はんたい・なかまの表は 区切りを `|` から `#` に変えた（`|` は記法で使うため）
  - 書き直し前の ひらがなを `*Before.fixture.ts` に残し、読みが 変わっていないことを テストで確かめている。文を わざと言いかえたら fixture も直す
  - 読みの一覧：`docs/specs/furigana-readings.md`（まぎらわしい読み・漢字えらびが先頭）。**ユーザーに見てもらう予定**
- 第6段階で足したもの：
  - 特別路線のロジック `src/domain/customLines.ts`：保存データから路線を組み立てる `buildCustomLines`、組み込み＋特別路線の `allLines(save)`・`allQuestions(save)`（画面はこれを使う）、5 問で駅 1 つ（`STATION_SIZE`）、したがきの確認 `validateDraft`
  - 作る画面 `src/screens/MakeScreen.tsx`：ろせん → かたち → もんだいぶん → こたえ → せつめい → ほぞん →（5 問目なら）駅の名前。手順ごとに 足りないと「つぎへ」を押せない
  - ホームの路線図の下に 特別路線のボタンと「🛠 もんだいを つくる」。えらぶ もんだい は 2〜4 択で、出すたびに 順番をまぜる
  - おとなが とく線：★は合計に入らず、リザルトは名前なしで★だけ（なかま・新幹線の演出なし）
  - 子ども側からは 消す・直す ができない（第7段階の保護者画面で）
- 第5段階で足したもの：
  - 新幹線 6駅：`src/data/areas/kansai.ts` の SUBJECT_LINES・ALL（京都・新大阪＝全範囲）・HARD（新神戸〜相生＝後半）。開いた駅は `src/domain/unlock.ts` の newlyOpenedStations
  - コレクション：`src/data/trains.ts`（電車 8・はたらく くるま 6。電車は ほしの合計、車は モノレールの しゅつどう駅で ★1 以上）、`src/domain/collection.ts`、画面 `src/screens/CollectionScreen.tsx`、絵 `src/components/vehicleArtTable.tsx`（自作 SVG）と `VehicleArt.tsx`
  - 読み上げ `src/audio/speech.ts`（Web Speech API、ja-JP、速さ 0.9。絵文字・かっこ内は読まない）、効果音 `src/audio/sound.ts`（Web Audio で合成）。どちらも「しゅっぱつ！」で有効にする
  - 演出：リザルトの紙吹雪（canvas-confetti）・駅スタンプ・なかまカード `src/components/UnlockCelebration.tsx`、路線画面のスタンプ
  - ホームの関西路線図：`src/data/areas/kansaiMap.ts`（座標・駅名の位置）と `src/components/RouteMap.tsx`（選んだ車が JR の線を走る）
  - 地図の始めの範囲 `src/maps/startView.ts`：押す県が 24px 未満なら 地方 → 県のまわり の順に拡大して始める。大きさは外接矩形ではなく 面積から（細長い 沖縄・長崎のため）
  - 1回のクイズで同じ県・同じ問題を出さない（`src/domain/quiz.ts` の sameKey）
- 地図のデータ：`src/maps/japanMap.ts`（`npm run build:map` で jpn-atlas＝国土地理院 地球地図日本 から作る。沖縄は 1.6倍の枠で九州の左下、遠い島は省略。出典は `public/maps/LICENSE.md`）、県と地方の表 `src/data/prefectures.ts`（よみ・県庁所在地・ほのめかし hint・うんちく trivia）、しゅつどうする車 `src/data/vehicles.ts`、しんかんせん クイズ `src/data/questions/shinkansen.ts`（16問）
- こくごのデータ表：`src/data/kana.ts`（かな）、`src/data/words.ts`（カタカナの ことば・かんじの ことば）、`src/data/kanji.ts`（小1 80字・小2 160字、配当表と一致をテストで確認）、固定問題 `src/data/questions/japanese.ts`（はんたい 18問・なかま 16問）
- 実行方法は「このセッションで実装」（superpowers:executing-plans）。経過は git log を見る
- 開発サーバー：`npm run dev`（ブラウザペインは `.claude/launch.json` の dev）。テスト：`npm test`、`npx playwright test`

## 実装中に決めたこと（第1〜4段階）
- main ブランチで直接作業（リモートなし）。git の名前・メールはこのリポジトリだけの設定
- 文章題の「どっちが…」は答えが数なので「みかたの ほうが なんてん おおい？」の形に言いかえた
- 助数詞（ほん・ひき）は数で読みを変える（3ぼん・6ぽん・3びき など）。「にん」は 3 以上だけ使う
- 「つぎの えきへ」は次の駅のカードを開いた状態で路線画面に戻る
- かんじの出題する よみ は子ども向けに選んだ（ようびの字は げつ・か・すい…、大・小は だい・しょう、動詞・形容詞は 送りがなの前まで：はい・あか など）。表の 1 行を直せば変えられる
- かんじの ことばには 小3以上の字も入れた（駅・鉄・泳・館：電車や町で見る ことばなので）
- 地図の問題は「しゅつどう！」形式：車（🚒🚑🚓🚜🏗️）が問題文に出て、正解するとその県に車がぽんっと出て「けしとめた！」など。キャラクターは使わず一般的な車だけ
- 県の問題は半分くらい ほのめかし つき（「いよかんが とれる えひめけん」）。答えのあとには必ず うんちくを出す（地方の問題・かげ あて・しんかんせんも同じ）
- 地図は 1本指で移動・2本指で拡大・タップで選ぶ。「🗾 もとに もどす」で始めの範囲へ。地方の問題はその地方を大きく出す（いちばん小さい県も 24px 以上をテストで確認）
- カタカナの パトカー・ブルドーザーは「はたらく くるま」の仲間に移した（記録は そのまま使える）。文章題にも しょうぼうしゃ などの問題を足した（長岡京）
- 開発サーバーが古いモジュールを出して真っ白になることがある（ファイルを大きく変えたあと）。サーバーを立ち上げ直せば直る
- iPad の 実機確認（Task 56 の 1〜9）は 全部 動いた（2026-12-12）。読み上げの 声と 速さも 確認済み
- 実機で 見つかった こと：画面全体を 2 本指で 拡大すると、別の アプリから 戻っても 拡大が 残る（iPad の ホーム画面アプリの くせ）。画面全体の 拡大を 止めた（viewport の maximum-scale=1・user-scalable=no、html の touch-action: pan-x pan-y、gesturestart/gesturechange を 止める）。地図の 中の 拡大は 地図が 自分で あつかうので そのまま。テストは e2e/zoom.spec.ts
- 後回しの小さな点：日本全体の地図は まわりの余白が少し大きい（2本指で拡大できるので そのまま）。AppState.tsx の useApp を別ファイルに分ける（開発中のホットリロード用）

## 第9段階：好きな ものの 話を 今の 駅に まぜる（2026-12-17）
- 設計 `docs/specs/2026-12-17-interest-theme-design.md`、計画 `docs/plans/phase-9.md`。ユーザーが「今の 駅に まぜる（B）」と「好きな もの 全般」を 決めた。
- テーマ：新幹線・電車（2 倍 出やすい）、はたらく くるま、サッカー、野球、恐竜、虫。表と 文は `src/generators/themes.ts`。
- 計算だけの 駅（JR京都線 大阪〜高槻・島本・山崎）は、ルールに `themed: true`。3 問に 1 問くらい、同じ 数・同じ 答えの まま 1 行の 話に なる。
  - 同じ テーマは 2 問 続かない（`buildQuiz`）。
  - 苦手の 記録（templateId）は 今の まま。
- 文章題を 15 個 足した（story.train.4〜8 ほか）。
- こくごに 足した もの：
  - カタカナ：新しい なかま rail（南方）、スポーツ・恐竜・虫
  - かんじの ことば：東京・名古屋・化石 など
  - はんたい・なかま：末尾に 3 つずつ
- ちずの 都道府県の 駅（`themed: true`）：新幹線が 止まる 県なら、3 問に 1 問くらい「🚄 のぞみで ○○へ！」。表は `src/data/shinkansenStops.ts`。
- 決めた こと：
  - 数え方に「人」は 使わない（1・2・4 人で 読みが 変わる）。
  - 読み上げの 文に 絵文字を 入れない。
  - かんじの ことばの 問題には ふりがなを つけない（読みを 当てる 問題だから）。
- 確かめた 事実：
  - はやぶさ 10 両 ＋ こまち 7 両（JR東日本）
  - のぞみ 16 両（JR西日本 おでかけネット）
  - ひかりが 岐阜羽島に 止まる（時刻表）

## あとで調整する問題（ユーザーの要望）
- **ふりがなの 読み・漢字えらびの確認**：`docs/specs/furigana-readings.md` を一緒に見る（「個」を かなに もどす か、「寝る」など 小学校で習わない漢字を かなにするか、など）
- **かんじの よみ（阪急 正雀〜上牧・西京極〜烏丸）が「ただの勉強」になっている（2026-12-10）**。遊びの工夫を入れたい。中身の調整は後日、一緒に決める。たたき台の案：
  - 駅名の中から探す：「大山崎」の中の「やま」は どれ？（乗っている電車・駅とつなげる）
  - かたちから当てる：絵（🏔️・🌧️・🐟）を見て、そこから できた かんじを選ぶ
  - かんじの たしざん：木＋木＝林、林＋木＝森、日＋月＝明、田＋力＝男
  - おはなしの中で：「でんしゃが えきに □まった」に入る かんじは？（電車・恐竜・虫の短い文）
  - 生成器 `kanji-reading` と表 `src/data/kanji.ts` はそのまま使え、出し方（問題の種類）を足す形で変えられる

## 次にやること
1. 第8段階は 終わり（公開 https://arhuvati.github.io/manabi-train/ 、iPad 確認 1〜9 OK、2 本指の 拡大を 止めた）。第9段階（好きな ものの 話・下の 節）は PC で コミット済み・まだ push して いない。push して iPad で 遊び、話の 割合（3 問に 1 問）や 文が 合って いるか 見る。GitHub に あるのは `main` だけ。これまでの 記録は PC の `archive/local-history` ブランチ（push しない）。アカウント名・noreply は `docs/private/profile.md`
2. 携帯や iPad で試すとき：`npm run build` のあと `npx vite preview --host 0.0.0.0 --port 5174` で 同じ Wi-Fi から http://<PC の Wi-Fi の IP>:5174/ を開ける（PC が起きている間だけ）
3. 各段階の終わりに verification-before-completion で、ブラウザの iPad サイズ表示で動作を確認する

## 公開の 手順（第8段階）
- しくみ：`main` に push すると `.github/workflows/deploy.yml` が テスト → `BASE_PATH=/<リポジトリ名>/` で build → GitHub Pages に公開。e2e は CI で回さない（PC で `npx playwright test` と `npm run test:pwa`）
- 検索よけ：`<meta name="robots" content="noindex, nofollow">`（robots.txt は `/manabi-train/` の下では 効かないので 置かない）。URL を知っている人だけが 開ける
- **push の前に 必ず `npm run check:public`**。禁止語の一覧は `docs/private/public-check.txt`（この PC だけ）。一覧が ないと 検査は 止まる。今の ファイルに 加えて、push される 全コミットの 中身・文・作者名も 調べる（後で 消した 行も 公開されるため）
- 初めての 公開：
  1. ユーザーが GitHub で 空の公開リポジトリ `manabi-train` を作る（README なし）。Settings → Pages → Source を「GitHub Actions」
  2. Settings → Emails の noreply アドレスと アカウント名を 教えてもらう。「Keep my email addresses private」「Block command line pushes that expose my email」を オンにすると 安心
  3. 公開用の 記録を 1 から 作る（これまでの 記録は push しない）：`git branch -m main archive/local-history` → `git checkout --orphan main` → `git config user.name/user.email` を アカウント名・noreply に → `git add -A` → `git commit -m "まなびれっしゃ 初版"`
  4. `npm run check:public`（作者も 調べる）が OK
  5. 送り先 `origin` は 登録済み。`git push -u origin main`（ログインは ユーザーが ブラウザで）。`archive/local-history` は push しない。push のあと `git ls-remote origin` に `main` だけが 出る
  - ブラウザに 戻る ログインが うまくいかない（127.0.0.1 に つながらない）ときは、コードを 入れる やり方：`git -c credential.gitHubAuthModes=device push` → 出た コードを https://github.com/login/device に 入れる。一度 通れば PC に 覚えられる
  6. Actions の 成功と `https://<アカウント名>.github.io/manabi-train/` を 確かめる。noindex は `curl.exe -s <URL> | Select-String robots`
- 初めての 公開が 失敗したら：
  - build（テスト・組み立て）で 落ちた → その ログを 見て 直し、もう一度 push
  - deploy で「Get Pages site failed」→ Settings → Pages → Source が「GitHub Actions」か 確かめる
  - deploy で「not allowed to deploy to github-pages」→ Settings → Environments → github-pages → Deployment branches に `main` を 入れる
  - 直したら Actions → 失敗した 実行 →「Re-run all jobs」、または Actions → deploy →「Run workflow」
- 公開の 版を 手元で 組み立てるときは PowerShell で `$env:BASE_PATH='/manabi-train/'; npm run build`（Git Bash だと `/manabi-train/` が Windows の パスに 書きかわって 壊れる）
- PWA：新しい版は 裏で 取ってきて、ホーム画面（か 起動画面）に いるときに 切りかわる（`src/pwa`）。アイコンを 変えたら `public/icon.svg` を直して `npm run build:icons`

## 注意点（設計時に気づいたこと）
- かんじ問題で問題文をそのまま読み上げると答えが分かってしまう → 問題ごとに `speakText` を持たせる
- iOS の読み上げは最初のタップのあとにしか鳴らない → 起動画面の「しゅっぱつ！」ボタンで有効にする
- 日本地図 SVG はフリー素材を同梱し、出典とライセンスを `public/maps/LICENSE.md` に書く。素材の候補とライセンスは実装時に確認する
- 外部 CDN・外部フォントは使わない（完全オフライン）。効果音は Web Audio で合成する
- 電車の絵は自作のシンプルな SVG（雰囲気は実在車両に寄せてよい。写真・ロゴ画像は取り込まない）
- 保護者画面のパスコードはかけ算（子どもには まだ解けない）
