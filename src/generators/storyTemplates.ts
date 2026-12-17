// ぶんしょうもんだいのテンプレート。ID は一度決めたら変えない（苦手の集計に使う）。漢字には {漢字|よみ} で ふりがなを付ける
import { randInt, type Rng } from '../domain/random'

export type StoryTemplate = {
  id: string
  tags: string[]
  input: 'choice' | 'number'
  make(rng: Rng): { text: string; speakText?: string; answer: number }
}

// 数によって読みが変わる助数詞（一の位で決める：1・6・8・0 は ぱ行、3 は ば行）。{漢字|よみ} で返す
function counter(n: number, kanji: string, h: string, b: string, p: string): string {
  const d = n % 10
  const reading = d === 1 || d === 6 || d === 8 || d === 0 ? p : d === 3 ? b : h
  return `${n}{${kanji}|${reading}}`
}
export const hon = (n: number) => counter(n, '本', 'ほん', 'ぼん', 'ぽん')
export const hiki = (n: number) => counter(n, '匹', 'ひき', 'びき', 'ぴき')

/** a > b になる 2 つの数 */
function bigSmall(rng: Rng, min: number, max: number): [number, number] {
  const a = randInt(rng, min + 1, max)
  const b = randInt(rng, min, a - 1)
  return [a, b]
}

export const storyTemplates: readonly StoryTemplate[] = [
  // ---- でんしゃ ----
  {
    id: 'story.train.1',
    tags: ['train'],
    input: 'number',
    make(rng) {
      const a = randInt(rng, 10, 30)
      const b = randInt(rng, 3, a - 3)
      const c = randInt(rng, 3, 9)
      return { text: `{電車|でんしゃ}に ${a}{人|にん} {乗|の}っています。{駅|えき}で ${b}{人|にん} {降|お}りて、${c}{人|にん} {乗|の}りました。{今|いま} {何人|なんにん}？`, answer: a - b + c }
    },
  },
  {
    id: 'story.train.2',
    tags: ['train'],
    input: 'choice',
    make(rng) {
      const a = randInt(rng, 2, 8)
      const b = randInt(rng, 1, 6)
      return { text: `{電車|でんしゃ}が ${a}{両|りょう} つながっています。{後|うし}ろに ${b}{両|りょう} つなぎました。{全部|ぜんぶ}で {何両|なんりょう}？`, answer: a + b }
    },
  },
  {
    id: 'story.train.3',
    tags: ['train'],
    input: 'choice',
    make(rng) {
      const a = randInt(rng, 4, 12)
      const b = randInt(rng, 1, a - 1)
      return { text: `{駅|えき}に {電車|でんしゃ}が ${hon(a)} {止|と}まっています。${hon(b)} {出発|しゅっぱつ} しました。{残|のこ}りは {何本|なんぼん}？`, answer: a - b }
    },
  },
  // ---- はたらく くるま ----
  {
    id: 'story.work.1',
    tags: ['work'],
    input: 'number',
    make(rng) {
      const a = randInt(rng, 1, 9)
      const b = randInt(rng, 1, 9)
      return { text: `{消防車|しょうぼうしゃ}が ${a}{台|だい}、{救急車|きゅうきゅうしゃ}が ${b}{台|だい} {出動|しゅつどう}！ {全部|ぜんぶ}で {何台|なんだい}？`, answer: a + b }
    },
  },
  {
    id: 'story.work.2',
    tags: ['work'],
    input: 'choice',
    make(rng) {
      const a = randInt(rng, 10, 30)
      const b = randInt(rng, 2, 9)
      return { text: `はしご{車|しゃ}の はしごは {今|いま} ${a}メートル。あと ${b}メートル {伸|の}ばすと {何|なん}メートル？`, answer: a + b }
    },
  },
  {
    id: 'story.work.3',
    tags: ['work'],
    input: 'number',
    make(rng) {
      const a = randInt(rng, 4, 12)
      const b = randInt(rng, 1, a - 1)
      return { text: `{消防署|しょうぼうしょ}に {消防車|しょうぼうしゃ}が ${a}{台|だい}。${b}{台|だい} {出動|しゅつどう} したよ。{残|のこ}りは {何台|なんだい}？`, answer: a - b }
    },
  },
  // ---- サッカー ----
  {
    id: 'story.soccer.1',
    tags: ['soccer'],
    input: 'choice',
    make(rng) {
      const a = randInt(rng, 1, 5)
      const b = randInt(rng, 1, 5)
      return { text: `{前半|ぜんはん}に ${a}{点|てん}、{後半|こうはん}に ${b}{点|てん} {入|い}れたよ。{全部|ぜんぶ}で {何点|なんてん}？`, answer: a + b }
    },
  },
  {
    id: 'story.soccer.2',
    tags: ['soccer', 'compare'],
    input: 'number',
    make(rng) {
      const [a, b] = bigSmall(rng, 0, 9)
      return { text: `{味方|みかた}は ${a}{点|てん}、{相手|あいて}は ${b}{点|てん}。{味方|みかた}の ほうが {何点|なんてん} {多|おお}い？`, answer: a - b }
    },
  },
  {
    id: 'story.soccer.3',
    tags: ['soccer'],
    input: 'choice',
    make(rng) {
      const a = randInt(rng, 6, 15)
      const b = randInt(rng, 1, a - 1)
      return { text: `サッカーボールが ${a}{個|こ} あります。${b}{個|こ} {使|つか}っています。{残|のこ}りは {何個|なんこ}？`, answer: a - b }
    },
  },
  // ---- やきゅう ----
  {
    id: 'story.baseball.1',
    tags: ['baseball'],
    input: 'choice',
    make(rng) {
      const n = randInt(rng, 2, 3)
      return { text: `{野球|やきゅう}の 1チームは 9{人|にん}。${n}チームで {何人|なんにん}？`, answer: 9 * n }
    },
  },
  {
    id: 'story.baseball.2',
    tags: ['baseball'],
    input: 'number',
    make(rng) {
      const a = randInt(rng, 1, 9)
      const b = randInt(rng, 1, 9)
      return { text: `ヒットを ${hon(a)}、{次|つぎ}の {回|かい}に ${hon(b)} {打|う}ったよ。{合|あ}わせて {何本|なんぼん}？`, answer: a + b }
    },
  },
  {
    id: 'story.baseball.3',
    tags: ['baseball', 'compare'],
    input: 'choice',
    make(rng) {
      const [a, b] = bigSmall(rng, 0, 12)
      return { text: `{赤|あか}チームは ${a}{点|てん}、{白|しろ}チームは ${b}{点|てん}。{赤|あか}チームの ほうが {何点|なんてん} {多|おお}い？`, answer: a - b }
    },
  },
  // ---- きょうりゅう ----
  {
    id: 'story.dino.1',
    tags: ['dino', 'compare'],
    input: 'choice',
    make(rng) {
      const a = randInt(rng, 10, 13)
      const b = randInt(rng, 6, 9)
      return { text: `ティラノサウルスは ${a}メートル、トリケラトプスは ${b}メートル。ティラノサウルスの ほうが {何|なん}メートル {長|なが}い？`, answer: a - b }
    },
  },
  {
    id: 'story.dino.2',
    tags: ['dino'],
    input: 'choice',
    make(rng) {
      const a = randInt(rng, 4, 12)
      const b = randInt(rng, 1, a - 1)
      return { text: `{恐竜|きょうりゅう}の {卵|たまご}が ${a}{個|こ} あります。${b}{個|こ} かえりました。{残|のこ}りは {何個|なんこ}？`, answer: a - b }
    },
  },
  {
    id: 'story.dino.3',
    tags: ['dino'],
    input: 'number',
    make(rng) {
      const a = randInt(rng, 5, 17)
      const b = randInt(rng, 2, 4)
      return { text: `ステゴサウルスの {背中|せなか}の {板|いた}が ${a}{枚|まい}、しっぽの トゲが ${hon(b)}。{合|あ}わせて いくつ？`, answer: a + b }
    },
  },
  // ---- むし ----
  {
    id: 'story.bug.1',
    tags: ['bug'],
    input: 'choice',
    make(rng) {
      const n = randInt(rng, 2, 3)
      return { text: `カブトムシの {足|あし}は 6{本|ぽん}。${hiki(n)} だと {何本|なんぼん}？`, answer: 6 * n }
    },
  },
  {
    id: 'story.bug.2',
    tags: ['bug'],
    input: 'number',
    make(rng) {
      const a = randInt(rng, 1, 9)
      const b = randInt(rng, 1, 9)
      return { text: `クワガタを ${hiki(a)}、カブトムシを ${hiki(b)} つかまえたよ。{全部|ぜんぶ}で {何匹|なんびき}？`, answer: a + b }
    },
  },
  {
    id: 'story.bug.3',
    tags: ['bug', 'compare'],
    input: 'number',
    make(rng) {
      const [a, b] = bigSmall(rng, 1, 15)
      return { text: `ちょうちょが ${hiki(a)}、とんぼが ${hiki(b)}。ちょうちょの ほうが {何匹|なんびき} {多|おお}い？`, answer: a - b }
    },
  },
  // ---- おかいもの ----
  {
    id: 'story.shop.1',
    tags: ['shop'],
    input: 'number',
    make(rng) {
      const have = [10, 20, 30, 50][randInt(rng, 0, 3)]
      const price = randInt(rng, 1, have - 1)
      return { text: `${have}{円|えん} {持|も}って ${price}{円|えん}の お{菓子|かし}を {買|か}うと、おつりは {何円|なんえん}？`, answer: have - price }
    },
  },
  {
    id: 'story.shop.2',
    tags: ['shop'],
    input: 'choice',
    make(rng) {
      const a = randInt(rng, 1, 6) * 10
      const b = randInt(rng, 1, 9 - a / 10) * 10
      return { text: `${a}{円|えん}の ガムと ${b}{円|えん}の チョコを {買|か}うと、{全部|ぜんぶ}で {何円|なんえん}？`, answer: a + b }
    },
  },
  {
    id: 'story.shop.3',
    tags: ['shop'],
    input: 'number',
    make(rng) {
      const price = randInt(rng, 1, 9) * 10
      return { text: `100{円|えん} {出|だ}して ${price}{円|えん}の ジュースを {買|か}うと、おつりは {何円|なんえん}？`, answer: 100 - price }
    },
  },
  // ---- 第9段階：好きな ものの 文章題（docs/specs/2026-12-17-interest-theme-design.md）----
  // 両数は JR の 公式の 情報で 確かめた：のぞみ 16 両、はやぶさ 10 両 ＋ こまち 7 両 ＝ 17 両
  {
    id: 'story.train.4',
    tags: ['train'],
    input: 'choice',
    make(rng) {
      const a = randInt(rng, 1, 15)
      return { text: `のぞみは 16{両|りょう}。{前|まえ}から ${a}{両|りょう}{目|め}まで {見|み}たよ。あと {何両|なんりょう}？`, answer: 16 - a }
    },
  },
  {
    id: 'story.train.5',
    tags: ['train'],
    input: 'choice',
    make() {
      return { text: 'はやぶさ 10{両|りょう}と こまち 7{両|りょう}が つながって {走|はし}るよ。{全部|ぜんぶ}で {何両|なんりょう}？', answer: 17 }
    },
  },
  {
    id: 'story.train.6',
    tags: ['train'],
    input: 'number',
    make(rng) {
      const a = randInt(rng, 12, 40)
      const b = randInt(rng, 2, 9)
      return { text: `{新幹線|しんかんせん}の {席|せき}が ${a}{席|せき} あいて いるよ。{駅|えき}で ${b}{席|せき} うまったよ。あいて いる {席|せき}は {何席|なんせき}？`, answer: a - b }
    },
  },
  {
    id: 'story.train.7',
    tags: ['train'],
    input: 'choice',
    make(rng) {
      const a = randInt(rng, 1, 9)
      const b = randInt(rng, 1, 9)
      return { text: `{窓|まど}から {新幹線|しんかんせん}が ${hon(a)} {見|み}えたよ。あとから ${hon(b)} {見|み}えたよ。{全部|ぜんぶ}で {何本|なんぼん}？`, answer: a + b }
    },
  },
  {
    id: 'story.train.8',
    tags: ['train', 'compare'],
    input: 'number',
    make(rng) {
      const a = randInt(rng, 2, 6)
      const b = randInt(rng, a + 3, 18)
      return { text: `{同|おな}じ ところまで {行|い}くのに、のぞみは ${a}{駅|えき}、こだまは ${b}{駅|えき}に {止|と}まるよ。こだまの ほうが {何駅|なんえき} {多|おお}い？`, answer: b - a }
    },
  },
  {
    id: 'story.work.4',
    tags: ['work'],
    input: 'choice',
    make(rng) {
      const a = randInt(rng, 1, 9)
      const b = randInt(rng, 1, 9)
      return { text: `{救急車|きゅうきゅうしゃ}が ${a}{台|だい}、パトカーが ${b}{台|だい} {来|き}たよ。{全部|ぜんぶ}で {何台|なんだい}？`, answer: a + b }
    },
  },
  {
    id: 'story.work.5',
    tags: ['work'],
    input: 'number',
    make(rng) {
      const a = randInt(rng, 10, 40)
      const b = randInt(rng, 2, 9)
      return { text: `ショベルカーが {土|つち}を ${a}{回|かい} {運|はこ}んだよ。あと ${b}{回|かい} {運|はこ}ぶと、{全部|ぜんぶ}で {何回|なんかい}？`, answer: a + b }
    },
  },
  {
    id: 'story.soccer.4',
    tags: ['soccer'],
    input: 'choice',
    make(rng) {
      const a = randInt(rng, 3, 10)
      const b = randInt(rng, 1, a - 1)
      return { text: `シュートを ${hon(a)} うって、${hon(b)} {入|はい}ったよ。{入|はい}らなかったのは {何本|なんぼん}？`, answer: a - b }
    },
  },
  {
    id: 'story.soccer.5',
    tags: ['soccer'],
    input: 'number',
    make(rng) {
      const a = randInt(rng, 10, 50)
      const b = randInt(rng, 5, 40)
      return { text: `リフティングが ${a}{回|かい}、{次|つぎ}は ${b}{回|かい} できたよ。{合|あ}わせて {何回|なんかい}？`, answer: a + b }
    },
  },
  {
    id: 'story.baseball.4',
    tags: ['baseball'],
    input: 'choice',
    make(rng) {
      const a = randInt(rng, 1, 5)
      const b = randInt(rng, a + 1, 10)
      return { text: `ホームランを ${hon(a)}、ヒットを ${hon(b)} {打|う}ったよ。ヒットの ほうが {何本|なんぼん} {多|おお}い？`, answer: b - a }
    },
  },
  {
    id: 'story.baseball.5',
    tags: ['baseball'],
    input: 'number',
    make(rng) {
      const a = randInt(rng, 20, 60)
      const b = randInt(rng, 5, 19)
      return { text: `{野球場|やきゅうじょう}に バスが ${a}{台|だい} {止|と}まって いるよ。${b}{台|だい} {帰|かえ}ったよ。{残|のこ}りは {何台|なんだい}？`, answer: a - b }
    },
  },
  {
    id: 'story.dino.4',
    tags: ['dino'],
    input: 'choice',
    make(rng) {
      const a = randInt(rng, 1, 9)
      const b = randInt(rng, 1, 9)
      return { text: `{恐竜|きょうりゅう}の {化石|かせき}を ${a}{個|こ} {見|み}つけたよ。{次|つぎ}の {日|ひ}に ${b}{個|こ} {見|み}つけたよ。{全部|ぜんぶ}で {何個|なんこ}？`, answer: a + b }
    },
  },
  {
    id: 'story.dino.5',
    tags: ['dino'],
    input: 'number',
    make(rng) {
      const a = randInt(rng, 20, 50)
      const b = randInt(rng, 5, 19)
      return { text: `{恐竜|きょうりゅう}の {足|あし}あとが ${a}{個|こ} あるよ。{雨|あめ}で ${b}{個|こ} {消|き}えたよ。{残|のこ}りは {何個|なんこ}？`, answer: a - b }
    },
  },
  {
    id: 'story.bug.4',
    tags: ['bug'],
    input: 'choice',
    make(rng) {
      const a = randInt(rng, 1, 9)
      const b = randInt(rng, 1, 9)
      return { text: `テントウムシが ${hiki(a)}、バッタが ${hiki(b)} いるよ。{全部|ぜんぶ}で {何匹|なんびき}？`, answer: a + b }
    },
  },
  {
    id: 'story.bug.5',
    tags: ['bug'],
    input: 'number',
    make(rng) {
      const a = randInt(rng, 20, 50)
      const b = randInt(rng, 3, 19)
      return { text: `ホタルが ${hiki(a)} {光|ひか}って いたよ。${hiki(b)} とんで いったよ。{光|ひか}って いるのは {何匹|なんびき}？`, answer: a - b }
    },
  },
]
