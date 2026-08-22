import { useTranslation } from 'react-i18next'
import { formatMoney } from '@/lib/format'
import type { ExpenseGroup } from '@/data/query'

const COLORS: Record<string, string> = {
  producao: '#465fff',
  material: '#12b76a',
  logistica: '#f79009',
  equipe: '#0ba5ec',
  taxas: '#f04438',
  comunicacao: '#7592ff',
}

/** Soma das despesas por rubrica, com a fatia de cada uma sobre o total gasto. */
export default function ExpenseBars({ groups }: { groups: ExpenseGroup[] }) {
  const { t, i18n } = useTranslation()

  return (
    <ul className="space-y-4">
      {groups.map((group) => (
        <li key={group.category} className="min-w-0">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <span className="inline-flex min-w-0 items-center gap-2 text-sm font-medium text-heading">
              <span
                className="h-2.5 w-2.5 shrink-0 rounded-full"
                style={{ backgroundColor: COLORS[group.category] ?? '#98a2b3' }}
              />
              <span className="truncate">{t(`expenseCategory.${group.category}`)}</span>
            </span>
            <span className="text-sm font-semibold text-heading">{formatMoney(group.amount, i18n.language)}</span>
          </div>
          <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-gray-200 dark:bg-gray-700">
            <div
              className="h-full rounded-full"
              style={{ width: `${group.share}%`, backgroundColor: COLORS[group.category] ?? '#98a2b3' }}
            />
          </div>
          <p className="mt-1 text-xs text-muted">
            {t('accountability.shareOfSpent', { percent: group.share.toFixed(1) })} ·{' '}
            {t('accountability.entries', { count: group.count })}
          </p>
        </li>
      ))}
    </ul>
  )
}
