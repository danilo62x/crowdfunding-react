import { create } from 'zustand'
import { persist } from 'zustand/middleware'

/**
 * Apoio em andamento. Fica guardado no navegador para que a pessoa possa sair
 * da tela de apoio, ler a campanha de novo e voltar com tudo preenchido.
 */
interface PledgeState {
  campaignId: number | null
  rewardId: number | null
  amount: number
  address: string
  anonymous: boolean
  note: string
  name: string
  email: string
  /** Marcado quando o apoio foi concluído — usado na tela de agradecimento. */
  lastPledgeId: number | null

  /** Abre (ou troca) o rascunho de apoio de uma campanha. */
  start: (campaignId: number, rewardId?: number | null, amount?: number) => void
  setReward: (rewardId: number | null, minAmount: number) => void
  setAmount: (amount: number) => void
  setAddress: (address: string) => void
  setAnonymous: (value: boolean) => void
  setNote: (note: string) => void
  setContact: (name: string, email: string) => void
  finish: (pledgeId: number) => void
  reset: () => void
}

const BLANK = {
  campaignId: null as number | null,
  rewardId: null as number | null,
  amount: 0,
  address: '',
  anonymous: false,
  note: '',
  name: '',
  email: '',
  lastPledgeId: null as number | null,
}

export const usePledgeStore = create<PledgeState>()(
  persist(
    (set, get) => ({
      ...BLANK,

      start(campaignId, rewardId = null, amount = 0) {
        // Trocar de campanha começa um rascunho novo; a mesma campanha mantém
        // o que já estava preenchido.
        if (get().campaignId !== campaignId) {
          set({ ...BLANK, campaignId, rewardId, amount })
          return
        }
        if (rewardId !== null) set({ rewardId, amount: amount || get().amount })
      },
      setReward(rewardId, minAmount) {
        const current = get().amount
        // Ao trocar de faixa, sobe o valor para o mínimo dela quando estiver abaixo.
        set({ rewardId, amount: current < minAmount ? minAmount : current })
      },
      setAmount(amount) {
        set({ amount })
      },
      setAddress(address) {
        set({ address })
      },
      setAnonymous(value) {
        set({ anonymous: value })
      },
      setNote(note) {
        set({ note })
      },
      setContact(name, email) {
        set({ name, email })
      },
      finish(pledgeId) {
        set({ lastPledgeId: pledgeId })
      },
      reset() {
        set({ ...BLANK })
      },
    }),
    { name: 'cf-pledge' }
  )
)
