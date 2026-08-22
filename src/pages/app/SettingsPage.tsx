import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { usePageTitle } from '@/hooks/usePageTitle'
import { useCrowdStore } from '@/stores/crowd'
import { useUiStore } from '@/stores/ui'
import { useAuthStore } from '@/stores/auth'
import { LANGUAGES } from '@/i18n'
import PageHeader from '@/components/app/PageHeader'
import IconBase from '@/components/ui/IconBase'
import SwitchToggle from '@/components/ui/SwitchToggle'
import Tabs from '@/components/ui/Tabs'

const control =
  'focus-ring w-full rounded-lg border border-themed bg-transparent px-3.5 py-2.5 text-sm text-body placeholder:text-muted'

export default function SettingsPage() {
  const { t, i18n } = useTranslation()
  usePageTitle(t('settings.title'))

  const profile = useCrowdStore((s) => s.profile)
  const updateProfile = useCrowdStore((s) => s.updateProfile)
  const reset = useCrowdStore((s) => s.reset)
  const user = useAuthStore((s) => s.user)
  const updateUser = useAuthStore((s) => s.updateProfile)
  const darkMode = useUiStore((s) => s.darkMode)
  const setDarkMode = useUiStore((s) => s.setDarkMode)
  const notify = useUiStore((s) => s.notify)

  const [tab, setTab] = useState(0)

  const save = () => notify(t('toast.saved'), 'success')

  const field = (label: string, value: string, onChange: (v: string) => void, hint?: string) => (
    <label className="block min-w-0 space-y-1.5">
      <span className="text-sm font-medium text-heading">{label}</span>
      <input value={value} onChange={(e) => onChange(e.target.value)} className={control} />
      {hint && <span className="block text-xs text-muted">{hint}</span>}
    </label>
  )

  const saveButton = (
    <button
      type="button"
      onClick={save}
      className="inline-flex h-10 items-center gap-2 rounded-lg bg-brand-500 px-5 text-sm font-medium text-white transition hover:bg-brand-600"
    >
      <IconBase name="check" size={16} />
      {t('common.save')}
    </button>
  )

  const tabs = [
    {
      label: t('settings.tabProfile'),
      icon: 'user',
      content: (
        <div className="min-w-0 max-w-xl space-y-4">
          {field(t('settings.name'), user?.name ?? '', (v) => updateUser({ name: v }))}
          {field(t('settings.email'), user?.email ?? '', (v) => updateUser({ email: v }))}
          {field(t('settings.city'), profile.city, (v) => updateProfile({ city: v }))}
          {saveButton}
        </div>
      ),
    },
    {
      label: t('settings.tabCreator'),
      icon: 'megaphone',
      content: (
        <div className="min-w-0 max-w-xl space-y-4">
          {field(t('settings.displayName'), profile.displayName, (v) => updateProfile({ displayName: v }))}
          <label className="block min-w-0 space-y-1.5">
            <span className="text-sm font-medium text-heading">{t('settings.bio')}</span>
            <textarea
              rows={5}
              value={profile.bio}
              onChange={(e) => updateProfile({ bio: e.target.value })}
              className={control}
            />
            <span className="block text-xs text-muted">{t('settings.bioHint')}</span>
          </label>
          {saveButton}
        </div>
      ),
    },
    {
      label: t('settings.tabPayout'),
      icon: 'wallet',
      content: (
        <div className="min-w-0 max-w-xl space-y-4">
          <p className="rounded-xl border border-dashed border-themed px-4 py-3 text-sm text-muted">
            {t('settings.payoutHint')}
          </p>
          {field(t('settings.bank'), profile.bank, (v) => updateProfile({ bank: v }))}
          {field(t('settings.pixKey'), profile.pixKey, (v) => updateProfile({ pixKey: v }))}
          {field(t('settings.document'), profile.document, (v) => updateProfile({ document: v }))}
          {saveButton}
        </div>
      ),
    },
    {
      label: t('settings.tabPreferences'),
      icon: 'settings',
      content: (
        <div className="min-w-0 max-w-xl space-y-5">
          <div className="flex min-w-0 items-start gap-3 rounded-xl border border-themed p-4">
            <SwitchToggle checked={darkMode} onChange={setDarkMode} />
            <div className="min-w-0">
              <p className="text-sm font-medium text-heading">{t('settings.darkMode')}</p>
              <p className="mt-0.5 text-xs text-muted">{t('settings.darkModeHint')}</p>
            </div>
          </div>

          <label className="block min-w-0 space-y-1.5">
            <span className="text-sm font-medium text-heading">{t('settings.language')}</span>
            <select
              value={i18n.language}
              onChange={(e) => i18n.changeLanguage(e.target.value)}
              className={control}
            >
              {LANGUAGES.map((lang) => (
                <option key={lang.code} value={lang.code}>
                  {lang.flag} {lang.label}
                </option>
              ))}
            </select>
            <span className="block text-xs text-muted">{t('settings.languageHint')}</span>
          </label>

          <div className="rounded-xl border border-themed p-4">
            <p className="text-sm font-medium text-heading">{t('settings.resetData')}</p>
            <p className="mt-1 text-xs text-muted">{t('settings.resetHint')}</p>
            <button
              type="button"
              onClick={() => {
                if (window.confirm(t('settings.resetConfirm'))) {
                  reset()
                  notify(t('settings.resetDone'), 'success')
                }
              }}
              className="mt-3 inline-flex h-9 items-center gap-2 rounded-lg border border-themed px-4 text-xs font-medium text-body transition hover:text-error-500"
            >
              <IconBase name="refresh-cw" size={14} />
              {t('settings.resetData')}
            </button>
          </div>
        </div>
      ),
    },
  ]

  return (
    <>
      <PageHeader title={t('settings.title')} subtitle={t('settings.subtitle')} />
      <div className="surface-card min-w-0 rounded-2xl border p-5">
        <Tabs tabs={tabs} value={tab} onChange={setTab} />
      </div>
    </>
  )
}
