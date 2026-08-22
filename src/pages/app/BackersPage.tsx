import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { usePageTitle } from '@/hooks/usePageTitle'
import { useCrowdStore } from '@/stores/crowd'
import { useUiStore } from '@/stores/ui'
import { DEMO_CREATOR_ID } from '@/data/mock'
import { backerLabel, isCounted, rewardById } from '@/data/query'
import { formatDate, formatMoney } from '@/lib/format'
import PageHeader from '@/components/app/PageHeader'
import { PledgeStatusPill } from '@/components/cf/StatusPill'
import Avatar from '@/components/ui/Avatar'
import EmptyState from '@/components/ui/EmptyState'
import FilterBar, { FilterSelect } from '@/components/ui/FilterBar'
import IconBase from '@/components/ui/IconBase'
import Pagination from '@/components/ui/Pagination'
import type { PledgeStatus } from '@/data/types'

const STATUSES: PledgeStatus[] = ['confirmado', 'pendente', 'recusado', 'estornado']
const PAGE_SIZE = 12

export default function BackersPage() {
  const { t, i18n } = useTranslation()
  usePageTitle(t('backersAdmin.title'))
  const lang = i18n.language

  const campaigns = useCrowdStore((s) => s.campaigns)
  const pledges = useCrowdStore((s) => s.pledges)
  const backers = useCrowdStore((s) => s.backers)
  const cancelPledge = useCrowdStore((s) => s.cancelPledge)
  const setPledgeStatus = useCrowdStore((s) => s.setPledgeStatus)
  const notify = useUiStore((s) => s.notify)

  const [campaignId, setCampaignId] = useState('0')
  const [status, setStatus] = useState('todas')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)

  const mine = useMemo(() => campaigns.filter((c) => c.creatorId === DEMO_CREATOR_ID), [campaigns])
  const mineIds = useMemo(() => new Set(mine.map((c) => c.id)), [mine])
  const anonLabel = t('campaign.anonymous')

  const rows = useMemo(() => {
    const term = search.trim().toLowerCase()
    return pledges
      .filter((p) => mineIds.has(p.campaignId))
      .filter((p) => (campaignId === '0' ? true : p.campaignId === Number(campaignId)))
      .filter((p) => (status === 'todas' ? true : p.status === status))
      .filter((p) => {
        if (!term) return true
        // O criador busca pelo nome real, mesmo em apoio anônimo.
        const name = backerLabel(p, backers, true, anonLabel).toLowerCase()
        return name.includes(term)
      })
      .sort((a, b) => (a.at < b.at ? 1 : -1))
  }, [pledges, mineIds, campaignId, status, search, backers, anonLabel])

  const totals = useMemo(() => {
    const confirmed = rows.filter(isCounted)
    return {
      confirmed: confirmed.reduce((sum, p) => sum + p.amount, 0),
      out: rows.length - confirmed.length,
      shipping: rows.filter((p) => p.address).length,
    }
  }, [rows])

  const totalPages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE))
  const current = Math.min(page, totalPages)
  const pageRows = rows.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE)

  const exportCsv = () => {
    const header = [
      t('backersAdmin.colBacker'),
      t('backersAdmin.colCampaign'),
      t('backersAdmin.colReward'),
      t('backersAdmin.colAmount'),
      t('backersAdmin.colStatus'),
      t('backersAdmin.colDate'),
      t('backersAdmin.colAddress'),
    ]
    const lines = rows.map((p) => {
      const campaign = campaigns.find((c) => c.id === p.campaignId)
      const reward = rewardById(campaigns, p.rewardId)
      return [
        backerLabel(p, backers, true, anonLabel),
        campaign?.title ?? '',
        reward?.title ?? t('backersAdmin.noReward'),
        String(p.amount),
        t(`pledgeStatus.${p.status}`),
        formatDate(p.at, lang),
        p.address ?? '',
      ]
    })
    const csv = [header, ...lines]
      .map((line) => line.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(';'))
      .join('\n')
    const blob = new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'apoiadores.csv'
    link.click()
    URL.revokeObjectURL(url)
    notify(t('backersAdmin.exported'), 'success')
  }

  return (
    <>
      <PageHeader
        title={t('backersAdmin.title')}
        subtitle={t('backersAdmin.subtitle')}
        action={
          <button
            type="button"
            onClick={exportCsv}
            className="inline-flex h-10 items-center gap-2 rounded-lg bg-brand-500 px-4 text-sm font-medium text-white transition hover:bg-brand-600"
          >
            <IconBase name="download" size={16} />
            {t('common.exportCsv')}
          </button>
        }
      />

      <div className="mb-5 grid gap-4 sm:grid-cols-3">
        <div className="surface-card min-w-0 rounded-2xl border p-4">
          <p className="text-xs text-muted">{t('backersAdmin.totalConfirmed')}</p>
          <p className="mt-1 truncate text-lg font-bold text-heading">{formatMoney(totals.confirmed, lang)}</p>
        </div>
        <div className="surface-card min-w-0 rounded-2xl border p-4">
          <p className="text-xs text-muted">{t('backersAdmin.totalPending')}</p>
          <p className="mt-1 truncate text-lg font-bold text-heading">{totals.out}</p>
        </div>
        <div className="surface-card min-w-0 rounded-2xl border p-4">
          <p className="text-xs text-muted">{t('backersAdmin.colAddress')}</p>
          <p className="mt-1 truncate text-lg font-bold text-heading">
            {t('backersAdmin.shipping', { count: totals.shipping })}
          </p>
        </div>
      </div>

      <FilterBar
        search={search}
        onSearch={(value) => {
          setSearch(value)
          setPage(1)
        }}
        searchPlaceholder={t('common.search')}
        action={<span className="text-sm text-muted">{t('common.result', { count: rows.length })}</span>}
      >
        <FilterSelect
          label={t('backersAdmin.filterCampaign')}
          value={campaignId}
          onChange={(value) => {
            setCampaignId(value)
            setPage(1)
          }}
        >
          <option value="0">{t('backersAdmin.allCampaigns')}</option>
          {mine.map((campaign) => (
            <option key={campaign.id} value={campaign.id}>
              {campaign.title}
            </option>
          ))}
        </FilterSelect>
        <FilterSelect
          label={t('backersAdmin.filterStatus')}
          value={status}
          onChange={(value) => {
            setStatus(value)
            setPage(1)
          }}
        >
          <option value="todas">{t('backersAdmin.allStatuses')}</option>
          {STATUSES.map((s) => (
            <option key={s} value={s}>
              {t(`pledgeStatus.${s}`)}
            </option>
          ))}
        </FilterSelect>
      </FilterBar>

      {rows.length === 0 ? (
        <EmptyState icon="users" title={t('backersAdmin.empty')} description={t('backersAdmin.emptyDesc')} />
      ) : (
        <>
          <div className="surface-card overflow-hidden rounded-xl border">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[900px] text-left text-sm">
                <thead>
                  <tr className="border-b border-themed">
                    <th className="px-5 py-3 font-medium text-muted">{t('backersAdmin.colBacker')}</th>
                    <th className="px-5 py-3 font-medium text-muted">{t('backersAdmin.colCampaign')}</th>
                    <th className="px-5 py-3 font-medium text-muted">{t('backersAdmin.colReward')}</th>
                    <th className="px-5 py-3 font-medium text-muted">{t('backersAdmin.colAmount')}</th>
                    <th className="px-5 py-3 font-medium text-muted">{t('backersAdmin.colStatus')}</th>
                    <th className="px-5 py-3 font-medium text-muted">{t('backersAdmin.colAddress')}</th>
                    <th className="px-5 py-3 font-medium text-muted">{t('common.actions')}</th>
                  </tr>
                </thead>
                <tbody>
                  {pageRows.map((pledge) => {
                    const backer = backers.find((b) => b.id === pledge.backerId)
                    const reward = rewardById(campaigns, pledge.rewardId)
                    const campaign = campaigns.find((c) => c.id === pledge.campaignId)
                    return (
                      <tr key={pledge.id} className="border-b border-themed last:border-0">
                        <td className="px-5 py-3">
                          <div className="flex min-w-0 items-center gap-3">
                            <Avatar src={backer?.avatar} name={backer?.name} size="sm" />
                            <div className="min-w-0">
                              <p className="flex flex-wrap items-center gap-1.5 text-sm font-medium text-heading">
                                <span className="truncate">{backer?.name ?? anonLabel}</span>
                                {pledge.anonymous && (
                                  <span
                                    title={t('backersAdmin.anonymousHint')}
                                    className="rounded-full bg-gray-100 px-1.5 py-0.5 text-[10px] font-medium text-gray-600 dark:bg-gray-800 dark:text-gray-300"
                                  >
                                    {t('backersAdmin.anonymousTag')}
                                  </span>
                                )}
                              </p>
                              <p className="truncate text-xs text-muted">{formatDate(pledge.at, lang)}</p>
                            </div>
                          </div>
                        </td>
                        <td className="max-w-[180px] px-5 py-3">
                          <p className="truncate text-body">{campaign?.title}</p>
                        </td>
                        <td className="max-w-[180px] px-5 py-3">
                          <p className="truncate text-body">{reward?.title ?? t('backersAdmin.noReward')}</p>
                        </td>
                        <td className="px-5 py-3 font-medium text-heading">{formatMoney(pledge.amount, lang)}</td>
                        <td className="px-5 py-3">
                          <PledgeStatusPill status={pledge.status} />
                        </td>
                        <td className="max-w-[240px] px-5 py-3">
                          {pledge.address ? (
                            <p className="truncate text-xs text-body" title={pledge.address}>
                              {pledge.address}
                            </p>
                          ) : (
                            <span className="text-xs text-muted">{t('backersAdmin.noAddress')}</span>
                          )}
                        </td>
                        <td className="px-5 py-3">
                          <div className="flex items-center gap-1">
                            {pledge.status === 'pendente' && (
                              <button
                                type="button"
                                onClick={() => {
                                  setPledgeStatus(pledge.id, 'confirmado')
                                  notify(t('toast.pledgeConfirmed'), 'success')
                                }}
                                title={t('backersAdmin.confirmPledge')}
                                aria-label={t('backersAdmin.confirmPledge')}
                                className="flex h-8 w-8 items-center justify-center rounded-lg text-muted transition hover:text-success-600"
                              >
                                <IconBase name="check-circle" size={16} />
                              </button>
                            )}
                            {pledge.status === 'confirmado' && (
                              <button
                                type="button"
                                onClick={() => {
                                  if (window.confirm(t('backersAdmin.refundConfirm'))) {
                                    cancelPledge(pledge.id)
                                    notify(t('toast.pledgeRefunded'), 'warning')
                                  }
                                }}
                                title={t('backersAdmin.refund')}
                                aria-label={t('backersAdmin.refund')}
                                className="flex h-8 w-8 items-center justify-center rounded-lg text-muted transition hover:text-error-500"
                              >
                                <IconBase name="refresh-cw" size={16} />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>

          <div className="mt-5">
            <Pagination page={current} totalPages={totalPages} onChange={setPage} />
          </div>
        </>
      )}
    </>
  )
}
