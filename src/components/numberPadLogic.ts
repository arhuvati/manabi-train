export const MAX_DIGITS = 3

export function appendDigit(current: string, digit: string): string {
  if (current === '0') return digit
  if (current.length >= MAX_DIGITS) return current
  return current + digit
}

export function deleteDigit(current: string): string {
  return current.slice(0, -1)
}

export function canSubmit(current: string): boolean {
  return current.length > 0
}
