import { useTranslation } from 'react-i18next'
import Avatar from '@/components/ui/Avatar'
import IconBase from '@/components/ui/IconBase'
import TimeAgo from './TimeAgo'
import { formatMoney } from '@/lib/format'
import { backerLabel, rewardById } from '@/data/query'
import type { Backer, Campaign, Pledge } from '@/data/types'

interface Props {
  pledge: Pledge
  backers: Backer[]
  campaigns: Campaign[]
  /** Verdadeiro na área do criador: mostra o nome mesmo em apoio anônimo. */
  reveal?: boolean
}

/** Linha de apoiador recente. O anônimo some do público, mas não do criador. */
export default function BackerRow({ pledge, backers, campaigns, reveal = false }: Props) {
  const { t, i18n } = useTranslation()
  const anonLabel = t('campaign.anonymous')
  const name = backerLabel(pledge, backers, reveal, anonLabel)
  const hidden = pledge.anonymous && !reveal
  const reward = rewardById(campaigns, pledge.rewardId)
  const backer = backers.find((b) => b.id === pledge.backerId)

  return (
    <li className="flex min-w-0 items-center gap-3 py-3">
      {hidden ? (
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gray-100 text-gray-400 dark:bg-gray-800">
          <IconBase name="user" size={20} />
        </span>
      ) : (
        <Avatar src={backer?.avatar} name={name} size="md" />
      )}
      <div className="min-w-0 flex-1">
        <p className="flex min-w-0 flex-wrap items-center gap-1.5 text-sm font-medium text-heading">
          <span className="truncate">{name}</span>
          {pledge.anonymous && reveal && (
            <span className="rounded-full bg-gray-100 px-1.5 py-0.5 text-[10px] font-medium text-gray-600 dark:bg-gray-800 dark:text-gray-300">
              {t('backersAdmin.anonymousTag')}
            </span>
          )}
        </p>
        <p className="mt-0.5 truncate text-xs text-muted">
          {reward ? reward.title : t('campaign.noReward')}
        </p>
      </div>
      <div className="shrink-0 text-right">
        <p className="text-sm font-semibold text-heading">{formatMoney(pledge.amount, i18n.language)}</p>
        <TimeAgo iso={pledge.at} className="text-xs text-muted" />
      </div>
    </li>
  )
}
