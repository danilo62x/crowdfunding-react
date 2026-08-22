import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { usePageTitle } from '@/hooks/usePageTitle'
import { useCrowdStore } from '@/stores/crowd'
import { useUiStore } from '@/stores/ui'
import { DEMO_CREATOR_ID } from '@/data/mock'
import { formatDate, fromDateInput, toDateInput } from '@/lib/format'
import PageHeader from '@/components/app/PageHeader'
import TimeAgo from '@/components/cf/TimeAgo'
import EmptyState from '@/components/ui/EmptyState'
import FilterBar, { FilterSelect } from '@/components/ui/FilterBar'
import IconBase from '@/components/ui/IconBase'
import ModalBase from '@/components/ui/ModalBase'
import SwitchToggle from '@/components/ui/SwitchToggle'

const control =
  'focus-ring w-full rounded-lg border border-themed bg-transparent px-3.5 py-2.5 text-sm text-body placeholder:text-muted'

interface UpdateForm {
  id: number | null
  campaignId: string
  title: string
  body: string
  publicPost: boolean
  scheduled: boolean
  scheduledAt: string
}

export default function UpdatesPage() {
  const { t, i18n } = useTranslation()
  usePageTitle(t('updatesAdmin.title'))
  const lang = i18n.language

  const campaigns = useCrowdStore((s) => s.campaigns)
  const updates = useCrowdStore((s) => s.updates)
  const addUpdate = useCrowdStore((s) => s.addUpdate)
  const editUpdate = useCrowdStore((s) => s.editUpdate)
  const removeUpdate = useCrowdStore((s) => s.removeUpdate)
  const publishUpdate = useCrowdStore((s) => s.publishUpdate)
  const notify = useUiStore((s) => s.notify)

  const mine = useMemo(() => campaigns.filter((c) => c.creatorId === DEMO_CREATOR_ID), [campaigns])
  const mineIds = useMemo(() => new Set(mine.map((c) => c.id)), [mine])

  const [campaignId, setCampaignId] = useState('0')
  const [form, setForm] = useState<UpdateForm | null>(null)

  const rows = useMemo(
    () =>
      updates
        .filter((u) => mineIds.has(u.campaignId))
        .filter((u) => (campaignId === '0' ? true : u.campaignId === Number(campaignId)))
        .sort((a, b) => (a.at < b.at ? 1 : -1)),
    [updates, mineIds, campaignId]
  )

  const openForm = (id?: number) => {
    if (!id) {
      setForm({
        id: null,
        campaignId: String(mine[0]?.id ?? ''),
        title: '',
        body: '',
        publicPost: true,
        scheduled: false,
        scheduledAt: toDateInput(new Date().toISOString()),
      })
      return
    }
    const update = updates.find((u) => u.id === id)
    if (!update) return
    setForm({
      id: update.id,
      campaignId: String(update.campaignId),
      title: update.title,
      body: update.body,
      publicPost: update.publicPost,
      scheduled: update.scheduledAt !== null,
      scheduledAt: toDateInput(update.scheduledAt ?? update.at),
    })
  }

  const save = () => {
    if (!form) return
    if (!form.title.trim() || !form.campaignId) {
      notify(t('validation.required'), 'error')
      return
    }
    const scheduledAt = form.scheduled ? fromDateInput(form.scheduledAt, false) : null
    if (form.id === null) {
      addUpdate({
        campaignId: Number(form.campaignId),
        title: form.title.trim(),
        body: form.body.trim(),
        publicPost: form.publicPost,
        scheduledAt,
      })
    } else {
      editUpdate(form.id, {
        campaignId: Number(form.campaignId),
        title: form.title.trim(),
        body: form.body.trim(),
        publicPost: form.publicPost,
        scheduledAt,
        at: scheduledAt ?? new Date().toISOString(),
      })
    }
    setForm(null)
    notify(t('toast.saved'), 'success')
  }

  return (
    <>
      <PageHeader
        title={t('updatesAdmin.title')}
        subtitle={t('updatesAdmin.subtitle')}
        action={
          <button
            type="button"
            onClick={() => openForm()}
            className="inline-flex h-10 items-center gap-2 rounded-lg bg-brand-500 px-4 text-sm font-medium text-white transition hover:bg-brand-600"
          >
            <IconBase name="plus" size={16} />
            {t('updatesAdmin.new')}
          </button>
        }
      />

      <FilterBar action={<span className="text-sm text-muted">{t('updatesAdmin.count', { count: rows.length })}</span>}>
        <FilterSelect label={t('updatesAdmin.fieldCampaign')} value={campaignId} onChange={setCampaignId}>
          <option value="0">{t('backersAdmin.allCampaigns')}</option>
          {mine.map((campaign) => (
            <option key={campaign.id} value={campaign.id}>
              {campaign.title}
            </option>
          ))}
        </FilterSelect>
      </FilterBar>

      {rows.length === 0 ? (
        <EmptyState icon="megaphone" title={t('updatesAdmin.empty')} description={t('updatesAdmin.emptyDesc')} />
      ) : (
        <div className="space-y-4">
          {rows.map((update) => {
            const campaign = campaigns.find((c) => c.id === update.campaignId)
            const scheduled = update.scheduledAt !== null && new Date(update.scheduledAt).getTime() > Date.now()
            return (
              <article key={update.id} className="surface-card min-w-0 rounded-2xl border p-5">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-medium ${
                      update.publicPost
                        ? 'bg-success-50 text-success-700 dark:bg-success-500/15 dark:text-success-500'
                        : 'bg-warning-50 text-warning-700 dark:bg-warning-500/15 dark:text-warning-500'
                    }`}
                  >
                    <IconBase name={update.publicPost ? 'globe' : 'lock'} size={11} />
                    {update.publicPost ? t('updatesAdmin.audiencePublic') : t('updatesAdmin.audienceBackers')}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-medium ${
                      scheduled
                        ? 'bg-brand-50 text-brand-600 dark:bg-brand-500/15 dark:text-brand-400'
                        : 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300'
                    }`}
                  >
                    <IconBase name={scheduled ? 'clock' : 'check'} size={11} />
                    {scheduled ? t('updatesAdmin.statusScheduled') : t('updatesAdmin.statusPublished')}
                  </span>
                  <span className="truncate text-muted">{campaign?.title}</span>
                  <span className="ml-auto text-muted">
                    {scheduled ? formatDate(update.at, lang) : <TimeAgo iso={update.at} />}
                  </span>
                </div>

                <h3 className="mt-3 min-w-0 text-base font-semibold text-heading">{update.title}</h3>
                <p className="mt-2 min-w-0 text-sm leading-relaxed text-muted">{update.body}</p>

                <div className="mt-4 flex flex-wrap gap-2">
                  {scheduled && (
                    <button
                      type="button"
                      onClick={() => {
                        publishUpdate(update.id)
                        notify(t('toast.updatePublished'), 'success')
                      }}
                      className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-brand-500 px-3 text-xs font-medium text-white transition hover:bg-brand-600"
                    >
                      <IconBase name="megaphone" size={14} />
                      {t('updatesAdmin.publishNow')}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => openForm(update.id)}
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-themed px-3 text-xs font-medium text-body transition hover:bg-gray-50 dark:hover:bg-gray-800"
                  >
                    <IconBase name="edit" size={14} />
                    {t('common.edit')}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (window.confirm(t('updatesAdmin.removeConfirm'))) {
                        removeUpdate(update.id)
                        notify(t('toast.removed'), 'warning')
                      }
                    }}
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-themed px-3 text-xs font-medium text-body transition hover:text-error-500"
                  >
                    <IconBase name="trash" size={14} />
                    {t('common.remove')}
                  </button>
                </div>
              </article>
            )
          })}
        </div>
      )}

      <ModalBase
        open={form !== null}
        onClose={() => setForm(null)}
        title={form?.id === null ? t('updatesAdmin.new') : t('updatesAdmin.edit')}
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
              onClick={save}
              className="h-10 rounded-lg bg-brand-500 px-4 text-sm font-medium text-white transition hover:bg-brand-600"
            >
              {t('common.save')}
            </button>
          </>
        )}
      >
        {form && (
          <div className="space-y-4">
            <label className="block min-w-0 space-y-1.5">
              <span className="text-sm font-medium text-heading">{t('updatesAdmin.fieldCampaign')}</span>
              <select
                value={form.campaignId}
                onChange={(e) => setForm({ ...form, campaignId: e.target.value })}
                className={control}
              >
                {mine.map((campaign) => (
                  <option key={campaign.id} value={campaign.id}>
                    {campaign.title}
                  </option>
                ))}
              </select>
            </label>
            <label className="block min-w-0 space-y-1.5">
              <span className="text-sm font-medium text-heading">{t('updatesAdmin.fieldTitle')}</span>
              <input
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                className={control}
              />
            </label>
            <label className="block min-w-0 space-y-1.5">
              <span className="text-sm font-medium text-heading">{t('updatesAdmin.fieldBody')}</span>
              <textarea
                rows={5}
                value={form.body}
                onChange={(e) => setForm({ ...form, body: e.target.value })}
                className={control}
              />
            </label>

            <div className="flex min-w-0 items-start gap-3 rounded-xl border border-themed p-4">
              <SwitchToggle checked={form.publicPost} onChange={(value) => setForm({ ...form, publicPost: value })} />
              <div className="min-w-0">
                <p className="text-sm font-medium text-heading">{t('updatesAdmin.audience')}</p>
                <p className="mt-0.5 text-xs text-muted">
                  {form.publicPost ? t('updatesAdmin.audiencePublic') : t('updatesAdmin.audienceBackers')}
                </p>
              </div>
            </div>

            <div className="flex min-w-0 flex-col gap-3 rounded-xl border border-themed p-4 sm:flex-row sm:items-center">
              <div className="flex min-w-0 flex-1 items-start gap-3">
                <SwitchToggle checked={form.scheduled} onChange={(value) => setForm({ ...form, scheduled: value })} />
                <div className="min-w-0">
                  <p className="text-sm font-medium text-heading">{t('updatesAdmin.schedule')}</p>
                  <p className="mt-0.5 text-xs text-muted">
                    {form.scheduled ? t('updatesAdmin.scheduleLater') : t('updatesAdmin.scheduleNow')}
                  </p>
                </div>
              </div>
              {form.scheduled && (
                <input
                  type="date"
                  value={form.scheduledAt}
                  onChange={(e) => setForm({ ...form, scheduledAt: e.target.value })}
                  className={`${control} sm:w-48`}
                />
              )}
            </div>
          </div>
        )}
      </ModalBase>
    </>
  )
}
