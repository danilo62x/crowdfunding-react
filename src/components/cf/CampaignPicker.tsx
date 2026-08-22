import { useTranslation } from 'react-i18next'
import type { Campaign } from '@/data/types'

interface Props {
  campaigns: Campaign[]
  value: number | null
  onChange: (id: number) => void
  label?: string
  /** Acrescenta a opção "todas as campanhas" (valor 0). */
  allowAll?: boolean
}

/** Seletor de campanha usado nas telas da área do criador. */
export default function CampaignPicker({ campaigns, value, onChange, label, allowAll = false }: Props) {
  const { t } = useTranslation()

  return (
    <label className="flex min-w-0 items-center gap-2 text-sm text-muted">
      <span className="whitespace-nowrap">{label ?? t('dashboard.pick')}</span>
      <select
        value={value ?? 0}
        onChange={(e) => onChange(Number(e.target.value))}
        className="focus-ring min-w-0 max-w-full flex-1 rounded-lg border border-themed bg-transparent px-3 py-2 text-sm text-body"
      >
        {allowAll && <option value={0}>{t('backersAdmin.allCampaigns')}</option>}
        {campaigns.map((campaign) => (
          <option key={campaign.id} value={campaign.id}>
            {campaign.title}
          </option>
        ))}
      </select>
    </label>
  )
}
