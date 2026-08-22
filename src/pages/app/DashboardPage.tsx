import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { usePageTitle } from '@/hooks/usePageTitle'
import { useNow } from '@/hooks/useNow'
import { useCrowdStore } from '@/stores/crowd'
import { DEMO_CREATOR_ID } from '@/data/mock'
import {
  backerCountOf,
  dailySeries,
  daysLeftOf,
  effectiveStatus,
  isCounted,
  isLive,
  pledgesOf,
  progressOf,
  raisedOf,
  recentPledges,
  topRewards,
} from '@/data/query'
import { formatMoney, formatNumber } from '@/lib/format'
import PageHeader from '@/components/app/PageHeader'
import CampaignPicker from '@/components/cf/CampaignPicker'
import GoalBar from '@/components/cf/GoalBar'
import OutcomeNotice from '@/components/cf/OutcomeNotice'
import BackerRow from '@/components/cf/BackerRow'
import { CampaignStatusPill, ModelPill } from '@/components/cf/StatusPill'
import ApexChart from '@/components/ui/ApexChart'
import EmptyState from '@/components/ui/EmptyState'
import IconBase from '@/components/ui/IconBase'
import StatsCard from '@/components/ui/StatsCard'

export default function DashboardPage() {
  const { t, i18n } = useTranslation()
  usePageTitle(t('dashboard.title'))
  const lang = i18n.language
  const now = useNow()

  const campaigns = useCrowdStore((s) => s.campaigns)
  const pledges = useCrowdStore((s) => s.pledges)
  const backers = useCrowdStore((s) => s.backers)

  const mine = useMemo(() => campaigns.filter((c) => c.creatorId === DEMO_CREATOR_ID), [campaigns])
  const [selectedId, setSelectedId] = useState<number | null>(null)

  const campaign = useMemo(() => {
    if (selectedId) return mine.find((c) => c.id === selectedId) ?? mine[0]
    return mine.find((c) => isLive(c, now)) ?? mine[0]
  }, [mine, selectedId, now])

  const series = useMemo(
    () => (campaign ? dailySeries(pledges, campaign.id, 30, now) : []),
    [pledges, campaign, now]
  )
  const rewards = useMemo(() => (campaign ? topRewards(campaign, pledges).slice(0, 5) : []), [campaign, pledges])
  const latest = useMemo(() => (campaign ? recentPledges(pledges, campaign.id, 6) : []), [campaign, pledges])

  if (!campaign) {
    return (
      <>
        <PageHeader title={t('dashboard.title')} subtitle={t('dashboard.subtitle')} />
        <EmptyState
          icon="target"
          title={t('dashboard.noCampaign')}
          description={t('dashboard.noCampaignDesc')}
          action={
            <Link
              to="/app/campanhas"
              className="inline-flex h-10 items-center gap-2 rounded-lg bg-brand-500 px-5 text-sm font-medium text-white transition hover:bg-brand-600"
            >
              <IconBase name="plus" size={16} />
              {t('appNav.newCampaign')}
            </Link>
          }
        />
      </>
    )
  }

  const raised = raisedOf(pledges, campaign.id)
  const all = pledgesOf(pledges, campaign.id)
  const notCounted = all.filter((p) => !isCounted(p)).length
  const live = isLive(campaign, now)
  const percent = progressOf(raised, campaign.goal)

  return (
    <>
      <PageHeader
        title={t('dashboard.title')}
        subtitle={t('dashboard.subtitle')}
        action={<CampaignPicker campaigns={mine} value={campaign.id} onChange={setSelectedId} />}
      />

      <div className="mb-6 flex flex-wrap items-center gap-2">
        <CampaignStatusPill status={effectiveStatus(campaign, now)} />
        <ModelPill model={campaign.model} withHint />
        <span className="text-sm text-muted">{campaign.title}</span>
        <Link
          to={`/app/campanhas/${campaign.id}`}
          className="ml-auto inline-flex items-center gap-1.5 text-sm font-medium text-brand-500 transition hover:text-brand-600"
        >
          <IconBase name="edit" size={15} />
          {t('dashboard.editCampaign')}
        </Link>
      </div>

      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
        <StatsCard title={t('dashboard.kpiRaised')} value={formatMoney(raised, lang)} icon="dollar" accent="brand" />
        <StatsCard
          title={t('dashboard.kpiBackers')}
          value={formatNumber(backerCountOf(pledges, campaign.id), lang)}
          icon="users"
          accent="info"
        />
        <StatsCard
          title={t('dashboard.kpiProgress')}
          value={`${Math.round(percent)}%`}
          icon="target"
          accent={percent >= 100 ? 'success' : 'warning'}
        />
        <StatsCard
          title={t('dashboard.kpiDaysLeft')}
          value={live ? formatNumber(daysLeftOf(campaign.deadlineAt, now), lang) : '—'}
          icon="clock"
          accent={live ? 'success' : 'error'}
        />
      </div>

      {notCounted > 0 && (
        <p className="mt-4 inline-flex items-center gap-2 rounded-lg border border-dashed border-themed px-4 py-2 text-xs text-muted">
          <IconBase name="info" size={14} />
          {t('dashboard.notCountedHint', { count: notCounted })}
        </p>
      )}

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <section className="surface-card min-w-0 rounded-2xl border p-5 lg:col-span-2">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div className="min-w-0">
              <h2 className="font-semibold text-heading">{t('dashboard.chartTitle')}</h2>
              <p className="mt-0.5 text-xs text-muted">{t('dashboard.chartHint')}</p>
            </div>
          </div>
          <div className="mt-4 min-w-0">
            <ApexChart
              type="area"
              height={280}
              series={[{ name: t('dashboard.chartSeries'), data: series.map((p) => p.amount) }]}
              options={{
                xaxis: {
                  categories: series.map((p) => p.date.slice(8, 10) + '/' + p.date.slice(5, 7)),
                  tickAmount: 6,
                },
                yaxis: { labels: { formatter: (v: number) => formatMoney(v, lang) } },
                fill: { type: 'gradient', gradient: { opacityFrom: 0.4, opacityTo: 0.02 } },
              }}
            />
          </div>
        </section>

        <section className="surface-card min-w-0 rounded-2xl border p-5">
          <h2 className="font-semibold text-heading">{t('dashboard.goalCard')}</h2>
          <div className="mt-4">
            <GoalBar campaign={campaign} pledges={pledges} now={now} />
          </div>
          {!live && (
            <div className="mt-4">
              <OutcomeNotice campaign={campaign} pledges={pledges} now={now} />
            </div>
          )}
        </section>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <section className="surface-card min-w-0 rounded-2xl border p-5">
          <h2 className="font-semibold text-heading">{t('dashboard.topRewards')}</h2>
          <p className="mt-0.5 text-xs text-muted">{t('dashboard.topRewardsHint')}</p>
          {rewards.length === 0 ? (
            <EmptyState icon="gift" title={t('editor.rewardsEmpty')} />
          ) : (
            <ul className="mt-4 space-y-4">
              {rewards.map(({ reward, count, amount }) => {
                const max = rewards[0].count || 1
                return (
                  <li key={reward.id} className="min-w-0">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <span className="min-w-0 truncate text-sm font-medium text-heading">{reward.title}</span>
                      <span className="text-sm font-semibold text-heading">{formatMoney(amount, lang)}</span>
                    </div>
                    <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-gray-200 dark:bg-gray-700">
                      <div
                        className="h-full rounded-full bg-brand-500"
                        style={{ width: `${(count / max) * 100}%` }}
                      />
                    </div>
                    <p className="mt-1 text-xs text-muted">{t('dashboard.pledges', { count })}</p>
                  </li>
                )
              })}
            </ul>
          )}
        </section>

        <section className="surface-card min-w-0 rounded-2xl border p-5">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="min-w-0">
              <h2 className="font-semibold text-heading">{t('dashboard.recent')}</h2>
              <p className="mt-0.5 text-xs text-muted">{t('dashboard.recentHint')}</p>
            </div>
            <Link
              to="/app/apoiadores"
              className="shrink-0 text-sm font-medium text-brand-500 transition hover:text-brand-600"
            >
              {t('dashboard.seeBackers')}
            </Link>
          </div>
          {latest.length === 0 ? (
            <EmptyState icon="users" title={t('dashboard.noPledges')} description={t('dashboard.noPledgesDesc')} />
          ) : (
            <ul className="mt-2 divide-y divide-[color:var(--tx-border)]">
              {latest.map((pledge) => (
                <BackerRow key={pledge.id} pledge={pledge} backers={backers} campaigns={campaigns} reveal />
              ))}
            </ul>
          )}
        </section>
      </div>
    </>
  )
}
