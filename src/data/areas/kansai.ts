// 関西エリア：路線と駅（設計書 2章）。ID は一度決めたら変えない
import { nakamaQuestions, oppositeQuestions } from '../questions/japanese'
import { shinkansenQuestions } from '../questions/shinkansen'
import type { Area, GeneratorRule, Line, Station, StationSource } from '../../domain/types'

const EMPTY: StationSource = { kind: 'list', questionIds: [] } // じゅんび ちゅう

function stations(lineId: string, rows: [id: string, name: string, kana: string, topic: string, source?: StationSource][]): Station[] {
  return rows.map(([id, name, nameKana, topic, source]) => ({
    stationId: `${lineId}.${id}`,
    name,
    nameKana,
    topic,
    source: source ?? EMPTY,
  }))
}

const gen = (...rules: GeneratorRule[]): StationSource => ({ kind: 'generator', rules })
const list = (qs: readonly { id: string }[]): StationSource => ({ kind: 'list', questionIds: qs.map((q) => q.id) })
/** 同じ路線の駅を混ぜる（ふくしゅう・ちょうせん駅） */
const mix = (lineId: string, ids: string[]): StationSource => ({
  kind: 'mixed',
  stationIds: ids.map((id) => `${lineId}.${id}`),
  range: 'all',
})

// ---- さんすう：JR京都線（17駅） ----
const jrKyoto: Line = {
  lineId: 'jr-kyoto',
  name: 'JR京都線',
  nameKana: 'じぇいあーる きょうとせん',
  kind: 'local',
  subject: 'math',
  color: '#0072BC',
  stations: stations('jr-kyoto', [
    ['osaka', '大阪', 'おおさか', '10 までの たしざん',
      gen({ kind: 'add', a: [1, 9], b: [1, 9], sumMax: 10, carry: 'any', input: 'choice', themed: true })],
    ['shin-osaka', '新大阪', 'しんおおさか', '10 までの ひきざん',
      gen({ kind: 'sub', a: [2, 10], b: [1, 10], borrow: 'any', input: 'choice', themed: true })],
    ['higashi-yodogawa', '東淀川', 'ひがしよどがわ', '20 までの たしざん',
      gen({ kind: 'add', a: [1, 19], b: [1, 19], sumMax: 20, carry: 'any', input: 'choice', themed: true })],
    ['suita', '吹田', 'すいた', '20 までの ひきざん',
      gen({ kind: 'sub', a: [2, 20], b: [1, 20], borrow: 'any', input: 'choice', themed: true })],
    ['kishibe', '岸辺', 'きしべ', 'ふくしゅう：20 までの たしざん・ひきざん',
      mix('jr-kyoto', ['osaka', 'shin-osaka', 'higashi-yodogawa', 'suita'])],
    ['senrioka', '千里丘', 'せんりおか', '2けた ＋ 1けた（くりあがり なし）',
      gen({ kind: 'add', a: [10, 98], b: [1, 9], sumMax: 99, carry: 'none', input: 'number', themed: true })],
    ['ibaraki', '茨木', 'いばらき', '2けた － 1けた（くりさがり なし）',
      gen({ kind: 'sub', a: [10, 99], b: [1, 9], borrow: 'none', input: 'number', themed: true })],
    ['jr-sojiji', 'JR総持寺', 'じぇいあーるそうじじ', '2けた ± 2けた（くりあがり なし）',
      gen(
        { kind: 'add', a: [10, 89], b: [10, 89], sumMax: 99, carry: 'none', input: 'number', themed: true },
        { kind: 'sub', a: [20, 99], b: [10, 89], borrow: 'none', input: 'number', themed: true },
      )],
    ['settsu-tonda', '摂津富田', 'せっつとんだ', 'くりあがりの ある たしざん',
      gen({ kind: 'add', a: [1, 98], b: [1, 98], sumMax: 99, carry: 'required', input: 'number', themed: true })],
    ['takatsuki', '高槻', 'たかつき', 'くりさがりの ある ひきざん',
      gen({ kind: 'sub', a: [10, 99], b: [1, 99], borrow: 'required', input: 'number', themed: true })],
    ['shimamoto', '島本', 'しまもと', '□を さがせ（□ + 4 = 12）', gen({ kind: 'missing', max: 20, themed: true })],
    ['yamazaki', '山崎', 'やまざき', 'かずの ならび（2, 4, 6, □）', gen({ kind: 'sequence', steps: [1, 2, 5, 10], startMax: 20, themed: true })],
    ['nagaokakyo', '長岡京', 'ながおかきょう', 'ぶんしょうもんだい ①：でんしゃ・はたらく くるま', gen({ kind: 'story', tags: ['train', 'work'] })],
    ['mukomachi', '向日町', 'むこうまち', 'ぶんしょうもんだい ②：サッカー・やきゅう', gen({ kind: 'story', tags: ['soccer', 'baseball'] })],
    ['katsuragawa', '桂川', 'かつらがわ', 'ぶんしょうもんだい ③：きょうりゅう・むし', gen({ kind: 'story', tags: ['dino', 'bug'] })],
    ['nishioji', '西大路', 'にしおおじ', 'ぶんしょうもんだい ④：おつり・くらべる', gen({ kind: 'story', tags: ['shop', 'compare'] })],
    ['kyoto', '京都', 'きょうと', 'ちょうせん：さんすうミックス',
      mix('jr-kyoto', [
        'osaka', 'shin-osaka', 'higashi-yodogawa', 'suita', 'senrioka', 'ibaraki', 'jr-sojiji', 'settsu-tonda',
        'takatsuki', 'shimamoto', 'yamazaki', 'nagaokakyo', 'mukomachi', 'katsuragawa', 'nishioji',
      ])],
  ]),
}

// ---- こくご：阪急京都線（28駅） ----
const hankyuKyoto: Line = {
  lineId: 'hankyu-kyoto',
  name: '阪急京都線',
  nameKana: 'はんきゅう きょうとせん',
  kind: 'local',
  subject: 'japanese',
  color: '#7A1E2C',
  stations: stations('hankyu-kyoto', [
    ['osaka-umeda', '大阪梅田', 'おおさかうめだ', 'ひらがな → カタカナ ①（あ〜ん）', gen({ kind: 'kana-to-katakana', set: 'basic' })],
    ['juso', '十三', 'じゅうそう', 'ひらがな → カタカナ ②（だくおん・ちいさい「っ」「ゃゅょ」・のばす音）', gen({ kind: 'kana-to-katakana', set: 'extended' })],
    ['minamikata', '南方', 'みなみかた', 'カタカナの ことば ①：のりもの・はたらく くるま', gen({ kind: 'katakana-word', categories: ['vehicle', 'work', 'rail'] })],
    ['sozenji', '崇禅寺', 'そうぜんじ', 'カタカナの ことば ②：きょうりゅう', gen({ kind: 'katakana-word', categories: ['dino'] })],
    ['awaji', '淡路', 'あわじ', 'カタカナの ことば ③：むし・どうぶつ', gen({ kind: 'katakana-word', categories: ['bug', 'animal'] })],
    ['kamishinjo', '上新庄', 'かみしんじょう', 'カタカナの ことば ④：スポーツ・たべもの', gen({ kind: 'katakana-word', categories: ['sports', 'food'] })],
    ['aikawa', '相川', 'あいかわ', 'ふくしゅう：ひらがな・カタカナ',
      mix('hankyu-kyoto', ['osaka-umeda', 'juso', 'minamikata', 'sozenji', 'awaji', 'kamishinjo'])],
    ['shojaku', '正雀', 'しょうじゃく', '小1かんじ ①：かず', gen({ kind: 'kanji-reading', group: 'g1-kazu' })],
    ['settsushi', '摂津市', 'せっつし', '小1かんじ ②：しぜん', gen({ kind: 'kanji-reading', group: 'g1-shizen' })],
    ['minami-ibaraki', '南茨木', 'みなみいばらき', '小1かんじ ③：からだ', gen({ kind: 'kanji-reading', group: 'g1-karada' })],
    ['ibarakishi', '茨木市', 'いばらきし', '小1かんじ ④：ひと・まち', gen({ kind: 'kanji-reading', group: 'g1-hito' })],
    ['sojiji', '総持寺', 'そうじじ', '小1かんじ ⑤：ようび', gen({ kind: 'kanji-reading', group: 'g1-youbi' })],
    ['tonda', '富田', 'とんだ', '小1かんじ ⑥：いろ・ばしょ', gen({ kind: 'kanji-reading', group: 'g1-iro' })],
    ['takatsukishi', '高槻市', 'たかつきし', '小1かんじ ⑦：がっこう', gen({ kind: 'kanji-reading', group: 'g1-gakkou' })],
    ['kammaki', '上牧', 'かんまき', '小1かんじ ⑧：のこり', gen({ kind: 'kanji-reading', group: 'g1-nokori' })],
    ['minase', '水無瀬', 'みなせ', 'ふくしゅう：小1かんじ',
      mix('hankyu-kyoto', ['shojaku', 'settsushi', 'minami-ibaraki', 'ibarakishi', 'sojiji', 'tonda', 'takatsukishi', 'kammaki'])],
    ['oyamazaki', '大山崎', 'おおやまざき', 'はんたいの ことば', list(oppositeQuestions)],
    ['nishiyama-tennozan', '西山天王山', 'にしやまてんのうざん', 'なかまの ことば', list(nakamaQuestions)],
    ['nagaoka-tenjin', '長岡天神', 'ながおかてんじん', 'かんじの ことば ①：のりもの', gen({ kind: 'kanji-word', categories: ['vehicle'] })],
    ['nishimuko', '西向日', 'にしむこう', 'かんじの ことば ②：スポーツ・あそび', gen({ kind: 'kanji-word', categories: ['play'] })],
    ['higashimuko', '東向日', 'ひがしむこう', 'かんじの ことば ③：いきもの・しぜん', gen({ kind: 'kanji-word', categories: ['nature'] })],
    ['rakusaiguchi', '洛西口', 'らくさいぐち', 'かんじの ことば ④：がっこう・まち', gen({ kind: 'kanji-word', categories: ['town'] })],
    ['katsura', '桂', 'かつら', 'ふくしゅう：かんじの ことば',
      mix('hankyu-kyoto', ['nagaoka-tenjin', 'nishimuko', 'higashimuko', 'rakusaiguchi'])],
    ['nishikyogoku', '西京極', 'にしきょうごく', '小2かんじ ①：しぜん・きせつ・とき', gen({ kind: 'kanji-reading', group: 'g2-shizen' })],
    ['saiin', '西院', 'さいいん', '小2かんじ ②：ひと・いきもの・たべもの', gen({ kind: 'kanji-reading', group: 'g2-hito' })],
    ['omiya', '大宮', 'おおみや', '小2かんじ ③：がっこう・ことば', gen({ kind: 'kanji-reading', group: 'g2-gakkou' })],
    ['karasuma', '烏丸', 'からすま', '小2かんじ ④：まち・うごき', gen({ kind: 'kanji-reading', group: 'g2-machi' })],
    ['kyoto-kawaramachi', '京都河原町', 'きょうとかわらまち', 'ちょうせん：こくごミックス',
      mix('hankyu-kyoto', [
        'osaka-umeda', 'juso', 'minamikata', 'sozenji', 'awaji', 'kamishinjo',
        'shojaku', 'settsushi', 'minami-ibaraki', 'ibarakishi', 'sojiji', 'tonda', 'takatsukishi', 'kammaki',
        'oyamazaki', 'nishiyama-tennozan', 'nagaoka-tenjin', 'nishimuko', 'higashimuko', 'rakusaiguchi',
        'nishikyogoku', 'saiin', 'omiya', 'karasuma',
      ])],
  ]),
}

// ---- にほんちず：大阪モノレール本線（14駅） ----
const osakaMonorail: Line = {
  lineId: 'osaka-monorail',
  name: '大阪モノレール',
  nameKana: 'おおさか ものれーる',
  kind: 'local',
  subject: 'japan-map',
  color: '#F08300',
  stations: stations('osaka-monorail', [
    ['osaka-airport', '大阪空港', 'おおさかくうこう', '8つの ちほう', gen({ kind: 'map-region' })],
    ['hotarugaike', '蛍池', 'ほたるがいけ', '大きい・目立つ 都道府県',
      gen({ kind: 'map-pref', prefIds: ['pref-01', 'pref-47', 'pref-13', 'pref-27', 'pref-26', 'pref-23', 'pref-40', 'pref-03', 'pref-20', 'pref-15'], vehicle: 'fire', themed: true })],
    ['shibahara-handaimae', '柴原阪大前', 'しばはらはんだいまえ', '北海道・東北の 都道府県', gen({ kind: 'map-pref', regions: ['region-hokkaido', 'region-tohoku'], vehicle: 'ladder', themed: true })],
    ['shoji', '少路', 'しょうじ', '関東の 都道府県', gen({ kind: 'map-pref', regions: ['region-kanto'], vehicle: 'police', themed: true })],
    ['senri-chuo', '千里中央', 'せんりちゅうおう', '中部 ①（新潟・富山・石川・福井・山梨・長野）',
      gen({ kind: 'map-pref', prefIds: ['pref-15', 'pref-16', 'pref-17', 'pref-18', 'pref-19', 'pref-20'], vehicle: 'digger', themed: true })],
    ['yamada', '山田', 'やまだ', '中部 ②（岐阜・静岡・愛知）', gen({ kind: 'map-pref', prefIds: ['pref-21', 'pref-22', 'pref-23'], vehicle: 'crane', themed: true })],
    ['banpaku-kinen-koen', '万博記念公園', 'ばんぱくきねんこうえん', '近畿の 都道府県', gen({ kind: 'map-pref', regions: ['region-kinki'], vehicle: 'fire', themed: true })],
    ['unobe', '宇野辺', 'うのべ', '中国の 都道府県', gen({ kind: 'map-pref', regions: ['region-chugoku'], vehicle: 'ambulance', themed: true })],
    ['minami-ibaraki', '南茨木', 'みなみいばらき', '四国の 都道府県', gen({ kind: 'map-pref', regions: ['region-shikoku'], vehicle: 'police', themed: true })],
    ['sawaragi', '沢良宜', 'さわらぎ', '九州・沖縄の 都道府県', gen({ kind: 'map-pref', regions: ['region-kyushu'], vehicle: 'ladder', themed: true })],
    ['settsu', '摂津', 'せっつ', 'ふくしゅう：ぜんこくの 都道府県', gen({ kind: 'map-pref', themed: true })],
    ['minami-settsu', '南摂津', 'みなみせっつ', 'かげ あて：この かたちは どこ？', gen({ kind: 'map-shape' })],
    ['dainichi', '大日', 'だいにち', 'しんかんせん クイズ', list(shinkansenQuestions)],
    ['kadomashi', '門真市', 'かどまし', 'ちょうせん：ちずミックス',
      mix('osaka-monorail', [
        'osaka-airport', 'hotarugaike', 'shibahara-handaimae', 'shoji', 'senri-chuo', 'yamada', 'banpaku-kinen-koen',
        'unobe', 'minami-ibaraki', 'sawaragi', 'settsu', 'minami-settsu', 'dainichi',
      ])],
  ]),
}

// ---- 全教科ミックス：東海道・山陽新幹線（京都〜相生・6駅） ----
const SHINKANSEN_STARS = [10, 25, 40, 60, 80, 100]
const SUBJECT_LINES = ['jr-kyoto', 'hankyu-kyoto', 'osaka-monorail']
const ALL: StationSource = { kind: 'mixed', lineIds: SUBJECT_LINES, range: 'all' }
const HARD: StationSource = { kind: 'mixed', lineIds: SUBJECT_LINES, range: 'upper-half' }
const shinkansen: Line = {
  lineId: 'shinkansen',
  name: '東海道・山陽新幹線',
  nameKana: 'とうかいどう さんよう しんかんせん',
  kind: 'shinkansen',
  subject: 'mix',
  color: '#1B3F8B',
  stations: stations('shinkansen', [
    ['kyoto', '京都', 'きょうと', 'ぜんぶの きょうか ミックス', ALL],
    ['shin-osaka', '新大阪', 'しんおおさか', 'ぜんぶの きょうか ミックス', ALL],
    ['shin-kobe', '新神戸', 'しんこうべ', 'ぜんぶの きょうか ミックス（むずかしめ）', HARD],
    ['nishi-akashi', '西明石', 'にしあかし', 'ぜんぶの きょうか ミックス（むずかしめ）', HARD],
    ['himeji', '姫路', 'ひめじ', 'ぜんぶの きょうか ミックス（むずかしめ）', HARD],
    ['aioi', '相生', 'あいおい', 'ぜんぶの きょうか ミックス（むずかしめ）', HARD],
  ]).map((s, i) => ({ ...s, minTotalStars: SHINKANSEN_STARS[i] })),
}

export const kansai: Area = {
  areaId: 'kansai',
  name: 'かんさい',
  lines: [jrKyoto, hankyuKyoto, osakaMonorail, shinkansen],
}

export const builtInLines: readonly Line[] = kansai.lines

export function findStation(
  lines: readonly Line[],
  stationId: string,
): { line: Line; station: Station; index: number } | undefined {
  for (const line of lines) {
    const index = line.stations.findIndex((s) => s.stationId === stationId)
    if (index >= 0) return { line, station: line.stations[index], index }
  }
  return undefined
}
