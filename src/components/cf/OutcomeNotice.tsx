import { useTranslation } from 'react-i18next'
import IconBase from '@/components/ui/IconBase'
import { formatMoney } from '@/lib/format'
import { outcomeOf, raisedOf } from '@/data/query'
import type { Campaign, Pledge } from '@/data/types'

interface Props {
  campaign: Campaign
  pledges: Pledge[]
  now: number
}

const TONE = {
  sucesso: {
    wrap: 'border-success-200 bg-success-50 dark:border-success-500/30 dark:bg-success-500/10',
    color: 'text-success-700 dark:text-success-500',
    icon: 'check-circle',
  },
  parcial: {
    wrap: 'border-warning-200 bg-warning-50 dark:border-warning-500/30 dark:bg-warning-500/10',
    color: 'text-warning-700 dark:text-warning-500',
    icon: 'hourglass',
  },
  falhou: {
    wrap: 'border-error-200 bg-error-50 dark:border-error-500/30 dark:bg-error-500/10',
    color: 'text-error-700 dark:text-error-500',
    icon: 'alert-triangle',
  },
} as const

/**
 * Diz, em uma frase, o que aconteceu quando o prazo acabou. O resultado sai do
 * modelo: tudo ou nada abaixo da meta não arrecadou; flexível fica com o valor.
 */
export default function OutcomeNotice({ campaign, pledges, now }: Props) {
  const { t, i18n } = useTranslation()
  const raised = raisedOf(pledges, campaign.id)
  const outcome = outcomeOf(campaign, raised, now)
  if (!outcome) return null

  const tone = TONE[outcome]

  return (
    <div className={`flex gap-3 rounded-xl border p-4 ${tone.wrap}`}>
      <IconBase name={tone.icon} size={20} className={`mt-0.5 shrink-0 ${tone.color}`} />
      <div className="min-w-0">
        <p className={`text-sm font-semibold ${tone.color}`}>
          {t(`outcome.${outcome}`)} · {t(`model.${campaign.model}`)}
        </p>
        <p className="mt-1 text-sm leading-relaxed text-body">
          {t(`outcomeDesc.${outcome}`, { amount: formatMoney(raised, i18n.language) })}
        </p>
      </div>
    </div>
  )
}
