import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { usePageTitle } from '@/hooks/usePageTitle'
import { useNow } from '@/hooks/useNow'
import { useCrowdStore } from '@/stores/crowd'
import { CATEGORIES } from '@/data/mock'
import { filterCampaigns, sortCampaigns, trendingCampaigns, type CampaignSort } from '@/data/query'
import type { CampaignStatus } from '@/data/types'
import CampaignCard from '@/components/cf/CampaignCard'
import FilterBar, { FilterSelect } from '@/components/ui/FilterBar'
import EmptyState from '@/components/ui/EmptyState'
import IconBase from '@/components/ui/IconBase'

const SORTS: CampaignSort[] = ['em-alta', 'quase-la', 'recentes', 'encerrando']
const SORT_LABEL: Record<CampaignSort, string> = {
  'em-alta': 'discover.sortTrending',
  'quase-la': 'discover.sortAlmost',
  recentes: 'discover.sortRecent',
  encerrando: 'discover.sortEnding',
}

const STATUSES: CampaignStatus[] = ['no-ar', 'encerrada']

export default function DiscoverPage() {
  const { t } = useTranslation()
  usePageTitle(t('discover.title'))
  const now = useNow()
  const campaigns = useCrowdStore((s) => s.campaigns)
  const pledges = useCrowdStore((s) => s.pledges)

  const [params, setParams] = useSearchParams()
  const [search, setSearch] = useState(params.get('q') ?? '')
  const [categoryId, setCategoryId] = useState(params.get('categoria') ?? '')
  const [status, setStatus] = useState<string>(params.get('situacao') ?? 'todas')
  const [within, setWithin] = useState(params.get('prazo') ?? '')
  const [sort, setSort] = useState<CampaignSort>('em-alta')

  const published = useMemo(
    () => campaigns.filter((c) => c.status !== 'rascunho' && c.status !== 'analise'),
    [campaigns]
  )

  const hot = useMemo(
    () => new Set(trendingCampaigns(published, pledges, 3, now).map((c) => c.id)),
    [published, pledges, now]
  )

  const results = useMemo(() => {
    const filtered = filterCampaigns(
      published,
      {
        search,
        categoryId: categoryId ? Number(categoryId) : null,
        status: status as CampaignStatus | 'todas',
        withinDays: within ? Number(within) : null,
      },
      pledges,
      now
    )
    return sortCampaigns(filtered, sort, pledges, now)
  }, [published, pledges, search, categoryId, status, within, sort, now])

  const dirty = Boolean(search || categoryId || within || status !== 'todas')

  const clearAll = () => {
    setSearch('')
    setCategoryId('')
    setStatus('todas')
    setWithin('')
    setParams({}, { replace: true })
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <header className="mb-8">
        <h1 className="text-title-sm font-bold text-heading">{t('discover.title')}</h1>
        <p className="mt-2 max-w-3xl text-sm text-muted">{t('discover.subtitle')}</p>
      </header>

      <FilterBar
        search={search}
        onSearch={setSearch}
        searchPlaceholder={t('discover.searchPlaceholder')}
        action={
          <span className="text-sm text-muted">{t('discover.found', { count: results.length })}</span>
        }
      >
        <FilterSelect label={t('discover.category')} value={categoryId} onChange={setCategoryId}>
          <option value="">{t('common.all')}</option>
          {CATEGORIES.map((category) => (
            <option key={category.id} value={category.id}>
              {category.name}
            </option>
          ))}
        </FilterSelect>
        <FilterSelect label={t('discover.status')} value={status} onChange={setStatus}>
          <option value="todas">{t('common.all')}</option>
          {STATUSES.map((s) => (
            <option key={s} value={s}>
              {t(`status.${s}`)}
            </option>
          ))}
        </FilterSelect>
        <FilterSelect label={t('discover.deadline')} value={within} onChange={setWithin}>
          <option value="">{t('discover.anyDeadline')}</option>
          <option value="7">{t('discover.within7')}</option>
          <option value="15">{t('discover.within15')}</option>
          <option value="30">{t('discover.within30')}</option>
        </FilterSelect>
        <FilterSelect label={t('discover.sort')} value={sort} onChange={(v) => setSort(v as CampaignSort)}>
          {SORTS.map((s) => (
            <option key={s} value={s}>
              {t(SORT_LABEL[s])}
            </option>
          ))}
        </FilterSelect>
      </FilterBar>

      {results.length === 0 ? (
        <EmptyState
          icon="search"
          title={t('discover.empty')}
          description={t('discover.emptyDesc')}
          action={
            <button
              type="button"
              onClick={clearAll}
              className="inline-flex h-10 items-center gap-2 rounded-lg bg-brand-500 px-5 text-sm font-medium text-white transition hover:bg-brand-600"
            >
              <IconBase name="refresh-cw" size={16} />
              {t('discover.clearFilters')}
            </button>
          }
        />
      ) : (
        <>
          {dirty && (
            <button
              type="button"
              onClick={clearAll}
              className="mb-5 inline-flex items-center gap-1.5 text-sm font-medium text-brand-500 transition hover:text-brand-600"
            >
              <IconBase name="x" size={15} />
              {t('discover.clearFilters')}
            </button>
          )}
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {results.map((campaign) => (
              <CampaignCard
                key={campaign.id}
                campaign={campaign}
                pledges={pledges}
                now={now}
                trending={hot.has(campaign.id)}
              />
            ))}
          </div>
        </>
      )}
    </div>
  )
}
