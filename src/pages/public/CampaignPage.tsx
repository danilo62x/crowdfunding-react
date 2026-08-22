import { useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { usePageTitle } from '@/hooks/usePageTitle'
import { useNow } from '@/hooks/useNow'
import { useCrowdStore } from '@/stores/crowd'
import { useUiStore } from '@/stores/ui'
import { usePledgeStore } from '@/stores/pledge'
import { CATEGORIES, CREATORS, cfImage } from '@/data/mock'
import {
  campaignBySlug,
  categoryById,
  creatorById,
  isLive,
  isSoldOut,
  recentPledges,
  updatesOf,
} from '@/data/query'
import { formatDate } from '@/lib/format'
import CampaignBody from '@/components/cf/CampaignBody'
import GoalBar from '@/components/cf/GoalBar'
import OutcomeNotice from '@/components/cf/OutcomeNotice'
import RewardCard from '@/components/cf/RewardCard'
import UpdateCard from '@/components/cf/UpdateCard'
import BackerRow from '@/components/cf/BackerRow'
import { CampaignStatusPill, ModelPill } from '@/components/cf/StatusPill'
import Avatar from '@/components/ui/Avatar'
import Breadcrumb from '@/components/ui/Breadcrumb'
import EmptyState from '@/components/ui/EmptyState'
import IconBase from '@/components/ui/IconBase'
import Tabs from '@/components/ui/Tabs'

export default function CampaignPage() {
  const { t, i18n } = useTranslation()
  const { slug = '' } = useParams()
  const navigate = useNavigate()
  const now = useNow()

  const campaigns = useCrowdStore((s) => s.campaigns)
  const pledges = useCrowdStore((s) => s.pledges)
  const backers = useCrowdStore((s) => s.backers)
  const updates = useCrowdStore((s) => s.updates)

  const isFavorite = useUiStore((s) => s.isFavorite)
  const toggleFavorite = useUiStore((s) => s.toggleFavorite)
  const notify = useUiStore((s) => s.notify)
  const startPledge = usePledgeStore((s) => s.start)

  const [tab, setTab] = useState(0)
  const [openFaq, setOpenFaq] = useState<number | null>(0)

  const campaign = useMemo(() => campaignBySlug(campaigns, slug), [campaigns, slug])
  usePageTitle(campaign?.title)

  const campaignUpdates = useMemo(
    () => (campaign ? updatesOf(updates, campaign.id, true, now) : []),
    [updates, campaign, now]
  )
  const latestBackers = useMemo(
    () => (campaign ? recentPledges(pledges, campaign.id, 10) : []),
    [pledges, campaign]
  )

  if (!campaign) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 sm:px-6">
        <EmptyState
          icon="search"
          title={t('detail.notFound')}
          description={t('detail.notFoundDesc')}
          action={
            <Link
              to="/campanhas"
              className="inline-flex h-11 items-center gap-2 rounded-lg bg-brand-500 px-5 text-sm font-medium text-white transition hover:bg-brand-600"
            >
              {t('detail.backToDiscover')}
              <IconBase name="arrow-right" size={16} />
            </Link>
          }
        />
      </div>
    )
  }

  const category = categoryById(CATEGORIES, campaign.categoryId)
  const creator = creatorById(CREATORS, campaign.creatorId)
  const live = isLive(campaign, now)
  const saved = isFavorite(campaign.id)

  const chooseReward = (rewardId: number | null, minAmount: number) => {
    startPledge(campaign.id, rewardId, minAmount)
    navigate(`/campanha/${campaign.slug}/apoiar`)
  }

  const faqs = [1, 2, 3].map((n) => ({ q: t(`detail.faq${n}Q`), a: t(`detail.faq${n}A`) }))

  const tabs = [
    {
      label: t('detail.story'),
      icon: 'file-text',
      content: (
        <div className="min-w-0">
          <CampaignBody blocks={campaign.blocks} />
          <div className="mt-8 rounded-xl border border-themed p-5">
            <h3 className="flex items-center gap-2 text-sm font-semibold text-heading">
              <IconBase name="shield" size={16} className="text-brand-500" />
              {t('detail.riskTitle')}
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-muted">{t('detail.riskDesc')}</p>
          </div>
        </div>
      ),
    },
    {
      label: t('detail.rewards'),
      icon: 'gift',
      content: (
        <div className="min-w-0">
          <p className="mb-4 text-sm text-muted">{t('detail.chooseReward')}</p>
          <div className="grid gap-4 sm:grid-cols-2">
            {campaign.rewards.map((reward) => (
              <RewardCard
                key={reward.id}
                reward={reward}
                pledges={pledges}
                disabled={!live}
                onSelect={live ? (r) => chooseReward(r.id, r.minAmount) : undefined}
              />
            ))}
          </div>
          {live && (
            <div className="mt-4 flex flex-col gap-3 rounded-2xl border border-dashed border-themed p-5 sm:flex-row sm:items-center">
              <div className="min-w-0 flex-1">
                <p className="font-semibold text-heading">{t('detail.noRewardTitle')}</p>
                <p className="mt-1 text-sm text-muted">{t('detail.noRewardDesc')}</p>
              </div>
              <button
                type="button"
                onClick={() => chooseReward(null, 0)}
                className="inline-flex h-10 shrink-0 items-center gap-2 rounded-lg border border-themed px-4 text-sm font-medium text-body transition hover:bg-gray-50 dark:hover:bg-gray-800"
              >
                <IconBase name="heart" size={16} />
                {t('campaign.backNow')}
              </button>
            </div>
          )}
        </div>
      ),
    },
    {
      label: t('detail.updates'),
      icon: 'megaphone',
      content:
        campaignUpdates.length === 0 ? (
          <EmptyState icon="megaphone" title={t('detail.updatesEmpty')} />
        ) : (
          <div className="grid min-w-0 gap-4">
            {campaignUpdates.map((update) => (
              <UpdateCard key={update.id} update={update} />
            ))}
          </div>
        ),
    },
    {
      label: t('detail.backers'),
      icon: 'users',
      content:
        latestBackers.length === 0 ? (
          <EmptyState icon="users" title={t('detail.backersEmpty')} />
        ) : (
          <div className="min-w-0">
            <p className="mb-2 text-sm text-muted">{t('detail.backersHint')}</p>
            <ul className="divide-y divide-[color:var(--tx-border)]">
              {latestBackers.map((pledge) => (
                <BackerRow key={pledge.id} pledge={pledge} backers={backers} campaigns={campaigns} />
              ))}
            </ul>
          </div>
        ),
    },
    {
      label: t('detail.questions'),
      icon: 'help',
      content: (
        <ul className="min-w-0 divide-y divide-[color:var(--tx-border)]">
          {faqs.map((faq, i) => (
            <li key={faq.q}>
              <button
                type="button"
                onClick={() => setOpenFaq(openFaq === i ? null : i)}
                className="flex w-full items-center justify-between gap-3 py-4 text-left"
              >
                <span className="min-w-0 text-sm font-medium text-heading">{faq.q}</span>
                <IconBase
                  name="chevron-down"
                  size={18}
                  className={`shrink-0 text-muted transition ${openFaq === i ? 'rotate-180' : ''}`}
                />
              </button>
              {openFaq === i && <p className="pb-4 text-sm leading-relaxed text-muted">{faq.a}</p>}
            </li>
          ))}
        </ul>
      ),
    },
  ]

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <Breadcrumb
        items={[
          { label: t('nav.home'), href: '/' },
          { label: t('nav.discover'), href: '/campanhas' },
          { label: campaign.title },
        ]}
      />

      <div className="mt-5 grid gap-8 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="min-w-0">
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
            <CampaignStatusPill status={live ? 'no-ar' : 'encerrada'} />
            <ModelPill model={campaign.model} withHint />
          </div>

          <h1 className="mt-3 text-title-sm font-bold text-heading sm:text-title-md">{campaign.title}</h1>
          <p className="mt-3 text-base leading-relaxed text-muted">{campaign.tagline}</p>

          <img
            src={cfImage(campaign.coverSeed, 1400, 800)}
            alt={campaign.title}
            className="mt-6 aspect-[16/9] w-full rounded-2xl object-cover"
          />

          <div className="mt-8">
            <Tabs tabs={tabs} value={tab} onChange={setTab} />
          </div>
        </div>

        {/* Coluna da meta */}
        <aside className="min-w-0 lg:sticky lg:top-24 lg:self-start">
          <div className="surface-card rounded-2xl border p-6 shadow-theme-sm">
            <GoalBar campaign={campaign} pledges={pledges} now={now} />

            <div className="mt-5 space-y-2">
              {live ? (
                <Link
                  to={`/campanha/${campaign.slug}/apoiar`}
                  onClick={() => startPledge(campaign.id)}
                  className="flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-brand-500 text-sm font-medium text-white transition hover:bg-brand-600"
                >
                  <IconBase name="heart" size={18} />
                  {t('campaign.backThis')}
                </Link>
              ) : (
                <div className="rounded-lg border border-dashed border-themed px-4 py-3 text-center text-sm text-muted">
                  {t('back.closedTitle')}
                </div>
              )}
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    toggleFavorite(campaign.id)
                    notify(saved ? t('toast.favoriteRemoved') : t('toast.favoriteAdded'), 'success')
                  }}
                  className={`flex h-10 flex-1 items-center justify-center gap-2 rounded-lg border text-sm font-medium transition ${
                    saved
                      ? 'border-brand-300 bg-brand-50 text-brand-600 dark:bg-brand-500/15 dark:text-brand-400'
                      : 'border-themed text-body hover:bg-gray-50 dark:hover:bg-gray-800'
                  }`}
                >
                  <IconBase name="star" size={16} />
                  {saved ? t('campaign.unfavorite') : t('campaign.favorite')}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (navigator.clipboard) navigator.clipboard.writeText(window.location.href).catch(() => {})
                    notify(t('toast.copied'), 'success')
                  }}
                  aria-label={t('common.share')}
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-themed text-body transition hover:bg-gray-50 dark:hover:bg-gray-800"
                >
                  <IconBase name="share" size={16} />
                </button>
              </div>
            </div>

            <dl className="mt-5 space-y-2 border-t border-themed pt-4 text-sm">
              <div className="flex justify-between gap-3">
                <dt className="text-muted">{t('campaign.model')}</dt>
                <dd className="min-w-0 text-right font-medium text-heading">{t(`model.${campaign.model}`)}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-muted">{t('editor.fieldDeadline')}</dt>
                <dd className="min-w-0 text-right font-medium text-heading">
                  {formatDate(campaign.deadlineAt, i18n.language)}
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-muted">{t('campaign.rewards')}</dt>
                <dd className="min-w-0 text-right font-medium text-heading">
                  {campaign.rewards.filter((r) => !isSoldOut(r, pledges)).length} / {campaign.rewards.length}
                </dd>
              </div>
            </dl>

            <p className="mt-3 text-xs text-muted">{t(`modelShort.${campaign.model}`)}</p>
          </div>

          {!live && (
            <div className="mt-5">
              <OutcomeNotice campaign={campaign} pledges={pledges} now={now} />
            </div>
          )}

          {creator && (
            <div className="surface-card mt-5 rounded-2xl border p-6">
              <h2 className="text-sm font-semibold text-heading">{t('campaign.aboutCreator')}</h2>
              <div className="mt-4 flex min-w-0 items-center gap-3">
                <Avatar src={creator.avatar} name={creator.name} size="lg" />
                <div className="min-w-0">
                  <p className="truncate font-semibold text-heading">{creator.name}</p>
                  <p className="truncate text-xs text-muted">{creator.city}</p>
                </div>
              </div>
              <p className="mt-4 text-sm leading-relaxed text-muted">{creator.bio}</p>
              <p className="mt-3 inline-flex items-center gap-1.5 text-xs text-muted">
                <IconBase name="target" size={13} />
                {t('campaign.creatorCampaigns', { count: creator.campaignCount })}
              </p>
            </div>
          )}
        </aside>
      </div>
    </div>
  )
}
