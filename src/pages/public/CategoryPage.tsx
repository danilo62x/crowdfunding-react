import { useMemo } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { usePageTitle } from '@/hooks/usePageTitle'
import { useNow } from '@/hooks/useNow'
import { useCrowdStore } from '@/stores/crowd'
import { CATEGORIES } from '@/data/mock'
import { categoryBySlug, categoryStats, sortCampaigns, trendingCampaigns } from '@/data/query'
import { formatMoney } from '@/lib/format'
import CampaignCard from '@/components/cf/CampaignCard'
import Breadcrumb from '@/components/ui/Breadcrumb'
import EmptyState from '@/components/ui/EmptyState'
import IconBase from '@/components/ui/IconBase'

export default function CategoryPage() {
  const { t, i18n } = useTranslation()
  const { slug = '' } = useParams()
  const now = useNow()
  const campaigns = useCrowdStore((s) => s.campaigns)
  const pledges = useCrowdStore((s) => s.pledges)

  const category = useMemo(() => categoryBySlug(CATEGORIES, slug), [slug])
  usePageTitle(category?.name)

  const published = useMemo(
    () => campaigns.filter((c) => c.status !== 'rascunho' && c.status !== 'analise'),
    [campaigns]
  )

  const list = useMemo(() => {
    if (!category) return []
    const rows = published.filter((c) => c.categoryId === category.id)
    return sortCampaigns(rows, 'encerrando', pledges, now)
  }, [published, category, pledges, now])

  const hot = useMemo(
    () => new Set(trendingCampaigns(published, pledges, 3, now).map((c) => c.id)),
    [published, pledges, now]
  )

  if (!category) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 sm:px-6">
        <EmptyState
          icon="search"
          title={t('category.notFound')}
          action={
            <Link
              to="/campanhas"
              className="inline-flex h-11 items-center gap-2 rounded-lg bg-brand-500 px-5 text-sm font-medium text-white transition hover:bg-brand-600"
            >
              {t('detail.backToDiscover')}
            </Link>
          }
        />
      </div>
    )
  }

  const stats = categoryStats(campaigns, pledges, category.id)

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <Breadcrumb
        items={[
          { label: t('nav.home'), href: '/' },
          { label: t('nav.discover'), href: '/campanhas' },
          { label: category.name },
        ]}
      />

      <header className="mt-5 flex min-w-0 flex-wrap items-center gap-4">
        <span
          className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl"
          style={{ backgroundColor: `${category.color}1a`, color: category.color }}
        >
          <IconBase name={category.icon} size={26} />
        </span>
        <div className="min-w-0">
          <h1 className="text-title-sm font-bold text-heading">{category.name}</h1>
          <p className="mt-1 max-w-2xl text-sm text-muted">{t('category.subtitle')}</p>
        </div>
      </header>

      <dl className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { icon: 'target', value: t('category.statCampaigns', { count: stats.campaigns }), label: category.name },
          { icon: 'dollar', value: formatMoney(stats.raised, i18n.language), label: t('category.statRaised') },
          { icon: 'users', value: t('category.statBackers', { count: stats.backers }), label: t('campaign.backersLabel') },
          { icon: 'flame', value: t('category.statLive', { count: stats.live }), label: t('status.no-ar') },
        ].map((stat) => (
          <div key={stat.label + stat.value} className="surface-card min-w-0 rounded-2xl border p-5">
            <span
              className="flex h-10 w-10 items-center justify-center rounded-xl"
              style={{ backgroundColor: `${category.color}1a`, color: category.color }}
            >
              <IconBase name={stat.icon} size={18} />
            </span>
            <dt className="mt-3 truncate text-lg font-bold text-heading">{stat.value}</dt>
            <dd className="mt-0.5 truncate text-xs text-muted">{stat.label}</dd>
          </div>
        ))}
      </dl>

      <section className="mt-10">
        {list.length === 0 ? (
          <EmptyState
            icon={category.icon}
            title={t('category.empty')}
            description={t('category.emptyDesc')}
            action={
              <Link
                to="/campanhas"
                className="inline-flex h-10 items-center gap-2 rounded-lg bg-brand-500 px-5 text-sm font-medium text-white transition hover:bg-brand-600"
              >
                {t('detail.backToDiscover')}
              </Link>
            }
          />
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {list.map((campaign) => (
              <CampaignCard
                key={campaign.id}
                campaign={campaign}
                pledges={pledges}
                now={now}
                trending={hot.has(campaign.id)}
              />
            ))}
          </div>
        )}
      </section>

      <section className="mt-12 border-t border-themed pt-8">
        <h2 className="text-sm font-semibold tracking-wider text-muted uppercase">{t('category.otherCategories')}</h2>
        <div className="mt-4 flex flex-wrap gap-2">
          {CATEGORIES.filter((c) => c.id !== category.id).map((other) => (
            <Link
              key={other.id}
              to={`/categoria/${other.slug}`}
              className="inline-flex items-center gap-2 rounded-full border border-themed px-4 py-2 text-sm font-medium text-body transition hover:border-brand-300 hover:text-brand-600"
            >
              <IconBase name={other.icon} size={15} />
              {other.name}
            </Link>
          ))}
        </div>
      </section>
    </div>
  )
}
