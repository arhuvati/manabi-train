import type { Screen } from '../state/reducer'

/**
 * 新しい版を いま 当ててよいか。
 * クイズ・リザルト・保護者画面などの 途中では 切りかえず、
 * 何も していない ホーム（と 起動画面）で だけ 切りかえる。
 */
export function shouldApplyUpdate(needRefresh: boolean, screen: Screen['name']): boolean {
  return needRefresh && (screen === 'home' || screen === 'start')
}
