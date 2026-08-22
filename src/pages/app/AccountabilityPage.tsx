import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { usePageTitle } from '@/hooks/usePageTitle'
import { useNow } from '@/hooks/useNow'
import { useCrowdStore, EXPENSE_CATEGORIES } from '@/stores/crowd'
import { useUiStore } from '@/stores/ui'
import { DEMO_CREATOR_ID } from '@/data/mock'
import {
  expenseByCategory,
  expenseTotal,
  expensesOf,
  outcomeOf,
  raisedOf,
  settledAmount,
} from '@/data/query'
import { formatDate, formatMoney, fromDateInput, toDateInput } from '@/lib/format'
import PageHeader from '@/components/app/PageHeader'
import CampaignPicker from '@/components/cf/CampaignPicker'
import ExpenseBars from '@/components/cf/ExpenseBars'
import { OutcomePill } from '@/components/cf/StatusPill'
import EmptyState from '@/components/ui/EmptyState'
import IconBase from '@/components/ui/IconBase'
import ModalBase from '@/components/ui/ModalBase'
import type { ExpenseCategory } from '@/data/types'

const control =
  'focus-ring w-full rounded-lg border border-themed bg-transparent px-3.5 py-2.5 text-sm text-body placeholder:text-muted'

interface ExpenseForm {
  id: number | null
  label: string
  amount: string
  category: ExpenseCategory
  at: string
  note: string
}

export default function AccountabilityPage() {
  const { t, i18n } = useTranslation()
  usePageTitle(t('accountability.title'))
  const lang = i18n.language
  const now = useNow()

  const campaigns = useCrowdStore((s) => s.campaigns)
  const pledges = useCrowdStore((s) => s.pledges)
  const expenses = useCrowdStore((s) => s.expenses)
  const addExpense = useCrowdStore((s) => s.addExpense)
  const editExpense = useCrowdStore((s) => s.editExpense)
  const removeExpense = useCrowdStore((s) => s.removeExpense)
  const notify = useUiStore((s) => s.notify)

  const mine = useMemo(() => campaigns.filter((c) => c.creatorId === DEMO_CREATOR_ID), [campaigns])
  const withMoney = useMemo(
    () => mine.filter((c) => expensesOf(expenses, c.id).length > 0 || raisedOf(pledges, c.id) > 0),
    [mine, expenses, pledges]
  )

  const [selectedId, setSelectedId] = useState<number | null>(null)
  const [form, setForm] = useState<ExpenseForm | null>(null)

  const campaign = useMemo(() => {
    const list = withMoney.length > 0 ? withMoney : mine
    if (selectedId) return list.find((c) => c.id === selectedId) ?? list[0]
    const withExpenses = list.find((c) => expensesOf(expenses, c.id).length > 0)
    return withExpenses ?? list[0]
  }, [withMoney, mine, selectedId, expenses])

  if (!campaign) {
    return (
      <>
        <PageHeader title={t('accountability.title')} subtitle={t('accountability.subtitle')} />
        <EmptyState icon="receipt" title={t('dashboard.noCampaign')} description={t('dashboard.noCampaignDesc')} />
      </>
    )
  }

  const raised = raisedOf(pledges, campaign.id)
  const outcome = outcomeOf(campaign, raised, now)
  const available = settledAmount(campaign, raised, now)
  const spent = expenseTotal(expenses, campaign.id)
  const left = available - spent
  const groups = expenseByCategory(expenses, campaign.id)
  const rows = expensesOf(expenses, campaign.id).sort((a, b) => (a.at < b.at ? 1 : -1))
  const coverage = available > 0 ? (spent / available) * 100 : 0

  const openForm = (id?: number) => {
    if (!id) {
      setForm({
        id: null,
        label: '',
        amount: '',
        category: 'producao',
        at: toDateInput(new Date().toISOString()),
        note: '',
      })
      return
    }
    const expense = expenses.find((e) => e.id === id)
    if (!expense) return
    setForm({
      id: expense.id,
      label: expense.label,
      amount: String(expense.amount),
      category: expense.category,
      at: toDateInput(expense.at),
      note: expense.note,
    })
  }

  const save = () => {
    if (!form) return
    if (!form.label.trim() || !form.amount) {
      notify(t('validation.required'), 'error')
      return
    }
    const payload = {
      campaignId: campaign.id,
      label: form.label.trim(),
      amount: Number(form.amount) || 0,
      category: form.category,
      at: fromDateInput(form.at, false),
      note: form.note.trim(),
    }
    if (form.id === null) addExpense(payload)
    else editExpense(form.id, payload)
    setForm(null)
    notify(t('toast.saved'), 'success')
  }

  return (
    <>
      <PageHeader
        title={t('accountability.title')}
        subtitle={t('accountability.subtitle')}
        action={
          <div className="flex flex-wrap items-center gap-3">
            <CampaignPicker campaigns={mine} value={campaign.id} onChange={setSelectedId} />
            <button
              type="button"
              onClick={() => openForm()}
              className="inline-flex h-10 items-center gap-2 rounded-lg bg-brand-500 px-4 text-sm font-medium text-white transition hover:bg-brand-600"
            >
              <IconBase name="plus" size={16} />
              {t('accountability.newExpense')}
            </button>
          </div>
        }
      />

      {outcome === 'falhou' && (
        <div className="mb-6 flex gap-3 rounded-xl border border-error-200 bg-error-50 p-4 dark:border-error-500/30 dark:bg-error-500/10">
          <IconBase name="alert-triangle" size={20} className="mt-0.5 shrink-0 text-error-600" />
          <p className="min-w-0 text-sm leading-relaxed text-body">{t('accountability.notFunded')}</p>
        </div>
      )}

      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="surface-card min-w-0 rounded-2xl border p-5">
          <p className="text-xs text-muted">{t('accountability.raised')}</p>
          <p className="mt-1 truncate text-title-sm font-bold text-heading">{formatMoney(available, lang)}</p>
          {outcome && (
            <div className="mt-2">
              <OutcomePill outcome={outcome} />
            </div>
          )}
        </div>
        <div className="surface-card min-w-0 rounded-2xl border p-5">
          <p className="text-xs text-muted">{t('accountability.spent')}</p>
          <p className="mt-1 truncate text-title-sm font-bold text-heading">{formatMoney(spent, lang)}</p>
          <p className="mt-2 text-xs text-muted">
            {t('accountability.coverage', { percent: Math.round(coverage) })}
          </p>
        </div>
        <div className="surface-card min-w-0 rounded-2xl border p-5">
          <p className="text-xs text-muted">{t('accountability.remaining')}</p>
          <p
            className={`mt-1 truncate text-title-sm font-bold ${left < 0 ? 'text-error-500' : 'text-heading'}`}
          >
            {formatMoney(left, lang)}
          </p>
          {left < 0 && <p className="mt-2 text-xs text-error-500">{t('accountability.overspent')}</p>}
        </div>
        <div className="surface-card min-w-0 rounded-2xl border p-5">
          <p className="text-xs text-muted">{t('accountability.entries')}</p>
          <p className="mt-1 truncate text-title-sm font-bold text-heading">{rows.length}</p>
        </div>
      </div>

      {rows.length === 0 ? (
        <EmptyState
          icon="receipt"
          title={t('accountability.empty')}
          description={t('accountability.emptyDesc')}
          action={
            <button
              type="button"
              onClick={() => openForm()}
              className="inline-flex h-10 items-center gap-2 rounded-lg bg-brand-500 px-5 text-sm font-medium text-white transition hover:bg-brand-600"
            >
              <IconBase name="plus" size={16} />
              {t('accountability.newExpense')}
            </button>
          }
        />
      ) : (
        <div className="grid gap-6 lg:grid-cols-3">
          <section className="surface-card min-w-0 rounded-2xl border p-5">
            <h2 className="font-semibold text-heading">{t('accountability.byCategory')}</h2>
            <div className="mt-4">
              <ExpenseBars groups={groups} />
            </div>
          </section>

          <section className="min-w-0 lg:col-span-2">
            <div className="surface-card overflow-hidden rounded-2xl border">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[720px] text-left text-sm">
                  <thead>
                    <tr className="border-b border-themed">
                      <th className="px-5 py-3 font-medium text-muted">{t('accountability.colLabel')}</th>
                      <th className="px-5 py-3 font-medium text-muted">{t('accountability.colCategory')}</th>
                      <th className="px-5 py-3 font-medium text-muted">{t('accountability.colAmount')}</th>
                      <th className="px-5 py-3 font-medium text-muted">{t('accountability.colDate')}</th>
                      <th className="px-5 py-3 font-medium text-muted">{t('common.actions')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((expense) => (
                      <tr key={expense.id} className="border-b border-themed last:border-0">
                        <td className="max-w-[280px] px-5 py-3">
                          <p className="truncate font-medium text-heading">{expense.label}</p>
                          {expense.note && <p className="mt-0.5 truncate text-xs text-muted">{expense.note}</p>}
                        </td>
                        <td className="px-5 py-3 text-body">{t(`expenseCategory.${expense.category}`)}</td>
                        <td className="px-5 py-3 font-medium text-heading">{formatMoney(expense.amount, lang)}</td>
                        <td className="px-5 py-3 text-xs text-muted">{formatDate(expense.at, lang)}</td>
                        <td className="px-5 py-3">
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => openForm(expense.id)}
                              aria-label={t('common.edit')}
                              className="flex h-8 w-8 items-center justify-center rounded-lg text-muted transition hover:text-brand-500"
                            >
                              <IconBase name="edit" size={15} />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                if (window.confirm(t('accountability.removeConfirm'))) {
                                  removeExpense(expense.id)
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
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </section>
        </div>
      )}

      <ModalBase
        open={form !== null}
        onClose={() => setForm(null)}
        title={form?.id === null ? t('accountability.newExpense') : t('accountability.editExpense')}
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
              <span className="text-sm font-medium text-heading">{t('accountability.fieldLabel')}</span>
              <input
                value={form.label}
                onChange={(e) => setForm({ ...form, label: e.target.value })}
                className={control}
              />
            </label>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="min-w-0 space-y-1.5">
                <span className="text-sm font-medium text-heading">{t('accountability.fieldAmount')}</span>
                <input
                  type="number"
                  min={0}
                  step={10}
                  value={form.amount}
                  onChange={(e) => setForm({ ...form, amount: e.target.value })}
                  className={control}
                />
              </label>
              <label className="min-w-0 space-y-1.5">
                <span className="text-sm font-medium text-heading">{t('accountability.fieldCategory')}</span>
                <select
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value as ExpenseCategory })}
                  className={control}
                >
                  {EXPENSE_CATEGORIES.map((category) => (
                    <option key={category} value={category}>
                      {t(`expenseCategory.${category}`)}
                    </option>
                  ))}
                </select>
              </label>
              <label className="min-w-0 space-y-1.5">
                <span className="text-sm font-medium text-heading">{t('accountability.fieldDate')}</span>
                <input
                  type="date"
                  value={form.at}
                  onChange={(e) => setForm({ ...form, at: e.target.value })}
                  className={control}
                />
              </label>
            </div>
            <label className="block min-w-0 space-y-1.5">
              <span className="text-sm font-medium text-heading">{t('accountability.fieldNote')}</span>
              <textarea
                rows={2}
                value={form.note}
                onChange={(e) => setForm({ ...form, note: e.target.value })}
                className={control}
              />
            </label>
          </div>
        )}
      </ModalBase>
    </>
  )
}
