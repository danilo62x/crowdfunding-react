import { useTranslation } from 'react-i18next'
import Badge from '@/components/ui/Badge'
import type { CampaignStatus, FundingModel, Outcome, PledgeStatus } from '@/data/types'

type Color = 'brand' | 'success' | 'warning' | 'error' | 'gray'

const CAMPAIGN_COLOR: Record<CampaignStatus, Color> = {
  rascunho: 'gray',
  analise: 'warning',
  'no-ar': 'success',
  encerrada: 'brand',
}

/** Selo da situação da campanha. */
export function CampaignStatusPill({ status }: { status: CampaignStatus }) {
  const { t } = useTranslation()
  return (
    <Badge color={CAMPAIGN_COLOR[status]} dot>
      {t(`status.${status}`)}
    </Badge>
  )
}

const PLEDGE_COLOR: Record<PledgeStatus, Color> = {
  confirmado: 'success',
  pendente: 'warning',
  recusado: 'error',
  estornado: 'gray',
}

/** Selo da situação do pagamento de um apoio. */
export function PledgeStatusPill({ status }: { status: PledgeStatus }) {
  const { t } = useTranslation()
  return (
    <Badge color={PLEDGE_COLOR[status]} dot>
      {t(`pledgeStatus.${status}`)}
    </Badge>
  )
}

const OUTCOME_COLOR: Record<Outcome, Color> = {
  sucesso: 'success',
  parcial: 'warning',
  falhou: 'error',
}

const OUTCOME_ICON: Record<Outcome, string> = {
  sucesso: 'check-circle',
  parcial: 'hourglass',
  falhou: 'alert-triangle',
}

export function OutcomePill({ outcome }: { outcome: Outcome }) {
  const { t } = useTranslation()
  return (
    <Badge color={OUTCOME_COLOR[outcome]} icon={OUTCOME_ICON[outcome]}>
      {t(`outcome.${outcome}`)}
    </Badge>
  )
}

/** Selo do modelo de financiamento — tudo ou nada / flexível. */
export function ModelPill({ model, withHint = false }: { model: FundingModel; withHint?: boolean }) {
  const { t } = useTranslation()
  return (
    <Badge color={model === 'tudo-ou-nada' ? 'brand' : 'gray'} icon={model === 'tudo-ou-nada' ? 'target' : 'hourglass'}>
      {t(`model.${model}`)}
      {withHint && <span className="hidden font-normal opacity-80 sm:inline"> · {t(`modelShort.${model}`)}</span>}
    </Badge>
  )
}
