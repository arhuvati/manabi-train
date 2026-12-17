// ことばの表。kata・word は一度決めたら変えない（苦手の集計キーに使う）

export type KatakanaWord = {
  kata: string
  hira: string
  category: 'vehicle' | 'work' | 'dino' | 'bug' | 'animal' | 'sports' | 'food' | 'rail'
}

function words<C extends string>(category: C, list: string): { kata: string; hira: string; category: C }[] {
  return list.split(' ').map((pair) => {
    const [kata, hira] = pair.split('/')
    return { kata, hira, category }
  })
}

export const katakanaWords: readonly KatakanaWord[] = [
  ...words('vehicle', 'バス/ばす タクシー/たくしー トラック/とらっく ヘリコプター/へりこぷたー ボート/ぼーと ヨット/よっと モノレール/ものれーる ケーブルカー/けーぶるかー'),
  // はたらく くるま（パトカー・ブルドーザーは 2026-12 に vehicle から移した。kata は同じなので記録はそのまま）
  ...words('work', 'パトカー/ぱとかー ブルドーザー/ぶるどーざー ショベルカー/しょべるかー ダンプカー/だんぷかー クレーン/くれーん ロードローラー/ろーどろーらー フォークリフト/ふぉーくりふと トラクター/とらくたー'),
  // 新幹線・線路の ことば（第9段階）
  ...words('rail', 'ホーム/ほーむ レール/れーる トンネル/とんねる ブレーキ/ぶれーき パンタグラフ/ぱんたぐらふ ドクターイエロー/どくたーいえろー ホームドア/ほーむどあ ダイヤ/だいや'),
  ...words('dino', 'ティラノサウルス/てぃらのさうるす トリケラトプス/とりけらとぷす ステゴサウルス/すてごさうるす プテラノドン/ぷてらのどん ブラキオサウルス/ぶらきおさうるす アンキロサウルス/あんきろさうるす スピノサウルス/すぴのさうるす パキケファロサウルス/ぱきけふぁろさうるす イグアノドン/いぐあのどん モササウルス/もささうるす アロサウルス/あろさうるす パラサウロロフス/ぱらさうろろふす'),
  ...words('bug', 'カブトムシ/かぶとむし クワガタ/くわがた カマキリ/かまきり バッタ/ばった トンボ/とんぼ セミ/せみ テントウムシ/てんとうむし ホタル/ほたる アリ/あり コオロギ/こおろぎ ミツバチ/みつばち ダンゴムシ/だんごむし'),
  ...words('animal', 'ライオン/らいおん パンダ/ぱんだ ゴリラ/ごりら キリン/きりん ペンギン/ぺんぎん コアラ/こあら カンガルー/かんがるー ラッコ/らっこ ゾウ/ぞう'),
  ...words('sports', 'サッカー/さっかー テニス/てにす ラグビー/らぐびー バレーボール/ばれーぼーる バスケットボール/ばすけっとぼーる ゴルフ/ごるふ スキー/すきー マラソン/まらそん ボクシング/ぼくしんぐ ゴール/ごーる キーパー/きーぱー シュート/しゅーと ホームラン/ほーむらん バット/ばっと グローブ/ぐろーぶ'),
  ...words('food', 'カレー/かれー ラーメン/らーめん パン/ぱん ハンバーグ/はんばーぐ ピザ/ぴざ ケーキ/けーき アイスクリーム/あいすくりーむ オムライス/おむらいす スパゲッティ/すぱげってぃ プリン/ぷりん'),
]

export type KanjiWord = { word: string; reading: string; category: 'vehicle' | 'play' | 'nature' | 'town' }

function kanjiWordList<C extends string>(category: C, list: string): { word: string; reading: string; category: C }[] {
  return list.split(' ').map((pair) => {
    const [word, reading] = pair.split('/')
    return { word, reading, category }
  })
}

export const kanjiWords: readonly KanjiWord[] = [
  ...kanjiWordList('vehicle', '電車/でんしゃ 自動車/じどうしゃ 汽車/きしゃ 新幹線/しんかんせん 自転車/じてんしゃ 地下鉄/ちかてつ 列車/れっしゃ 駅/えき 線路/せんろ 東京/とうきょう 京都/きょうと 大阪/おおさか 新大阪/しんおおさか 名古屋/なごや 博多/はかた 特急/とっきゅう 消防車/しょうぼうしゃ 救急車/きゅうきゅうしゃ'),
  ...kanjiWordList('play', '野球/やきゅう 何回/なんかい 水泳/すいえい 大会/たいかい 一番/いちばん 走る/はしる 遊ぶ/あそぶ 玉入れ/たまいれ 体育/たいいく 試合/しあい 投げる/なげる 打つ/うつ'),
  ...kanjiWordList('nature', '金魚/きんぎょ 花火/はなび 小鳥/ことり 子犬/こいぬ 天気/てんき 夕日/ゆうひ 青空/あおぞら 雨雲/あまぐも 草花/くさばな 恐竜/きょうりゅう 化石/かせき 昆虫/こんちゅう 足あと/あしあと'),
  ...kanjiWordList('town', '先生/せんせい 学校/がっこう 公園/こうえん 図書館/としょかん 本屋/ほんや 交番/こうばん 教室/きょうしつ 名前/なまえ 店/みせ'),
]
