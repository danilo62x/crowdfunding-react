import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import IconBase from '@/components/ui/IconBase'
import TimeAgo from './TimeAgo'
import { formatDate } from '@/lib/format'
import type { Campaign, Update } from '@/data/types'

interface Props {
  update: Update
  campaign?: Campaign
  /** Mostra o link para a campanha (usado na home). */
  withLink?: boolean
}

export default function UpdateCard({ update, campaign, withLink = false }: Props) {
  const { t, i18n } = useTranslation()
  const scheduled = update.scheduledAt !== null && new Date(update.scheduledAt).getTime() > Date.now()

  return (
    <article className="surface-card flex min-w-0 flex-col rounded-2xl border p-5">
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <span
          className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-medium ${
            update.publicPost
              ? 'bg-success-50 text-success-700 dark:bg-success-500/15 dark:text-success-500'
              : 'bg-warning-50 text-warning-700 dark:bg-warning-500/15 dark:text-warning-500'
          }`}
        >
          <IconBase name={update.publicPost ? 'globe' : 'lock'} size={11} />
          {update.publicPost ? t('detail.publicUpdate') : t('detail.supportersOnly')}
        </span>
        {scheduled ? (
          <span className="inline-flex items-center gap-1 rounded-full bg-brand-50 px-2 py-0.5 font-medium text-brand-600 dark:bg-brand-500/15 dark:text-brand-400">
            <IconBase name="clock" size={11} />
            {t('updatesAdmin.scheduledFor', { date: formatDate(update.at, i18n.language) })}
          </span>
        ) : (
          <TimeAgo iso={update.at} className="text-muted" />
        )}
      </div>

      <h3 className="mt-3 min-w-0 text-base font-semibold text-heading">{update.title}</h3>
      <p className="mt-2 min-w-0 text-sm leading-relaxed text-muted">{update.body}</p>

      {withLink && campaign && (
        <Link
          to={`/campanha/${campaign.slug}`}
          className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-brand-500 transition hover:text-brand-600"
        >
          {campaign.title}
          <IconBase name="arrow-right" size={15} />
        </Link>
      )}
    </article>
  )
}
