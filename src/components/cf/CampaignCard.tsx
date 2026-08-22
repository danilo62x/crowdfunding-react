import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import IconBase from '@/components/ui/IconBase'
import GoalBar from './GoalBar'
import { CampaignStatusPill, ModelPill, OutcomePill } from './StatusPill'
import { cfImage, CATEGORIES } from '@/data/mock'
import { categoryById, isAlmostThere, isLive, outcomeOf, raisedOf, trendingScore } from '@/data/query'
import type { Campaign, Pledge } from '@/data/types'

interface Props {
  campaign: Campaign
  pledges: Pledge[]
  now: number
  /** Marca a campanha como "em alta" (a lista de fora decide quem é). */
  trending?: boolean
  featured?: boolean
}

export default function CampaignCard({ campaign, pledges, now, trending = false, featured = false }: Props) {
  const { t } = useTranslation()
  const category = categoryById(CATEGORIES, campaign.categoryId)
  const raised = raisedOf(pledges, campaign.id)
  const live = isLive(campaign, now)
  const outcome = outcomeOf(campaign, raised, now)
  const almost = isAlmostThere(campaign, pledges, now)
  const reached = raised >= campaign.goal
  const hot = trending || trendingScore(campaign, pledges, now) > 0

  return (
    <article
      className={`surface-card group flex min-w-0 flex-col overflow-hidden rounded-2xl border shadow-theme-xs transition hover:shadow-theme-md ${
        featured ? 'lg:flex-row' : ''
      }`}
    >
      <Link
        to={`/campanha/${campaign.slug}`}
        className={`relative block shrink-0 overflow-hidden ${featured ? 'lg:w-1/2' : ''}`}
      >
        <img
          src={cfImage(campaign.coverSeed, featured ? 1200 : 720, featured ? 800 : 460)}
          alt={campaign.title}
          loading="lazy"
          className={`w-full object-cover transition duration-500 group-hover:scale-[1.03] ${
            featured ? 'aspect-[16/10] lg:h-full' : 'aspect-[16/10]'
          }`}
        />
        <div className="absolute top-3 left-3 flex flex-wrap gap-2">
          {live && hot && !almost && (
            <span className="inline-flex items-center gap-1 rounded-full bg-warning-500 px-2.5 py-1 text-xs font-semibold text-white shadow-theme-sm">
              <IconBase name="flame" size={12} strokeWidth={2.2} />
              {t('campaign.trending')}
            </span>
          )}
          {live && almost && !reached && (
            <span className="inline-flex items-center gap-1 rounded-full bg-brand-500 px-2.5 py-1 text-xs font-semibold text-white shadow-theme-sm">
              <IconBase name="target" size={12} strokeWidth={2.2} />
              {t('campaign.almostThere')}
            </span>
          )}
          {reached && (
            <span className="inline-flex items-center gap-1 rounded-full bg-success-500 px-2.5 py-1 text-xs font-semibold text-white shadow-theme-sm">
              <IconBase name="check-circle" size={12} strokeWidth={2.2} />
              {t('campaign.goalReached')}
            </span>
          )}
        </div>
      </Link>

      <div className={`flex min-w-0 flex-1 flex-col p-5 ${featured ? 'lg:p-7' : ''}`}>
        <div className="flex flex-wrap items-center gap-2">
          {category && (
            <Link
              to={`/categoria/${category.slug}`}
              className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium"
              style={{ backgroundColor: `${category.color}1a`, color: category.color }}
            >
              <IconBase name={category.icon} size={12} />
              {category.name}
            </Link>
          )}
          {outcome ? <OutcomePill outcome={outcome} /> : <ModelPill model={campaign.model} />}
          {!live && !outcome && <CampaignStatusPill status={campaign.status} />}
        </div>

        <h3 className={`mt-3 min-w-0 font-bold text-heading ${featured ? 'text-title-sm' : 'text-lg'}`}>
          <Link to={`/campanha/${campaign.slug}`} className="transition hover:text-brand-500">
            {campaign.title}
          </Link>
        </h3>
        <p className={`mt-2 min-w-0 text-sm leading-relaxed text-muted ${featured ? '' : 'line-clamp-2'}`}>
          {campaign.tagline}
        </p>

        <div className="mt-4 pt-1">
          <GoalBar campaign={campaign} pledges={pledges} now={now} compact={!featured} />
        </div>

        {featured && (
          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              to={live ? `/campanha/${campaign.slug}/apoiar` : `/campanha/${campaign.slug}`}
              className="inline-flex h-11 items-center gap-2 rounded-lg bg-brand-500 px-5 text-sm font-medium text-white transition hover:bg-brand-600"
            >
              <IconBase name="heart" size={16} />
              {live ? t('campaign.backNow') : t('campaign.viewCampaign')}
            </Link>
            <Link
              to={`/campanha/${campaign.slug}`}
              className="inline-flex h-11 items-center gap-2 rounded-lg border border-themed px-5 text-sm font-medium text-body transition hover:bg-gray-50 dark:hover:bg-gray-800"
            >
              {t('detail.story')}
              <IconBase name="arrow-right" size={16} />
            </Link>
          </div>
        )}
      </div>
    </article>
  )
}
