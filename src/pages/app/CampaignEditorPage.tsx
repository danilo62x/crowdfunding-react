import { useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { usePageTitle } from '@/hooks/usePageTitle'
import { useNow } from '@/hooks/useNow'
import { useCrowdStore } from '@/stores/crowd'
import { useUiStore } from '@/stores/ui'
import { CATEGORIES } from '@/data/mock'
import { claimedOf, effectiveStatus, isLive, remainingOf } from '@/data/query'
import { formatMoney, formatMonthYear, fromDateInput, toDateInput } from '@/lib/format'
import PageHeader from '@/components/app/PageHeader'
import BlockEditor, { emptyBlock } from '@/components/cf/BlockEditor'
import CampaignBody from '@/components/cf/CampaignBody'
import { CampaignStatusPill } from '@/components/cf/StatusPill'
import EmptyState from '@/components/ui/EmptyState'
import IconBase from '@/components/ui/IconBase'
import ModalBase from '@/components/ui/ModalBase'
import SwitchToggle from '@/components/ui/SwitchToggle'
import Tabs from '@/components/ui/Tabs'
import type { Block, FundingModel, Reward } from '@/data/types'

const control =
  'focus-ring w-full rounded-lg border border-themed bg-transparent px-3.5 py-2.5 text-sm text-body placeholder:text-muted disabled:opacity-60'

interface RewardForm {
  id: number | null
  title: string
  description: string
  minAmount: string
  items: string
  stock: string
  deliveryAt: string
  physical: boolean
}

const BLANK_REWARD: RewardForm = {
  id: null,
  title: '',
  description: '',
  minAmount: '50',
  items: '',
  stock: '',
  deliveryAt: toDateInput(new Date(Date.now() + 120 * 86_400_000).toISOString()),
  physical: false,
}

export default function CampaignEditorPage() {
  const { t, i18n } = useTranslation()
  const lang = i18n.language
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const now = useNow()

  const campaigns = useCrowdStore((s) => s.campaigns)
  const pledges = useCrowdStore((s) => s.pledges)
  const updateCampaign = useCrowdStore((s) => s.updateCampaign)
  const addReward = useCrowdStore((s) => s.addReward)
  const updateReward = useCrowdStore((s) => s.updateReward)
  const removeReward = useCrowdStore((s) => s.removeReward)
  const submitCampaign = useCrowdStore((s) => s.submitCampaign)
  const publishCampaign = useCrowdStore((s) => s.publishCampaign)
  const notify = useUiStore((s) => s.notify)

  const [tab, setTab] = useState(0)
  const [rewardForm, setRewardForm] = useState<RewardForm | null>(null)

  const campaign = useMemo(() => campaigns.find((c) => c.id === Number(id)), [campaigns, id])
  usePageTitle(campaign?.title ?? t('editor.title'))

  if (!campaign) {
    return (
      <>
        <PageHeader title={t('editor.title')} />
        <EmptyState
          icon="search"
          title={t('editor.notFound')}
          action={
            <Link
              to="/app/campanhas"
              className="inline-flex h-10 items-center gap-2 rounded-lg bg-brand-500 px-5 text-sm font-medium text-white transition hover:bg-brand-600"
            >
              <IconBase name="arrow-left" size={16} />
              {t('campaignsAdmin.title')}
            </Link>
          }
        />
      </>
    )
  }

  const state = effectiveStatus(campaign, now)
  const live = isLive(campaign, now)
  const closed = state === 'encerrada'
  /** Meta, modelo e prazo travam assim que a campanha entra no ar. */
  const lockedGoal = live || closed

  const setBlocks = (blocks: Block[]) => updateCampaign(campaign.id, { blocks })

  const saveReward = () => {
    if (!rewardForm) return
    if (!rewardForm.title.trim()) {
      notify(t('validation.required'), 'error')
      return
    }
    const payload = {
      title: rewardForm.title.trim(),
      description: rewardForm.description.trim(),
      minAmount: Number(rewardForm.minAmount) || 1,
      items: rewardForm.items
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean),
      stock: rewardForm.stock.trim() === '' ? null : Number(rewardForm.stock),
      deliveryAt: fromDateInput(rewardForm.deliveryAt, false),
      physical: rewardForm.physical,
    }
    if (rewardForm.id === null) addReward(campaign.id, payload)
    else updateReward(campaign.id, rewardForm.id, payload)
    setRewardForm(null)
    notify(t('toast.saved'), 'success')
  }

  const openReward = (reward?: Reward) => {
    if (!reward) {
      setRewardForm({ ...BLANK_REWARD })
      return
    }
    setRewardForm({
      id: reward.id,
      title: reward.title,
      description: reward.description,
      minAmount: String(reward.minAmount),
      items: reward.items.join('\n'),
      stock: reward.stock === null ? '' : String(reward.stock),
      deliveryAt: toDateInput(reward.deliveryAt),
      physical: reward.physical,
    })
  }

  const checklist = [
    { key: 'checkStory', ok: campaign.blocks.filter((b) => b.text || b.items?.length || b.seed).length >= 3 },
    { key: 'checkTagline', ok: campaign.tagline.trim().length > 10 },
    { key: 'checkGoal', ok: campaign.goal > 0 && new Date(campaign.deadlineAt).getTime() > now },
    { key: 'checkRewards', ok: campaign.rewards.length > 0 },
  ]
  const ready = checklist.every((item) => item.ok)

  const tabs = [
    // ---- História ----
    {
      label: t('editor.tabStory'),
      icon: 'file-text',
      content: (
        <div className="grid min-w-0 gap-6 xl:grid-cols-2">
          <div className="min-w-0">
            <p className="mb-4 text-sm text-muted">{t('editor.storyHint')}</p>
            <BlockEditor
              blocks={campaign.blocks}
              onChange={(index, block) =>
                setBlocks(campaign.blocks.map((b, i) => (i === index ? block : b)))
              }
              onAdd={(block) => setBlocks([...campaign.blocks, block])}
              onRemove={(index) => setBlocks(campaign.blocks.filter((_, i) => i !== index))}
              onMove={(index, direction) => {
                const target = index + direction
                if (target < 0 || target >= campaign.blocks.length) return
                const next = [...campaign.blocks]
                ;[next[index], next[target]] = [next[target], next[index]]
                setBlocks(next)
              }}
            />
            {campaign.blocks.length === 0 && (
              <button
                type="button"
                onClick={() => setBlocks([emptyBlock('paragraph')])}
                className="mt-4 inline-flex h-9 items-center gap-1.5 rounded-lg border border-themed px-3 text-xs font-medium text-body"
              >
                <IconBase name="plus" size={14} />
                {t('editor.addBlock')}
              </button>
            )}
          </div>
          <div className="min-w-0">
            <p className="mb-4 text-xs font-semibold tracking-wider text-muted uppercase">{t('common.preview')}</p>
            <div className="surface-card min-w-0 rounded-2xl border p-5">
              <CampaignBody blocks={campaign.blocks} compact />
            </div>
          </div>
        </div>
      ),
    },

    // ---- Meta e prazo ----
    {
      label: t('editor.tabGoal'),
      icon: 'target',
      content: (
        <div className="min-w-0 max-w-2xl space-y-4">
          <p className="text-sm text-muted">{lockedGoal ? t('editor.lockedHint') : t('editor.goalHint')}</p>

          <label className="block min-w-0 space-y-1.5">
            <span className="text-sm font-medium text-heading">{t('editor.fieldTitle')}</span>
            <input
              value={campaign.title}
              onChange={(e) => updateCampaign(campaign.id, { title: e.target.value })}
              disabled={closed}
              className={control}
            />
          </label>

          <label className="block min-w-0 space-y-1.5">
            <span className="text-sm font-medium text-heading">{t('editor.fieldTagline')}</span>
            <textarea
              rows={2}
              value={campaign.tagline}
              onChange={(e) => updateCampaign(campaign.id, { tagline: e.target.value })}
              disabled={closed}
              className={control}
            />
          </label>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="min-w-0 space-y-1.5">
              <span className="text-sm font-medium text-heading">{t('editor.fieldCategory')}</span>
              <select
                value={campaign.categoryId}
                onChange={(e) => updateCampaign(campaign.id, { categoryId: Number(e.target.value) })}
                disabled={closed}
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
              <span className="text-sm font-medium text-heading">{t('editor.fieldCover')}</span>
              <input
                value={campaign.coverSeed}
                onChange={(e) => updateCampaign(campaign.id, { coverSeed: e.target.value })}
                disabled={closed}
                className={control}
              />
            </label>

            <label className="min-w-0 space-y-1.5">
              <span className="text-sm font-medium text-heading">{t('editor.fieldGoal')}</span>
              <input
                type="number"
                min={100}
                step={500}
                value={campaign.goal}
                onChange={(e) => updateCampaign(campaign.id, { goal: Number(e.target.value) })}
                disabled={lockedGoal}
                className={control}
              />
            </label>

            <label className="min-w-0 space-y-1.5">
              <span className="text-sm font-medium text-heading">{t('editor.fieldDeadline')}</span>
              <input
                type="date"
                value={toDateInput(campaign.deadlineAt)}
                onChange={(e) => updateCampaign(campaign.id, { deadlineAt: fromDateInput(e.target.value) })}
                disabled={lockedGoal}
                className={control}
              />
            </label>
          </div>

          <fieldset className="min-w-0 space-y-2">
            <legend className="text-sm font-medium text-heading">{t('editor.fieldModel')}</legend>
            {(['tudo-ou-nada', 'flexivel'] as FundingModel[]).map((model) => (
              <label
                key={model}
                className={`flex min-w-0 cursor-pointer items-start gap-3 rounded-xl border p-4 transition ${
                  campaign.model === model ? 'border-brand-500 ring-2 ring-brand-500/20' : 'border-themed'
                } ${lockedGoal ? 'cursor-not-allowed opacity-70' : ''}`}
              >
                <input
                  type="radio"
                  name="model"
                  className="mt-1 h-4 w-4 shrink-0 accent-brand-500"
                  checked={campaign.model === model}
                  disabled={lockedGoal}
                  onChange={() => updateCampaign(campaign.id, { model })}
                />
                <span className="min-w-0">
                  <span className="block text-sm font-semibold text-heading">{t(`model.${model}`)}</span>
                  <span className="mt-1 block text-xs leading-relaxed text-muted">{t(`modelDesc.${model}`)}</span>
                </span>
              </label>
            ))}
          </fieldset>

          <button
            type="button"
            onClick={() => notify(t('toast.saved'), 'success')}
            className="inline-flex h-10 items-center gap-2 rounded-lg bg-brand-500 px-5 text-sm font-medium text-white transition hover:bg-brand-600"
          >
            <IconBase name="check" size={16} />
            {t('common.save')}
          </button>
        </div>
      ),
    },

    // ---- Recompensas ----
    {
      label: t('editor.tabRewards'),
      icon: 'gift',
      content: (
        <div className="min-w-0">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <p className="min-w-0 max-w-2xl text-sm text-muted">{t('editor.rewardsHint')}</p>
            <button
              type="button"
              onClick={() => openReward()}
              className="inline-flex h-10 shrink-0 items-center gap-2 rounded-lg bg-brand-500 px-4 text-sm font-medium text-white transition hover:bg-brand-600"
            >
              <IconBase name="plus" size={16} />
              {t('editor.newReward')}
            </button>
          </div>

          {campaign.rewards.length === 0 ? (
            <EmptyState icon="gift" title={t('editor.rewardsEmpty')} description={t('editor.rewardsEmptyDesc')} />
          ) : (
            <div className="overflow-x-auto rounded-xl border border-themed">
              <table className="w-full min-w-[720px] text-left text-sm">
                <thead>
                  <tr className="border-b border-themed">
                    <th className="px-4 py-3 font-medium text-muted">{t('editor.rewardTitle')}</th>
                    <th className="px-4 py-3 font-medium text-muted">{t('editor.rewardMin')}</th>
                    <th className="px-4 py-3 font-medium text-muted">{t('editor.rewardStock')}</th>
                    <th className="px-4 py-3 font-medium text-muted">{t('editor.rewardDelivery')}</th>
                    <th className="px-4 py-3 font-medium text-muted">{t('campaign.physical')}</th>
                    <th className="px-4 py-3 font-medium text-muted">{t('common.actions')}</th>
                  </tr>
                </thead>
                <tbody>
                  {campaign.rewards.map((reward) => {
                    const claimed = claimedOf(reward, pledges)
                    const left = remainingOf(reward, pledges)
                    return (
                      <tr key={reward.id} className="border-b border-themed last:border-0">
                        <td className="px-4 py-3">
                          <p className="font-medium text-heading">{reward.title}</p>
                          <p className="mt-0.5 max-w-xs truncate text-xs text-muted">{reward.description}</p>
                        </td>
                        <td className="px-4 py-3 text-body">{formatMoney(reward.minAmount, lang)}</td>
                        <td className="px-4 py-3 text-body">
                          {reward.stock === null ? (
                            <span className="text-xs text-muted">{t('editor.claimedUnlimited', { claimed })}</span>
                          ) : (
                            <span className={`text-xs ${left === 0 ? 'font-semibold text-error-500' : 'text-muted'}`}>
                              {t('editor.claimedLabel', { claimed, stock: reward.stock })}
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-xs text-body">{formatMonthYear(reward.deliveryAt, lang)}</td>
                        <td className="px-4 py-3">
                          <IconBase
                            name={reward.physical ? 'truck' : 'zap'}
                            size={16}
                            className={reward.physical ? 'text-blue-light-500' : 'text-muted'}
                          />
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => openReward(reward)}
                              aria-label={t('common.edit')}
                              className="flex h-8 w-8 items-center justify-center rounded-lg text-muted transition hover:text-brand-500"
                            >
                              <IconBase name="edit" size={15} />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                if (window.confirm(t('editor.removeRewardConfirm'))) {
                                  removeReward(campaign.id, reward.id)
                                  notify(t('toast.removed'), 'warning')
                                }
                              }}
                              aria-label={t('common.remove')}
                              className="flex h-8 w-8 items-center justify-center rounded-lg text-muted transition hover:text-error-500"
                            >
                              <IconBase name="trash" size={15} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ),
    },

    // ---- Publicação ----
    {
      label: t('editor.tabPublish'),
      icon: 'rocket',
      content: (
        <div className="min-w-0 max-w-2xl">
          <p className="text-sm text-muted">{t('editor.publishHint')}</p>

          <ul className="mt-5 divide-y divide-[color:var(--tx-border)] rounded-xl border border-themed">
            {checklist.map((item) => (
              <li key={item.key} className="flex min-w-0 items-center gap-3 px-4 py-3">
                <span
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${
                    item.ok
                      ? 'bg-success-50 text-success-600 dark:bg-success-500/15'
                      : 'bg-warning-50 text-warning-600 dark:bg-warning-500/15'
                  }`}
                >
                  <IconBase name={item.ok ? 'check' : 'alert-triangle'} size={14} strokeWidth={2.4} />
                </span>
                <span className="min-w-0 flex-1 text-sm text-body">{t(`editor.${item.key}`)}</span>
                <span className={`shrink-0 text-xs font-medium ${item.ok ? 'text-success-600' : 'text-warning-600'}`}>
                  {item.ok ? t('editor.checkOk') : t('editor.checkPending')}
                </span>
              </li>
            ))}
          </ul>

          {closed ? (
            <p className="mt-6 rounded-xl border border-themed bg-gray-50 px-4 py-3 text-sm text-muted dark:bg-gray-900/40">
              {t('editor.closedNotice')}
            </p>
          ) : live ? (
            <p className="mt-6 rounded-xl border border-success-200 bg-success-50 px-4 py-3 text-sm text-success-700 dark:border-success-500/30 dark:bg-success-500/10 dark:text-success-500">
              {t('editor.liveNotice')}
            </p>
          ) : (
            <div className="mt-6 flex flex-wrap gap-3">
              {state === 'rascunho' && (
                <button
                  type="button"
                  disabled={!ready}
                  onClick={() => {
                    submitCampaign(campaign.id)
                    notify(t('toast.campaignSubmitted'), 'success')
                  }}
                  className="inline-flex h-11 items-center gap-2 rounded-lg bg-warning-500 px-5 text-sm font-medium text-white transition hover:bg-warning-600 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <IconBase name="upload" size={16} />
                  {t('editor.submitCta')}
                </button>
              )}
              <button
                type="button"
                disabled={!ready}
                onClick={() => {
                  publishCampaign(campaign.id)
                  notify(t('toast.campaignPublished'), 'success')
                  navigate(`/campanha/${campaign.slug}`)
                }}
                className="inline-flex h-11 items-center gap-2 rounded-lg bg-brand-500 px-5 text-sm font-medium text-white transition hover:bg-brand-600 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <IconBase name="rocket" size={16} />
                {t('editor.publishCta')}
              </button>
            </div>
          )}
        </div>
      ),
    },
  ]

  return (
    <>
      <PageHeader
        title={campaign.title}
        subtitle={t('editor.title')}
        crumbs={[
          { label: t('appNav.campaigns'), href: '/app/campanhas' },
          { label: campaign.title },
        ]}
        action={<CampaignStatusPill status={state} />}
      />

      <div className="surface-card min-w-0 rounded-2xl border p-5">
        <Tabs tabs={tabs} value={tab} onChange={setTab} />
      </div>

      {/* Formulário de recompensa */}
      <ModalBase
        open={rewardForm !== null}
        onClose={() => setRewardForm(null)}
        title={rewardForm?.id === null ? t('editor.newReward') : t('editor.editReward')}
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
              onClick={saveReward}
              className="h-10 rounded-lg bg-brand-500 px-4 text-sm font-medium text-white transition hover:bg-brand-600"
            >
              {t('common.save')}
            </button>
          </>
        )}
      >
        {rewardForm && (
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="min-w-0 space-y-1.5 sm:col-span-2">
              <span className="text-sm font-medium text-heading">{t('editor.rewardTitle')}</span>
              <input
                value={rewardForm.title}
                onChange={(e) => setRewardForm({ ...rewardForm, title: e.target.value })}
                className={control}
              />
            </label>
            <label className="min-w-0 space-y-1.5 sm:col-span-2">
              <span className="text-sm font-medium text-heading">{t('editor.rewardDesc')}</span>
              <textarea
                rows={2}
                value={rewardForm.description}
                onChange={(e) => setRewardForm({ ...rewardForm, description: e.target.value })}
                className={control}
              />
            </label>
            <label className="min-w-0 space-y-1.5">
              <span className="text-sm font-medium text-heading">{t('editor.rewardMin')}</span>
              <input
                type="number"
                min={1}
                step={5}
                value={rewardForm.minAmount}
                onChange={(e) => setRewardForm({ ...rewardForm, minAmount: e.target.value })}
                className={control}
              />
            </label>
            <label className="min-w-0 space-y-1.5">
              <span className="text-sm font-medium text-heading">{t('editor.rewardStock')}</span>
              <input
                type="number"
                min={0}
                value={rewardForm.stock}
                onChange={(e) => setRewardForm({ ...rewardForm, stock: e.target.value })}
                className={control}
              />
              <span className="block text-xs text-muted">{t('editor.rewardStockHint')}</span>
            </label>
            <label className="min-w-0 space-y-1.5 sm:col-span-2">
              <span className="text-sm font-medium text-heading">{t('editor.rewardItems')}</span>
              <textarea
                rows={4}
                value={rewardForm.items}
                onChange={(e) => setRewardForm({ ...rewardForm, items: e.target.value })}
                className={control}
              />
              <span className="block text-xs text-muted">{t('editor.rewardItemsHint')}</span>
            </label>
            <label className="min-w-0 space-y-1.5">
              <span className="text-sm font-medium text-heading">{t('editor.rewardDelivery')}</span>
              <input
                type="date"
                value={rewardForm.deliveryAt}
                onChange={(e) => setRewardForm({ ...rewardForm, deliveryAt: e.target.value })}
                className={control}
              />
            </label>
            <div className="flex min-w-0 items-start gap-3 rounded-xl border border-themed p-4">
              <SwitchToggle
                checked={rewardForm.physical}
                onChange={(value) => setRewardForm({ ...rewardForm, physical: value })}
              />
              <div className="min-w-0">
                <p className="text-sm font-medium text-heading">{t('editor.rewardPhysical')}</p>
                <p className="mt-0.5 text-xs leading-relaxed text-muted">{t('editor.rewardPhysicalHint')}</p>
              </div>
            </div>
          </div>
        )}
      </ModalBase>
    </>
  )
}
