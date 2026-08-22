import { useTranslation } from 'react-i18next'
import IconBase from '@/components/ui/IconBase'
import { formatMoney, formatMonthYear } from '@/lib/format'
import { claimedOf, isLowStock, isSoldOut, remainingOf } from '@/data/query'
import type { Pledge, Reward } from '@/data/types'

interface Props {
  reward: Reward
  pledges: Pledge[]
  selected?: boolean
  /** Sem ação, o cartão é só leitura (campanha encerrada, por exemplo). */
  onSelect?: (reward: Reward) => void
  disabled?: boolean
}

/**
 * Cartão de uma faixa de apoio. Faixa esgotada aparece riscada e não pode ser
 * escolhida — o restante sai de `stock` menos os apoios que seguram a vaga.
 */
export default function RewardCard({ reward, pledges, selected = false, onSelect, disabled = false }: Props) {
  const { t, i18n } = useTranslation()
  const lang = i18n.language

  const soldOut = isSoldOut(reward, pledges)
  const low = isLowStock(reward, pledges)
  const remaining = remainingOf(reward, pledges)
  const claimed = claimedOf(reward, pledges)
  const blocked = soldOut || disabled

  const border = selected
    ? 'border-brand-500 ring-2 ring-brand-500/20'
    : soldOut
      ? 'border-themed opacity-70'
      : 'border-themed hover:border-brand-300'

  return (
    <div className={`surface-card min-w-0 rounded-2xl border p-5 transition ${border}`}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <p className="text-lg font-bold text-brand-500">{formatMoney(reward.minAmount, lang)}</p>
        <div className="flex flex-wrap items-center gap-1.5">
          <span
            className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium ${
              reward.physical
                ? 'bg-blue-light-50 text-blue-light-700 dark:bg-blue-light-500/15 dark:text-blue-light-500'
                : 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300'
            }`}
          >
            <IconBase name={reward.physical ? 'truck' : 'zap'} size={11} />
            {reward.physical ? t('campaign.physical') : t('campaign.digital')}
          </span>
          {soldOut && (
            <span className="inline-flex items-center gap-1 rounded-full bg-error-50 px-2 py-0.5 text-[11px] font-semibold text-error-600 dark:bg-error-500/15 dark:text-error-500">
              <IconBase name="x" size={11} strokeWidth={2.4} />
              {t('campaign.soldOut')}
            </span>
          )}
        </div>
      </div>

      <h4 className={`mt-2 min-w-0 font-semibold text-heading ${soldOut ? 'line-through decoration-error-400' : ''}`}>
        {reward.title}
      </h4>
      <p className={`mt-1.5 min-w-0 text-sm leading-relaxed text-muted ${soldOut ? 'line-through decoration-gray-400' : ''}`}>
        {reward.description}
      </p>

      {reward.items.length > 0 && (
        <>
          <p className="mt-4 text-xs font-semibold tracking-wider text-muted uppercase">{t('campaign.includes')}</p>
          <ul className="mt-2 space-y-1.5">
            {reward.items.map((item) => (
              <li key={item} className="flex min-w-0 gap-2 text-sm text-body">
                <IconBase name="check" size={15} className="mt-0.5 shrink-0 text-success-500" />
                <span className="min-w-0">{item}</span>
              </li>
            ))}
          </ul>
        </>
      )}

      <div className="mt-4 flex flex-col items-start gap-1.5 border-t border-themed pt-3 text-xs text-muted">
        <p className="inline-flex items-center gap-1.5">
          <IconBase name="calendar" size={13} />
          {t('campaign.delivery', { date: formatMonthYear(reward.deliveryAt, lang) })}
        </p>
        <p className="inline-flex items-center gap-1.5">
          <IconBase name="package" size={13} />
          {remaining === null ? (
            t('campaign.unlimited')
          ) : (
            <span className={soldOut ? 'font-semibold text-error-500' : low ? 'font-semibold text-warning-600' : ''}>
              {t('campaign.remaining', { count: remaining, total: reward.stock })}
            </span>
          )}
        </p>
        {claimed > 0 && (
          <p className="inline-flex items-center gap-1.5">
            <IconBase name="users" size={13} />
            {t('campaign.claimed', { count: claimed })}
          </p>
        )}
      </div>

      {onSelect && (
        <button
          type="button"
          disabled={blocked}
          onClick={() => onSelect(reward)}
          className={`focus-ring mt-4 flex h-10 w-full items-center justify-center gap-2 rounded-lg text-sm font-medium transition ${
            selected
              ? 'bg-brand-500 text-white'
              : blocked
                ? 'cursor-not-allowed border border-themed text-muted opacity-60'
                : 'border border-themed text-body hover:bg-gray-50 dark:hover:bg-gray-800'
          }`}
        >
          {selected && <IconBase name="check" size={16} />}
          {soldOut ? t('campaign.soldOut') : selected ? t('back.selected') : t('back.select')}
        </button>
      )}
    </div>
  )
}
