/** 正答率の 表示（答えが ないときは —） */
export function percent(rate: number | null): string {
  return rate === null ? '—' : `${Math.round(rate * 100)}%`
}

export function starText(n: number): string {
  return '★'.repeat(n) + '☆'.repeat(3 - n)
}

export const cell = 'border-b border-slate-200 px-3 py-2 text-left'
export const head = `${cell} bg-slate-50 text-sm font-bold text-slate-600`
export const selectClass = 'min-h-11 rounded-lg border border-slate-300 bg-white px-3 text-lg'
