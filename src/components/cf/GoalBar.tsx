import { useTranslation } from 'react-i18next'
import IconBase from '@/components/ui/IconBase'
import { formatMoney, formatNumber } from '@/lib/format'
import {
  backerCountOf,
  barWidth,
  daysLeftOf,
  effectiveStatus,
  hoursLeftOf,
  isLive,
  missingToGoal,
  outcomeOf,
  progressOf,
  raisedOf,
} from '@/data/query'
import type { Campaign, Pledge } from '@/data/types'

interface Props {
  campaign: Campaign
  pledges: Pledge[]
  now: number
  /** Versão enxuta usada dentro dos cartões da grade. */
  compact?: boolean
}

/**
 * Barra de meta. **Nada aqui é lido da campanha**: arrecadado, apoiadores e
 * percentual saem da soma dos apoios confirmados, e o prazo sai de `deadlineAt`.
 */
export default function GoalBar({ campaign, pledges, now, compact = false }: Props) {
  const { t, i18n } = useTranslation()
  const lang = i18n.language

  const raised = raisedOf(pledges, campaign.id)
  const percent = progressOf(raised, campaign.goal)
  const width = barWidth(raised, campaign.goal)
  const backers = backerCountOf(pledges, campaign.id)
  const live = isLive(campaign, now)
  const days = daysLeftOf(campaign.deadlineAt, now)
  const hours = hoursLeftOf(campaign.deadlineAt, now)
  const outcome = outcomeOf(campaign, raised, now)
  const reached = raised >= campaign.goal

  const barColor = reached ? 'bg-success-500' : outcome === 'falhou' ? 'bg-error-400' : 'bg-brand-500'

  // Rascunho e análise ainda não têm prazo correndo: mostram a própria situação.
  const state = effectiveStatus(campaign, now)
  const deadlineLabel =
    state === 'no-ar'
      ? days <= 1
        ? hours <= 24 && hours > 0
          ? t('campaign.hoursLeft', { count: hours })
          : t('campaign.lastDay')
        : t('campaign.daysLeft', { count: days })
      : state === 'encerrada'
        ? t('campaign.ended')
        : t(`status.${state}`)

  if (compact) {
    return (
      <div className="min-w-0">
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-gray-200 dark:bg-gray-700">
          <div className={`h-full rounded-full transition-all ${barColor}`} style={{ width: `${width}%` }} />
        </div>
        <div className="mt-2 flex flex-wrap items-baseline gap-x-2 gap-y-1">
          <span className="text-sm font-bold text-heading">{formatMoney(raised, lang)}</span>
          <span className="text-xs text-muted">{t('campaign.raisedOfGoal', { goal: formatMoney(campaign.goal, lang) })}</span>
          <span className={`ml-auto text-xs font-semibold ${reached ? 'text-success-600' : 'text-brand-500'}`}>
            {Math.round(percent)}%
          </span>
        </div>
        <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted">
          <span className="inline-flex items-center gap-1">
            <IconBase name="users" size={13} />
            {t('campaign.backers', { count: backers })}
          </span>
          <span className="inline-flex items-center gap-1">
            <IconBase name="clock" size={13} />
            {deadlineLabel}
          </span>
        </div>
      </div>
    )
  }

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div className="min-w-0">
          <p className="text-title-sm font-bold text-heading">{formatMoney(raised, lang)}</p>
          <p className="mt-0.5 text-sm text-muted">
            {t('campaign.raisedOfGoal', { goal: formatMoney(campaign.goal, lang) })}
          </p>
        </div>
        <span
          className={`rounded-full px-3 py-1 text-sm font-bold ${
            reached
              ? 'bg-success-50 text-success-700 dark:bg-success-500/15 dark:text-success-500'
              : 'bg-brand-50 text-brand-600 dark:bg-brand-500/15 dark:text-brand-400'
          }`}
        >
          {Math.round(percent)}%
        </span>
      </div>

      <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-gray-200 dark:bg-gray-700">
        <div className={`h-full rounded-full transition-all duration-500 ${barColor}`} style={{ width: `${width}%` }} />
      </div>

      <dl className="mt-4 grid grid-cols-2 gap-3">
        <div className="min-w-0 rounded-xl border border-themed p-3">
          <dt className="text-xs text-muted">{t('campaign.backersLabel')}</dt>
          <dd className="mt-0.5 text-lg font-bold text-heading">{formatNumber(backers, lang)}</dd>
        </div>
        <div className="min-w-0 rounded-xl border border-themed p-3">
          <dt className="text-xs text-muted">{t('campaign.daysLeftLabel')}</dt>
          <dd className="mt-0.5 text-lg font-bold text-heading">{live ? formatNumber(days, lang) : '—'}</dd>
        </div>
        <div className="col-span-2 min-w-0 rounded-xl border border-themed p-3">
          <dt className="text-xs text-muted">{t('campaign.goal')}</dt>
          <dd className="mt-0.5 truncate text-lg font-bold text-heading">{formatMoney(campaign.goal, lang)}</dd>
        </div>
      </dl>

      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
        <span className="inline-flex items-center gap-1.5 text-muted">
          <IconBase name="clock" size={15} />
          {deadlineLabel}
        </span>
        <span
          className={`inline-flex items-center gap-1.5 font-medium ${reached ? 'text-success-600' : 'text-brand-500'}`}
        >
          <IconBase name={reached ? 'check-circle' : 'target'} size={15} />
          {reached
            ? t('campaign.goalReached')
            : t('campaign.missing', { amount: formatMoney(missingToGoal(raised, campaign.goal), lang) })}
        </span>
      </div>
    </div>
  )
}
