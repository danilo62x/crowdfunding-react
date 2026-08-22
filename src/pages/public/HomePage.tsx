import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { usePageTitle } from '@/hooks/usePageTitle'
import { useNow } from '@/hooks/useNow'
import { useCrowdStore } from '@/stores/crowd'
import { CATEGORIES } from '@/data/mock'
import { almostThereCampaigns, isCounted, trendingCampaigns } from '@/data/query'
import { formatMoney, formatNumber } from '@/lib/format'
import CampaignCard from '@/components/cf/CampaignCard'
import CategoryCard from '@/components/cf/CategoryCard'
import UpdateCard from '@/components/cf/UpdateCard'
import EmptyState from '@/components/ui/EmptyState'
import IconBase from '@/components/ui/IconBase'

export default function HomePage() {
  const { t, i18n } = useTranslation()
  usePageTitle()
  const now = useNow()
  const campaigns = useCrowdStore((s) => s.campaigns)
  const pledges = useCrowdStore((s) => s.pledges)
  const updates = useCrowdStore((s) => s.updates)

  const published = useMemo(
    () => campaigns.filter((c) => c.status !== 'rascunho' && c.status !== 'analise'),
    [campaigns]
  )

  const trending = useMemo(() => trendingCampaigns(published, pledges, 4, now), [published, pledges, now])
  const featured = trending[0] ?? published[0]
  const rest = trending.filter((c) => c.id !== featured?.id)
  const almost = useMemo(() => almostThereCampaigns(published, pledges, now), [published, pledges, now])

  const latestUpdates = useMemo(() => {
    const publicIds = new Set(published.map((c) => c.id))
    return updates
      .filter((u) => publicIds.has(u.campaignId) && u.publicPost)
      .filter((u) => new Date(u.at).getTime() <= now)
      .sort((a, b) => (a.at < b.at ? 1 : -1))
      .slice(0, 3)
  }, [updates, published, now])

  const totals = useMemo(() => {
    const ids = new Set(published.map((c) => c.id))
    const counted = pledges.filter((p) => ids.has(p.campaignId) && isCounted(p))
    return {
      campaigns: published.length,
      raised: counted.reduce((sum, p) => sum + p.amount, 0),
      backers: new Set(counted.map((p) => p.backerId)).size,
    }
  }, [published, pledges])

  const steps = [1, 2, 3].map((n) => ({
    n,
    icon: n === 1 ? 'search' : n === 2 ? 'heart' : 'receipt',
    title: t(`home.step${n}Title`),
    desc: t(`home.step${n}Desc`),
  }))

  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden border-b border-themed">
        <div className="absolute inset-0 -z-10 bg-gradient-to-br from-brand-50 via-transparent to-warning-50/50 dark:from-brand-500/10 dark:to-warning-500/5" />
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
          <div className="max-w-3xl">
            <span className="inline-flex items-center gap-2 rounded-full bg-brand-500/10 px-3 py-1 text-xs font-semibold tracking-wider text-brand-600 uppercase dark:text-brand-400">
              <IconBase name="rocket" size={13} />
              {t('home.heroKicker')}
            </span>
            <h1 className="mt-5 text-title-sm font-bold text-heading sm:text-title-md lg:text-title-lg">
              {t('home.heroTitle')}
            </h1>
            <p className="mt-5 max-w-2xl text-base leading-relaxed text-muted sm:text-lg">{t('home.heroSubtitle')}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                to="/campanhas"
                className="inline-flex h-12 items-center gap-2 rounded-lg bg-brand-500 px-6 text-sm font-medium text-white transition hover:bg-brand-600"
              >
                <IconBase name="search" size={18} />
                {t('home.heroCta')}
              </Link>
              <Link
                to="/como-funciona"
                className="inline-flex h-12 items-center gap-2 rounded-lg border border-themed px-6 text-sm font-medium text-body transition hover:bg-white/60 dark:hover:bg-gray-800"
              >
                {t('home.heroSecondary')}
                <IconBase name="arrow-right" size={16} />
              </Link>
            </div>
          </div>

          <dl className="mt-12 grid grid-cols-1 gap-4 sm:grid-cols-3">
            {[
              { value: formatNumber(totals.campaigns, i18n.language), label: t('home.statsCampaigns') },
              { value: formatMoney(totals.raised, i18n.language), label: t('home.statsRaised') },
              { value: formatNumber(totals.backers, i18n.language), label: t('home.statsBackers') },
            ].map((stat) => (
              <div key={stat.label} className="surface-card min-w-0 rounded-2xl border p-5">
                <dt className="truncate text-title-sm font-bold text-heading">{stat.value}</dt>
                <dd className="mt-1 text-sm text-muted">{stat.label}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* Destaque */}
      {featured && (
        <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
          <SectionHead title={t('home.featured')} hint={t('home.featuredHint')} />
          <div className="mt-6">
            <CampaignCard campaign={featured} pledges={pledges} now={now} featured trending />
          </div>
        </section>
      )}

      {/* Em alta */}
      <section className="border-t border-themed bg-gray-50/60 dark:bg-gray-900/40">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
          <SectionHead title={t('home.trending')} hint={t('home.trendingHint')} to="/campanhas" />
          {rest.length === 0 ? (
            <EmptyState icon="flame" title={t('home.emptyTrending')} />
          ) : (
            <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {rest.map((campaign) => (
                <CampaignCard key={campaign.id} campaign={campaign} pledges={pledges} now={now} trending />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Categorias */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <SectionHead title={t('home.categories')} hint={t('home.categoriesHint')} />
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
          {CATEGORIES.map((category) => (
            <CategoryCard key={category.id} category={category} campaigns={campaigns} pledges={pledges} />
          ))}
        </div>
      </section>

      {/* Quase lá */}
      <section className="border-t border-themed bg-gray-50/60 dark:bg-gray-900/40">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
          <SectionHead title={t('home.almostThere')} hint={t('home.almostThereHint')} />
          {almost.length === 0 ? (
            <EmptyState icon="target" title={t('home.emptyAlmost')} />
          ) : (
            <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {almost.map((campaign) => (
                <CampaignCard key={campaign.id} campaign={campaign} pledges={pledges} now={now} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Novidades */}
      {latestUpdates.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
          <SectionHead title={t('home.latestUpdates')} hint={t('home.latestUpdatesHint')} />
          <div className="mt-6 grid gap-6 lg:grid-cols-3">
            {latestUpdates.map((update) => (
              <UpdateCard
                key={update.id}
                update={update}
                campaign={campaigns.find((c) => c.id === update.campaignId)}
                withLink
              />
            ))}
          </div>
        </section>
      )}

      {/* Como funciona */}
      <section className="border-t border-themed bg-gray-50/60 dark:bg-gray-900/40">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
          <SectionHead title={t('home.howItWorks')} hint={t('home.howItWorksHint')} to="/como-funciona" />
          <div className="mt-6 grid gap-6 md:grid-cols-3">
            {steps.map((step) => (
              <div key={step.n} className="surface-card min-w-0 rounded-2xl border p-6">
                <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-brand-50 text-brand-500 dark:bg-brand-500/15">
                  <IconBase name={step.icon} size={22} />
                </span>
                <p className="mt-4 text-xs font-semibold tracking-wider text-muted uppercase">
                  {String(step.n).padStart(2, '0')}
                </p>
                <h3 className="mt-1 font-semibold text-heading">{step.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted">{step.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  )
}

function SectionHead({ title, hint, to }: { title: string; hint?: string; to?: string }) {
  const { t } = useTranslation()
  return (
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div className="min-w-0">
        <h2 className="text-title-sm font-bold text-heading">{title}</h2>
        {hint && <p className="mt-1.5 max-w-2xl text-sm text-muted">{hint}</p>}
      </div>
      {to && (
        <Link
          to={to}
          className="inline-flex shrink-0 items-center gap-1.5 text-sm font-medium text-brand-500 transition hover:text-brand-600"
        >
          {t('common.viewAll')}
          <IconBase name="arrow-right" size={16} />
        </Link>
      )}
    </div>
  )
}
