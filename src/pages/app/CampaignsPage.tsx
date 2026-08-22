import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { usePageTitle } from '@/hooks/usePageTitle'
import { useNow } from '@/hooks/useNow'
import { useCrowdStore } from '@/stores/crowd'
import { useUiStore } from '@/stores/ui'
import { CATEGORIES, DEMO_CREATOR_ID, cfImage } from '@/data/mock'
import { backerCountOf, effectiveStatus, isLive, outcomeOf, raisedOf } from '@/data/query'
import { fromDateInput, toDateInput } from '@/lib/format'
import PageHeader from '@/components/app/PageHeader'
import GoalBar from '@/components/cf/GoalBar'
import { CampaignStatusPill, ModelPill, OutcomePill } from '@/components/cf/StatusPill'
import EmptyState from '@/components/ui/EmptyState'
import IconBase from '@/components/ui/IconBase'
import ModalBase from '@/components/ui/ModalBase'
import FilterBar, { FilterSelect } from '@/components/ui/FilterBar'
import type { CampaignStatus, FundingModel } from '@/data/types'

const STATUSES: CampaignStatus[] = ['rascunho', 'analise', 'no-ar', 'encerrada']

export default function CampaignsPage() {
  const { t } = useTranslation()
  usePageTitle(t('campaignsAdmin.title'))
  const now = useNow()

  const campaigns = useCrowdStore((s) => s.campaigns)
  const pledges = useCrowdStore((s) => s.pledges)
  const addCampaign = useCrowdStore((s) => s.addCampaign)
  const removeCampaign = useCrowdStore((s) => s.removeCampaign)
  const submitCampaign = useCrowdStore((s) => s.submitCampaign)
  const publishCampaign = useCrowdStore((s) => s.publishCampaign)
  const closeCampaign = useCrowdStore((s) => s.closeCampaign)
  const notify = useUiStore((s) => s.notify)

  const [status, setStatus] = useState<string>('todas')
  const [search, setSearch] = useState('')
  const [creating, setCreating] = useState(false)

  const defaultDeadline = useMemo(() => toDateInput(new Date(Date.now() + 45 * 86_400_000).toISOString()), [])
  const [form, setForm] = useState({
    title: '',
    tagline: '',
    categoryId: String(CATEGORIES[0].id),
    goal: '10000',
    model: 'tudo-ou-nada' as FundingModel,
    deadline: defaultDeadline,
  })

  const mine = useMemo(() => campaigns.filter((c) => c.creatorId === DEMO_CREATOR_ID), [campaigns])

  const rows = useMemo(() => {
    const term = search.trim().toLowerCase()
    return mine
      .filter((c) => (status === 'todas' ? true : effectiveStatus(c, now) === status))
      .filter((c) => (term ? c.title.toLowerCase().includes(term) : true))
      .sort((a, b) => (a.launchedAt < b.launchedAt ? 1 : -1))
  }, [mine, status, search, now])

  const counts = useMemo(() => {
    const map: Record<string, number> = {}
    for (const c of mine) {
      const s = effectiveStatus(c, now)
      map[s] = (map[s] ?? 0) + 1
    }
    return map
  }, [mine, now])

  const handleCreate = () => {
    if (!form.title.trim()) {
      notify(t('validation.required'), 'error')
      return
    }
    addCampaign({
      title: form.title.trim(),
      tagline: form.tagline.trim(),
      categoryId: Number(form.categoryId),
      goal: Number(form.goal) || 1000,
      model: form.model,
      deadlineAt: fromDateInput(form.deadline),
    })
    setCreating(false)
    setForm({ ...form, title: '', tagline: '' })
    notify(t('toast.campaignCreated'), 'success')
  }

  const control =
    'focus-ring w-full rounded-lg border border-themed bg-transparent px-3.5 py-2.5 text-sm text-body placeholder:text-muted'

  return (
    <>
      <PageHeader
        title={t('campaignsAdmin.title')}
        subtitle={t('campaignsAdmin.subtitle')}
        action={
          <button
            type="button"
            onClick={() => setCreating(true)}
            className="inline-flex h-10 items-center gap-2 rounded-lg bg-brand-500 px-4 text-sm font-medium text-white transition hover:bg-brand-600"
          >
            <IconBase name="plus" size={16} />
            {t('campaignsAdmin.new')}
          </button>
        }
      />

      <FilterBar search={search} onSearch={setSearch} searchPlaceholder={t('common.search')}>
        <FilterSelect label={t('common.status')} value={status} onChange={setStatus}>
          <option value="todas">{t('common.all')}</option>
          {STATUSES.map((s) => (
            <option key={s} value={s}>
              {t(`status.${s}`)} ({counts[s] ?? 0})
            </option>
          ))}
        </FilterSelect>
      </FilterBar>

      {rows.length === 0 ? (
        <EmptyState icon="target" title={t('campaignsAdmin.empty')} description={t('campaignsAdmin.emptyDesc')} />
      ) : (
        <div className="space-y-4">
          {rows.map((campaign) => {
            const state = effectiveStatus(campaign, now)
            const raised = raisedOf(pledges, campaign.id)
            const outcome = outcomeOf(campaign, raised, now)
            return (
              <article
                key={campaign.id}
                className="surface-card flex min-w-0 flex-col gap-5 rounded-2xl border p-5 lg:flex-row"
              >
                <img
                  src={cfImage(campaign.coverSeed, 320, 220)}
                  alt=""
                  className="h-32 w-full shrink-0 rounded-xl object-cover lg:w-48"
                />

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <CampaignStatusPill status={state} />
                    <ModelPill model={campaign.model} />
                    {outcome && <OutcomePill outcome={outcome} />}
                  </div>
                  <h3 className="mt-2 min-w-0 text-lg font-semibold text-heading">{campaign.title}</h3>
                  <p className="mt-1 line-clamp-2 min-w-0 text-sm text-muted">{campaign.tagline}</p>
                  <p className="mt-2 text-xs text-muted">{t(`statusHint.${state}`)}</p>
                  <p className="mt-2 text-xs text-muted">
                    {t('campaign.backers', { count: backerCountOf(pledges, campaign.id) })}
                  </p>
                </div>

                <div className="min-w-0 shrink-0 lg:w-72">
                  <GoalBar campaign={campaign} pledges={pledges} now={now} compact />
                  <div className="mt-4 flex flex-wrap gap-2">
                    <Link
                      to={`/app/campanhas/${campaign.id}`}
                      className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-themed px-3 text-xs font-medium text-body transition hover:bg-gray-50 dark:hover:bg-gray-800"
                    >
                      <IconBase name="edit" size={14} />
                      {t('campaignsAdmin.edit')}
                    </Link>
                    {state !== 'rascunho' && state !== 'analise' && (
                      <Link
                        to={`/campanha/${campaign.slug}`}
                        className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-themed px-3 text-xs font-medium text-body transition hover:bg-gray-50 dark:hover:bg-gray-800"
                      >
                        <IconBase name="external-link" size={14} />
                        {t('campaignsAdmin.view')}
                      </Link>
                    )}
                    {state === 'rascunho' && (
                      <button
                        type="button"
                        onClick={() => {
                          submitCampaign(campaign.id)
                          notify(t('toast.campaignSubmitted'), 'success')
                        }}
                        className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-warning-500 px-3 text-xs font-medium text-white transition hover:bg-warning-600"
                      >
                        <IconBase name="upload" size={14} />
                        {t('campaignsAdmin.submit')}
                      </button>
                    )}
                    {state === 'analise' && (
                      <button
                        type="button"
                        onClick={() => {
                          publishCampaign(campaign.id)
                          notify(t('toast.campaignPublished'), 'success')
                        }}
                        className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-success-500 px-3 text-xs font-medium text-white transition hover:bg-success-600"
                      >
                        <IconBase name="rocket" size={14} />
                        {t('campaignsAdmin.publish')}
                      </button>
                    )}
                    {isLive(campaign, now) && (
                      <button
                        type="button"
                        onClick={() => {
                          closeCampaign(campaign.id)
                          notify(t('toast.campaignClosed'), 'warning')
                        }}
                        className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-themed px-3 text-xs font-medium text-body transition hover:text-error-500"
                      >
                        <IconBase name="clock" size={14} />
                        {t('campaignsAdmin.close')}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        if (window.confirm(t('campaignsAdmin.removeConfirm'))) {
                          removeCampaign(campaign.id)
                          notify(t('toast.campaignRemoved'), 'warning')
                        }
                      }}
                      aria-label={t('common.remove')}
                      className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-themed text-muted transition hover:text-error-500"
                    >
                      <IconBase name="trash" size={14} />
                    </button>
                  </div>
                </div>
              </article>
            )
          })}
        </div>
      )}

      <ModalBase
        open={creating}
        onClose={() => setCreating(false)}
        title={t('campaignsAdmin.new')}
        size="lg"
        footer={(close) => (
          <>
            <button
              type="button"
              onClick={close}
              className="h-10 rounded-lg border border-themed px-4 text-sm font-medium text-body"
            >
              {t('common.cancel')}
            </button>
            <button
              type="button"
              onClick={handleCreate}
              className="h-10 rounded-lg bg-brand-500 px-4 text-sm font-medium text-white transition hover:bg-brand-600"
            >
              {t('campaignsAdmin.create')}
            </button>
          </>
        )}
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="min-w-0 space-y-1.5 sm:col-span-2">
            <span className="text-sm font-medium text-heading">{t('campaignsAdmin.newTitle')}</span>
            <input
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className={control}
            />
          </label>
          <label className="min-w-0 space-y-1.5 sm:col-span-2">
            <span className="text-sm font-medium text-heading">{t('campaignsAdmin.newTagline')}</span>
            <input
              value={form.tagline}
              onChange={(e) => setForm({ ...form, tagline: e.target.value })}
              className={control}
            />
          </label>
          <label className="min-w-0 space-y-1.5">
            <span className="text-sm font-medium text-heading">{t('campaignsAdmin.newCategory')}</span>
            <select
              value={form.categoryId}
              onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
              className={control}
            >
              {CATEGORIES.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
          </label>
          <label className="min-w-0 space-y-1.5">
            <span className="text-sm font-medium text-heading">{t('campaignsAdmin.newModel')}</span>
            <select
              value={form.model}
              onChange={(e) => setForm({ ...form, model: e.target.value as FundingModel })}
              className={control}
            >
              <option value="tudo-ou-nada">{t('model.tudo-ou-nada')}</option>
              <option value="flexivel">{t('model.flexivel')}</option>
            </select>
          </label>
          <label className="min-w-0 space-y-1.5">
            <span className="text-sm font-medium text-heading">{t('campaignsAdmin.newGoal')}</span>
            <input
              type="number"
              min={100}
              step={500}
              value={form.goal}
              onChange={(e) => setForm({ ...form, goal: e.target.value })}
              className={control}
            />
          </label>
          <label className="min-w-0 space-y-1.5">
            <span className="text-sm font-medium text-heading">{t('campaignsAdmin.newDeadline')}</span>
            <input
              type="date"
              value={form.deadline}
              onChange={(e) => setForm({ ...form, deadline: e.target.value })}
              className={control}
            />
          </label>
        </div>
      </ModalBase>
    </>
  )
}
