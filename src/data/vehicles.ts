// 地図の問題で しゅつどうする はたらく くるま。キャラクターではなく一般的な車で表す。call・done の漢字には {漢字|よみ} で ふりがな
import type { VehicleId } from '../domain/types'

export type Vehicle = { emoji: string; name: string; call: (place: string) => string; done: string }

export const vehicles: Readonly<Record<VehicleId, Vehicle>> = {
  fire: { emoji: '🚒', name: 'しょうぼうしゃ', call: (p) => `{火事|かじ}だ！ ${p}へ {出動|しゅつどう}！`, done: '{消|け}し{止|と}めた！' },
  ladder: { emoji: '🚒', name: 'はしごしゃ', call: (p) => `{高|たか}い ビルで {火事|かじ}だ！ ${p}へ {出動|しゅつどう}！`, done: 'みんな {助|たす}けた！' },
  ambulance: { emoji: '🚑', name: 'きゅうきゅうしゃ', call: (p) => `けがを した {人|ひと}が いる！ ${p}へ {急|いそ}げ！`, done: '{病院|びょういん}へ {運|はこ}んだよ！' },
  police: { emoji: '🚓', name: 'パトカー', call: (p) => `どろぼうだ！ ${p}へ {出動|しゅつどう}！`, done: 'つかまえた！' },
  digger: { emoji: '🚜', name: 'ショベルカー', call: (p) => `{道|みち}が {壊|こわ}れた！ ${p}で {工事|こうじ}だ！`, done: '{道|みち}が {直|なお}った！' },
  crane: { emoji: '🏗️', name: 'クレーンしゃ', call: (p) => `${p}で {高|たか}い {建物|たてもの}を {作|つく}るよ！`, done: 'できあがり！' },
}

export const vehicleIds = Object.keys(vehicles) as VehicleId[]
