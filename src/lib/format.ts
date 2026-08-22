const LOCALE_MAP: Record<string, { locale: string; currency: string }> = {
  'pt-BR': { locale: 'pt-BR', currency: 'BRL' },
  en: { locale: 'en-US', currency: 'USD' },
  es: { locale: 'es-ES', currency: 'EUR' },
}

/** Format a currency value respecting the active i18n language (BRL by default). */
export function formatCurrency(value: number, lang = 'pt-BR'): string {
  const cfg = LOCALE_MAP[lang] ?? LOCALE_MAP['pt-BR']
  return new Intl.NumberFormat(cfg.locale, {
    style: 'currency',
    currency: cfg.currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value)
}

/** Compact number format, e.g. 2840 -> 2.8 mil */
export function formatCompact(value: number, lang = 'pt-BR'): string {
  const cfg = LOCALE_MAP[lang] ?? LOCALE_MAP['pt-BR']
  return new Intl.NumberFormat(cfg.locale, { notation: 'compact', maximumFractionDigits: 1 }).format(value)
}

/** Locale-aware date + time, e.g. "30/05/2026 14:32". */
export function formatDateTime(iso: string, lang = 'pt-BR'): string {
  const cfg = LOCALE_MAP[lang] ?? LOCALE_MAP['pt-BR']
  return new Intl.DateTimeFormat(cfg.locale, { dateStyle: 'short', timeStyle: 'short' }).format(new Date(iso))
}

/** Locale-aware date only. */
export function formatDate(iso: string, lang = 'pt-BR'): string {
  const cfg = LOCALE_MAP[lang] ?? LOCALE_MAP['pt-BR']
  return new Intl.DateTimeFormat(cfg.locale, { dateStyle: 'medium' }).format(new Date(iso))
}

/** HH:mm only. */
export function formatTime(iso: string, lang = 'pt-BR'): string {
  const cfg = LOCALE_MAP[lang] ?? LOCALE_MAP['pt-BR']
  return new Intl.DateTimeFormat(cfg.locale, { timeStyle: 'short' }).format(new Date(iso))
}

/** Plain integer formatting (e.g. unit counts). */
export function formatNumber(value: number, lang = 'pt-BR'): string {
  const cfg = LOCALE_MAP[lang] ?? LOCALE_MAP['pt-BR']
  return new Intl.NumberFormat(cfg.locale).format(value)
}

/** Human duration from minutes, e.g. 90 -> "1h30", 45 -> "45min". */
export function formatDuration(mins: number): string {
  const h = Math.floor(mins / 60)
  const m = mins % 60
  if (h === 0) return `${m}min`
  if (m === 0) return `${h}h`
  return `${h}h${String(m).padStart(2, '0')}`
}

/**
 * Peça de tempo relativo: devolve a chave de i18n e o número. Quem chama
 * decide se usa a forma singular ou plural (t(key, { count })).
 */
export function relativeParts(iso: string, now = Date.now()): { key: string; count: number } {
  const diff = Math.max(0, now - new Date(iso).getTime())
  const minutes = Math.floor(diff / 60_000)
  if (minutes < 1) return { key: 'time.justNow', count: 0 }
  if (minutes < 60) return { key: 'time.minutesAgo', count: minutes }
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return { key: 'time.hoursAgo', count: hours }
  const days = Math.floor(hours / 24)
  if (days < 30) return { key: 'time.daysAgo', count: days }
  const months = Math.floor(days / 30)
  if (months < 12) return { key: 'time.monthsAgo', count: months }
  return { key: 'time.yearsAgo', count: Math.floor(months / 12) }
}

/** Mês e ano por extenso — usado nas datas de entrega das recompensas. */
export function formatMonthYear(iso: string, lang = 'pt-BR'): string {
  const map: Record<string, string> = { 'pt-BR': 'pt-BR', en: 'en-US', es: 'es-ES' }
  return new Intl.DateTimeFormat(map[lang] ?? 'pt-BR', { month: 'long', year: 'numeric' }).format(new Date(iso))
}

/** Valor inteiro em moeda, sem centavos — para metas e KPIs. */
export function formatMoney(value: number, lang = 'pt-BR'): string {
  const map: Record<string, { locale: string; currency: string }> = {
    'pt-BR': { locale: 'pt-BR', currency: 'BRL' },
    en: { locale: 'en-US', currency: 'USD' },
    es: { locale: 'es-ES', currency: 'EUR' },
  }
  const cfg = map[lang] ?? map['pt-BR']
  return new Intl.NumberFormat(cfg.locale, {
    style: 'currency',
    currency: cfg.currency,
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(value)
}

/** Data curta para o input `date` (yyyy-mm-dd). */
export function toDateInput(iso: string): string {
  const d = new Date(iso)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

/** ISO a partir do valor de um input `date`, fixando o fim do dia. */
export function fromDateInput(value: string, endOfDay = true): string {
  const d = new Date(`${value}T${endOfDay ? '23:59' : '12:00'}:00`)
  return Number.isNaN(d.getTime()) ? new Date().toISOString() : d.toISOString()
}
