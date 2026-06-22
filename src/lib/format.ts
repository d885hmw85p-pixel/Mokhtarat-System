export function money(n: number | null | undefined): string {
  const v = Number(n ?? 0)
  return (
    v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) +
    ' MAD'
  )
}

export function num(n: number | null | undefined): number {
  return Number(n ?? 0)
}

export function pct(n: number | null | undefined): string {
  return `${Number(n ?? 0).toFixed(1)}%`
}

export function today(): string {
  return new Date().toISOString().slice(0, 10)
}

export function titleCase(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1)
}
