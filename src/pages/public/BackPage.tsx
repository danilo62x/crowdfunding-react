import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { usePageTitle } from '@/hooks/usePageTitle'
import { useNow } from '@/hooks/useNow'
import { useCrowdStore } from '@/stores/crowd'
import { usePledgeStore } from '@/stores/pledge'
import { useUiStore } from '@/stores/ui'
import { cfImage } from '@/data/mock'
import {
  MIN_FREE_AMOUNT,
  campaignBySlug,
  hasErrors,
  isLive,
  isSoldOut,
  validatePledge,
} from '@/data/query'
import { formatMoney, formatMonthYear } from '@/lib/format'
import GoalBar from '@/components/cf/GoalBar'
import RewardCard from '@/components/cf/RewardCard'
import Breadcrumb from '@/components/ui/Breadcrumb'
import EmptyState from '@/components/ui/EmptyState'
import IconBase from '@/components/ui/IconBase'
import SwitchToggle from '@/components/ui/SwitchToggle'

/** Taxa mostrada no resumo — a mesma do texto de "como funciona". */
const FEE_RATE = 0.09

export default function BackPage() {
  const { t, i18n } = useTranslation()
  const lang = i18n.language
  const { slug = '' } = useParams()
  const now = useNow()

  const campaigns = useCrowdStore((s) => s.campaigns)
  const pledges = useCrowdStore((s) => s.pledges)
  const back = useCrowdStore((s) => s.back)
  const notify = useUiStore((s) => s.notify)

  const draft = usePledgeStore()
  const [submitted, setSubmitted] = useState(false)
  const [sending, setSending] = useState(false)
  const [done, setDone] = useState<{ amount: number; anonymous: boolean } | null>(null)

  const campaign = useMemo(() => campaignBySlug(campaigns, slug), [campaigns, slug])
  usePageTitle(campaign ? t('back.title', { name: campaign.title }) : undefined)

  const reward = useMemo(() => {
    if (!campaign || draft.campaignId !== campaign.id || draft.rewardId === null) return null
    return campaign.rewards.find((r) => r.id === draft.rewardId) ?? null
  }, [campaign, draft.campaignId, draft.rewardId])

  const errors = useMemo(
    () => validatePledge(draft.amount, reward, draft.address, pledges),
    [draft.amount, draft.address, reward, pledges]
  )

  // Entrar direto na URL de apoio abre um rascunho novo para esta campanha.
  useEffect(() => {
    if (campaign && draft.campaignId !== campaign.id) draft.start(campaign.id, null, MIN_FREE_AMOUNT)
  }, [campaign, draft.campaignId])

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
            </Link>
          }
        />
      </div>
    )
  }

  const live = isLive(campaign, now)

  // ---- Campanha encerrada -------------------------------------------------
  if (!live) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
        <EmptyState
          icon="clock"
          title={t('back.closedTitle')}
          description={t('back.closedDesc')}
          action={
            <Link
              to={`/campanha/${campaign.slug}`}
              className="inline-flex h-11 items-center gap-2 rounded-lg bg-brand-500 px-5 text-sm font-medium text-white transition hover:bg-brand-600"
            >
              <IconBase name="arrow-left" size={16} />
              {t('back.backToCampaign')}
            </Link>
          }
        />
      </div>
    )
  }

  // ---- Confirmação --------------------------------------------------------
  if (done) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 sm:px-6">
        <div className="surface-card rounded-2xl border p-8 text-center">
          <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-success-50 text-success-600 dark:bg-success-500/15">
            <IconBase name="check-circle" size={30} />
          </span>
          <h1 className="mt-6 text-title-sm font-bold text-heading">{t('back.thanksTitle')}</h1>
          <p className="mt-3 text-sm leading-relaxed text-muted">
            {t('back.thanksDesc', { amount: formatMoney(done.amount, lang) })}
          </p>
          {done.anonymous && <p className="mt-2 text-sm text-muted">{t('back.thanksAnonymous')}</p>}
          <div className="mt-8">
            <GoalBar campaign={campaign} pledges={pledges} now={now} />
          </div>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link
              to={`/campanha/${campaign.slug}`}
              className="inline-flex h-11 items-center gap-2 rounded-lg bg-brand-500 px-5 text-sm font-medium text-white transition hover:bg-brand-600"
            >
              <IconBase name="arrow-left" size={16} />
              {t('back.backToCampaign')}
            </Link>
            <button
              type="button"
              onClick={() => {
                setDone(null)
                setSubmitted(false)
                draft.reset()
                draft.start(campaign.id)
              }}
              className="inline-flex h-11 items-center gap-2 rounded-lg border border-themed px-5 text-sm font-medium text-body transition hover:bg-gray-50 dark:hover:bg-gray-800"
            >
              <IconBase name="heart" size={16} />
              {t('back.newPledge')}
            </button>
          </div>
        </div>
      </div>
    )
  }

  // ---- Formulário ---------------------------------------------------------
  const showError = (field: 'amount' | 'address' | 'reward') => submitted && errors[field]

  /** Mensagem de erro com o valor mínimo já formatado em moeda. */
  const errMsg = (error?: { key: string; params?: Record<string, unknown> }) =>
    error
      ? t(error.key, error.params?.min != null ? { min: formatMoney(Number(error.params.min), lang) } : undefined)
      : ''
  const fee = Math.round(draft.amount * FEE_RATE * 100) / 100
  const suggestions = reward
    ? [reward.minAmount, Math.round(reward.minAmount * 1.5), reward.minAmount * 2]
    : [MIN_FREE_AMOUNT, 25, 50, 100]

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    setSubmitted(true)
    if (hasErrors(errors)) {
      notify(t('validation.required'), 'error')
      return
    }
    setSending(true)
    window.setTimeout(() => {
      back({
        campaignId: campaign.id,
        rewardId: reward ? reward.id : null,
        amount: draft.amount,
        address: reward?.physical ? draft.address.trim() : null,
        anonymous: draft.anonymous,
        note: draft.note.trim(),
        name: draft.name.trim() || t('campaign.anonymous'),
        email: draft.email.trim() || 'apoiador.demo@vaquinha.com',
      })
      setSending(false)
      setDone({ amount: draft.amount, anonymous: draft.anonymous })
      notify(t('toast.pledgeCreated'), 'success')
      draft.reset()
    }, 500)
  }

  const control =
    'focus-ring w-full rounded-lg border bg-transparent px-3.5 py-2.5 text-sm text-body placeholder:text-muted'

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <Breadcrumb
        items={[
          { label: t('nav.discover'), href: '/campanhas' },
          { label: campaign.title, href: `/campanha/${campaign.slug}` },
          { label: t('campaign.backThis') },
        ]}
      />

      <header className="mt-5">
        <h1 className="text-title-sm font-bold text-heading">{t('back.title', { name: campaign.title })}</h1>
        <p className="mt-2 max-w-2xl text-sm text-muted">{t('back.subtitle')}</p>
      </header>

      <form onSubmit={handleSubmit} className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="min-w-0 space-y-8">
          {/* 1. Recompensa */}
          <section>
            <h2 className="text-lg font-semibold text-heading">{t('back.chooseReward')}</h2>

            <button
              type="button"
              onClick={() => {
                draft.setReward(null, 0)
                if (draft.amount < MIN_FREE_AMOUNT) draft.setAmount(MIN_FREE_AMOUNT)
              }}
              className={`mt-4 flex w-full min-w-0 items-start gap-3 rounded-2xl border p-5 text-left transition ${
                draft.rewardId === null
                  ? 'border-brand-500 ring-2 ring-brand-500/20'
                  : 'border-themed hover:border-brand-300'
              }`}
            >
              <span
                className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 ${
                  draft.rewardId === null ? 'border-brand-500 bg-brand-500 text-white' : 'border-gray-300'
                }`}
              >
                {draft.rewardId === null && <IconBase name="check" size={12} strokeWidth={3} />}
              </span>
              <span className="min-w-0">
                <span className="block font-semibold text-heading">{t('back.noReward')}</span>
                <span className="mt-1 block text-sm text-muted">
                  {t('back.noRewardDesc', { min: formatMoney(MIN_FREE_AMOUNT, lang) })}
                </span>
              </span>
            </button>

            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              {campaign.rewards.map((r) => (
                <RewardCard
                  key={r.id}
                  reward={r}
                  pledges={pledges}
                  selected={draft.rewardId === r.id}
                  onSelect={(picked) => {
                    if (isSoldOut(picked, pledges)) {
                      notify(t('toast.rewardSoldOut'), 'warning')
                      return
                    }
                    draft.setReward(picked.id, picked.minAmount)
                  }}
                />
              ))}
            </div>

            {showError('reward') && (
              <p className="mt-3 rounded-lg bg-error-50 px-4 py-2 text-sm text-error-600 dark:bg-error-500/15 dark:text-error-500">
                {t(errors.reward!.key)}
              </p>
            )}
          </section>

          {/* 2. Valor */}
          <section>
            <h2 className="text-lg font-semibold text-heading">{t('back.amountStep')}</h2>
            <p className="mt-1 text-sm text-muted">
              {reward
                ? t('back.minLabel', { amount: formatMoney(reward.minAmount, lang) })
                : t('back.noRewardDesc', { min: formatMoney(MIN_FREE_AMOUNT, lang) })}
            </p>

            <div className="mt-4 max-w-xs">
              <label htmlFor="pledge-amount" className="mb-1.5 block text-sm font-medium text-heading">
                {t('back.amount')}
              </label>
              <input
                id="pledge-amount"
                type="number"
                min={0}
                step={5}
                inputMode="numeric"
                value={draft.amount || ''}
                onChange={(e) => draft.setAmount(Number(e.target.value))}
                className={`${control} ${showError('amount') ? 'border-error-500' : 'border-themed'}`}
              />
              {showError('amount') ? (
                <p className="mt-1.5 text-xs text-error-500">{errMsg(errors.amount)}</p>
              ) : (
                <p className="mt-1.5 text-xs text-muted">{t('back.amountHint')}</p>
              )}
            </div>

            <div className="mt-4">
              <p className="text-xs tracking-wider text-muted uppercase">{t('back.suggestions')}</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {suggestions.map((value) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => draft.setAmount(value)}
                    className={`h-9 rounded-lg border px-4 text-sm font-medium transition ${
                      draft.amount === value
                        ? 'border-brand-500 bg-brand-50 text-brand-600 dark:bg-brand-500/15 dark:text-brand-400'
                        : 'border-themed text-body hover:bg-gray-50 dark:hover:bg-gray-800'
                    }`}
                  >
                    {formatMoney(value, lang)}
                  </button>
                ))}
              </div>
            </div>
          </section>

          {/* 3. Dados */}
          <section>
            <h2 className="text-lg font-semibold text-heading">{t('back.dataStep')}</h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div className="min-w-0">
                <label htmlFor="pledge-name" className="mb-1.5 block text-sm font-medium text-heading">
                  {t('back.name')}
                </label>
                <input
                  id="pledge-name"
                  value={draft.name}
                  onChange={(e) => draft.setContact(e.target.value, draft.email)}
                  className={`${control} border-themed`}
                />
              </div>
              <div className="min-w-0">
                <label htmlFor="pledge-email" className="mb-1.5 block text-sm font-medium text-heading">
                  {t('back.email')}
                </label>
                <input
                  id="pledge-email"
                  type="email"
                  value={draft.email}
                  onChange={(e) => draft.setContact(draft.name, e.target.value)}
                  className={`${control} border-themed`}
                />
              </div>
            </div>

            {/* O endereço só existe quando a recompensa é física. */}
            {reward?.physical ? (
              <div className="mt-4">
                <label htmlFor="pledge-address" className="mb-1.5 block text-sm font-medium text-heading">
                  {t('back.address')}
                </label>
                <textarea
                  id="pledge-address"
                  rows={3}
                  value={draft.address}
                  onChange={(e) => draft.setAddress(e.target.value)}
                  placeholder={t('back.addressPlaceholder')}
                  className={`${control} ${showError('address') ? 'border-error-500' : 'border-themed'}`}
                />
                {showError('address') ? (
                  <p className="mt-1.5 text-xs text-error-500">{t(errors.address!.key)}</p>
                ) : (
                  <p className="mt-1.5 text-xs text-muted">{t('back.addressHint')}</p>
                )}
              </div>
            ) : (
              <p className="mt-4 inline-flex items-center gap-2 rounded-lg border border-dashed border-themed px-4 py-2.5 text-xs text-muted">
                <IconBase name="zap" size={14} />
                {t('back.digitalNoAddress')}
              </p>
            )}

            <div className="mt-5 flex min-w-0 items-start gap-3 rounded-xl border border-themed p-4">
              <SwitchToggle checked={draft.anonymous} onChange={draft.setAnonymous} />
              <div className="min-w-0">
                <p className="text-sm font-medium text-heading">{t('back.anonymous')}</p>
                <p className="mt-0.5 text-xs leading-relaxed text-muted">{t('back.anonymousHint')}</p>
              </div>
            </div>

            <div className="mt-4">
              <label htmlFor="pledge-note" className="mb-1.5 block text-sm font-medium text-heading">
                {t('back.note')} <span className="text-xs font-normal text-muted">({t('common.optional')})</span>
              </label>
              <textarea
                id="pledge-note"
                rows={2}
                value={draft.note}
                onChange={(e) => draft.setNote(e.target.value)}
                placeholder={t('back.notePlaceholder')}
                className={`${control} border-themed`}
              />
            </div>
          </section>
        </div>

        {/* Resumo */}
        <aside className="min-w-0 lg:sticky lg:top-24 lg:self-start">
          <div className="surface-card rounded-2xl border p-6 shadow-theme-sm">
            <div className="flex min-w-0 items-center gap-3">
              <img
                src={cfImage(campaign.coverSeed, 160, 160)}
                alt=""
                className="h-14 w-14 shrink-0 rounded-xl object-cover"
              />
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-heading">{campaign.title}</p>
                <p className="truncate text-xs text-muted">{t(`model.${campaign.model}`)}</p>
              </div>
            </div>

            <h2 className="mt-6 text-sm font-semibold text-heading">{t('back.summary')}</h2>
            <dl className="mt-3 space-y-2 text-sm">
              <div className="flex justify-between gap-3">
                <dt className="text-muted">{t('back.summaryReward')}</dt>
                <dd className="min-w-0 truncate text-right font-medium text-heading">
                  {reward ? reward.title : t('campaign.noReward')}
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-muted">{t('back.summaryAmount')}</dt>
                <dd className="font-medium text-heading">{formatMoney(draft.amount, lang)}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-muted">{t('back.summaryFee')}</dt>
                <dd className="font-medium text-heading">{formatMoney(fee, lang)}</dd>
              </div>
              {reward && (
                <div className="flex justify-between gap-3">
                  <dt className="text-muted">{t('back.summaryDelivery')}</dt>
                  <dd className="min-w-0 truncate text-right font-medium text-heading">
                    {formatMonthYear(reward.deliveryAt, lang)}
                  </dd>
                </div>
              )}
              <div className="flex justify-between gap-3">
                <dt className="text-muted">{t('back.summaryShipping')}</dt>
                <dd className="min-w-0 truncate text-right font-medium text-heading">
                  {reward?.physical ? t('campaign.physical') : t('campaign.digital')}
                </dd>
              </div>
            </dl>

            <div className="mt-4 flex items-baseline justify-between gap-3 border-t border-themed pt-4">
              <span className="text-sm text-muted">{t('back.summaryTotal')}</span>
              <span className="text-title-sm font-bold text-heading">{formatMoney(draft.amount, lang)}</span>
            </div>

            <button
              type="submit"
              disabled={sending}
              className="focus-ring mt-5 flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-brand-500 text-sm font-medium text-white transition hover:bg-brand-600 disabled:opacity-60"
            >
              {sending ? (
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
              ) : (
                <IconBase name="heart" size={18} />
              )}
              {sending ? t('back.submitting') : t('back.submit')}
            </button>

            {submitted && hasErrors(errors) && (
              <ul className="mt-3 space-y-1 rounded-lg bg-error-50 px-4 py-3 text-xs text-error-600 dark:bg-error-500/15 dark:text-error-500">
                {errors.reward && <li>{t(errors.reward.key)}</li>}
                {errors.amount && <li>{errMsg(errors.amount)}</li>}
                {errors.address && <li>{t(errors.address.key)}</li>}
              </ul>
            )}

            <p className="mt-4 text-xs leading-relaxed text-muted">{t(`modelDesc.${campaign.model}`)}</p>
          </div>
        </aside>
      </form>
    </div>
  )
}
