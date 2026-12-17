// 地図の生成器：「しゅつどう！」形式の地図タップと、かげ あて（形クイズ）
import { prefById, prefectures, regionOf, regions, type Pref } from '../data/prefectures'
import { shinkansenStops } from '../data/shinkansenStops'
import { vehicleIds, vehicles } from '../data/vehicles'
import { pick, shuffle, type Rng } from '../domain/random'
import { ruby, rubyReading } from '../domain/ruby'
import type { GeneratorRule, Generated } from '../domain/types'
import { pickDistractors } from './choices'
import { THEMED_RATE } from './themes'

type Rule<K extends GeneratorRule['kind']> = Extract<GeneratorRule, { kind: K }>

const prefName = (p: Pref) => ruby(p.name, p.kana)
const prefExplanation = (p: Pref) => {
  const r = regionOf(p.region)!
  return `${prefName(p)}は ${ruby(r.name, r.kana)}に あるよ。${p.trivia}`
}

/** うんちくの 文の 終わりに「。」が なければ つける（次の 文と つながって 読めない ように） */
const endSentence = (s: string) => (/[。！？]$/.test(s) ? s : `${s}。`)

function dispatch(vehicleId: (typeof vehicleIds)[number] | undefined, place: string, rng: Rng) {
  const v = vehicles[vehicleId ?? pick(rng, vehicleIds)]
  const call = `${v.call(place)} どこかな？`
  return { text: `${v.emoji} ${call}`, speakText: rubyReading(call), vehicle: v.emoji, successText: v.done }
}

export function generateMapRegion(rule: Rule<'map-region'>, rng: Rng, id: string): Generated {
  const r = pick(rng, regions)
  return {
    templateId: `map:${r.regionId}`,
    question: {
      id,
      type: 'map_tap',
      mapId: 'japan',
      target: r.regionId,
      ...dispatch(rule.vehicle, ruby(r.name, r.kana), rng),
      explanation: r.trivia,
    },
  }
}

function candidates(rule: { regions?: string[]; prefIds?: string[] }): Pref[] {
  if (rule.prefIds) return rule.prefIds.map((id) => prefById(id)!).filter(Boolean)
  if (rule.regions) return prefectures.filter((p) => rule.regions!.includes(p.region))
  return [...prefectures]
}

export function generateMapPref(rule: Rule<'map-pref'>, rng: Rng, id: string): Generated {
  const list = candidates(rule)
  const p = pick(rng, list)
  const oneRegion = list.every((c) => c.region === list[0].region) && list.length < prefectures.length
  // 好きな ものの 話（第9段階）：新幹線が 止まる 県なら 3 問に 1 問くらい 新幹線で 行く
  const train = shinkansenStops[p.prefId]
  if (rule.themed && train && rng() < THEMED_RATE) {
    const ask = `{新幹線|しんかんせん} ${train}で ${prefName(p)}へ！ どこかな？`
    return {
      templateId: `map:${p.prefId}`,
      theme: 'train',
      question: {
        id,
        type: 'map_tap',
        mapId: 'japan',
        target: p.prefId,
        zoomTo: oneRegion ? list[0].region : undefined,
        text: `🚄 ${ask}`,
        speakText: rubyReading(ask),
        vehicle: '🚄',
        successText: 'とうちゃく！',
        explanation: `${endSentence(prefExplanation(p))}${train}が {止|と}まる {駅|えき}が あるよ`,
      },
    }
  }
  const place = rng() < 0.5 ? `${p.hint} ${prefName(p)}` : prefName(p)
  return {
    templateId: `map:${p.prefId}`,
    question: {
      id,
      type: 'map_tap',
      mapId: 'japan',
      target: p.prefId,
      zoomTo: oneRegion ? list[0].region : undefined,
      ...dispatch(rule.vehicle, place, rng),
      explanation: prefExplanation(p),
    },
  }
}

export function generateMapShape(rule: Rule<'map-shape'>, rng: Rng, id: string): Generated {
  const p = pick(rng, candidates(rule))
  const neighbors = prefectures.filter((x) => x.region === p.region && x.prefId !== p.prefId).map(prefName)
  const first = neighbors.length > 0 ? [pick(rng, neighbors)] : []
  const rest = pickDistractors(prefName(p), prefectures.map(prefName).filter((k) => !first.includes(k)), rng).slice(0, 3 - first.length)
  const text = '{影|かげ} あて！ この {形|かたち}は どこの {県|けん}？'
  return {
    templateId: `shape:${p.prefId}`,
    question: {
      id,
      type: 'shape_choice',
      text,
      speakText: rubyReading(text),
      mapId: 'japan',
      shapeOf: p.prefId,
      choices: shuffle(rng, [prefName(p), ...first, ...rest]),
      answer: prefName(p),
      explanation: prefExplanation(p),
    },
  }
}
