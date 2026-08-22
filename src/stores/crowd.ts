import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { BACKERS, CAMPAIGNS, CREATOR_PROFILE, EXPENSES, PLEDGES, UPDATES } from '@/data/mock'
import { claimedOf, slugify } from '@/data/query'
import type {
  Backer,
  Block,
  Campaign,
  CampaignStatus,
  Expense,
  ExpenseCategory,
  FundingModel,
  Pledge,
  PledgeStatus,
  Reward,
  Update,
} from '@/data/types'

const nextId = (rows: { id: number }[]) => (rows.length ? Math.max(...rows.map((r) => r.id)) + 1 : 1)

export interface CreatorProfile {
  name: string
  displayName: string
  email: string
  city: string
  bio: string
  bank: string
  pixKey: string
  document: string
}

export interface BackInput {
  campaignId: number
  rewardId: number | null
  amount: number
  address: string | null
  anonymous: boolean
  note: string
  name: string
  email: string
}

export interface NewCampaignInput {
  title: string
  tagline: string
  categoryId: number
  goal: number
  model: FundingModel
  deadlineAt: string
  blocks?: Block[]
}

export type NewRewardInput = Omit<Reward, 'id' | 'campaignId' | 'claimed'>

export interface NewUpdateInput {
  campaignId: number
  title: string
  body: string
  publicPost: boolean
  scheduledAt: string | null
}

export type NewExpenseInput = Omit<Expense, 'id'>

interface CrowdState {
  campaigns: Campaign[]
  pledges: Pledge[]
  backers: Backer[]
  updates: Update[]
  expenses: Expense[]
  profile: CreatorProfile

  // Campanhas
  addCampaign: (data: NewCampaignInput) => Campaign
  updateCampaign: (id: number, patch: Partial<Campaign>) => void
  removeCampaign: (id: number) => void
  /** Rascunho -> em análise. */
  submitCampaign: (id: number) => void
  /** Em análise ou rascunho -> no ar, com o prazo recontado a partir de hoje. */
  publishCampaign: (id: number, deadlineAt?: string) => void
  closeCampaign: (id: number) => void

  // Recompensas
  addReward: (campaignId: number, data: NewRewardInput) => Reward | undefined
  updateReward: (campaignId: number, rewardId: number, patch: Partial<Reward>) => void
  removeReward: (campaignId: number, rewardId: number) => void

  // Apoios
  back: (input: BackInput) => Pledge
  setPledgeStatus: (id: number, status: PledgeStatus) => void
  /** Estorna o apoio — o valor sai do arrecadado na mesma hora. */
  cancelPledge: (id: number) => void
  removePledge: (id: number) => void

  // Novidades
  addUpdate: (data: NewUpdateInput) => Update
  editUpdate: (id: number, patch: Partial<Update>) => void
  removeUpdate: (id: number) => void
  /** Publica agora uma novidade agendada. */
  publishUpdate: (id: number) => void

  // Prestação de contas
  addExpense: (data: NewExpenseInput) => Expense
  editExpense: (id: number, patch: Partial<Expense>) => void
  removeExpense: (id: number) => void

  updateProfile: (patch: Partial<CreatorProfile>) => void
  reset: () => void
}

function seed() {
  return {
    campaigns: CAMPAIGNS.map((c) => ({ ...c, rewards: c.rewards.map((r) => ({ ...r })) })),
    pledges: PLEDGES.map((p) => ({ ...p })),
    backers: BACKERS.map((b) => ({ ...b })),
    updates: UPDATES.map((u) => ({ ...u })),
    expenses: EXPENSES.map((e) => ({ ...e })),
    profile: { ...CREATOR_PROFILE },
  }
}

/** Mantém o campo `claimed` alinhado com os apoios que seguram a faixa. */
function syncClaimed(campaigns: Campaign[], pledges: Pledge[], campaignId: number): Campaign[] {
  return campaigns.map((c) =>
    c.id === campaignId
      ? { ...c, rewards: c.rewards.map((r) => ({ ...r, claimed: claimedOf(r, pledges) })) }
      : c
  )
}

export const useCrowdStore = create<CrowdState>()(
  persist(
    (set, get) => ({
      ...seed(),

      // ---- Campanhas ----
      addCampaign(data) {
        const campaign: Campaign = {
          id: nextId(get().campaigns),
          slug: slugify(data.title) || `campanha-${Date.now()}`,
          title: data.title,
          tagline: data.tagline,
          coverSeed: slugify(data.title) || 'nova-campanha',
          categoryId: data.categoryId,
          creatorId: 1,
          blocks: data.blocks ?? [{ type: 'paragraph', text: '' }],
          goal: data.goal,
          model: data.model,
          status: 'rascunho',
          launchedAt: new Date().toISOString(),
          deadlineAt: data.deadlineAt,
          rewards: [],
        }
        set({ campaigns: [...get().campaigns, campaign] })
        return campaign
      },
      updateCampaign(id, patch) {
        set({ campaigns: get().campaigns.map((c) => (c.id === id ? { ...c, ...patch } : c)) })
      },
      removeCampaign(id) {
        set({
          campaigns: get().campaigns.filter((c) => c.id !== id),
          pledges: get().pledges.filter((p) => p.campaignId !== id),
          updates: get().updates.filter((u) => u.campaignId !== id),
          expenses: get().expenses.filter((e) => e.campaignId !== id),
        })
      },
      submitCampaign(id) {
        get().updateCampaign(id, { status: 'analise' as CampaignStatus })
      },
      publishCampaign(id, deadlineAt) {
        const campaign = get().campaigns.find((c) => c.id === id)
        if (!campaign) return
        get().updateCampaign(id, {
          status: 'no-ar',
          launchedAt: new Date().toISOString(),
          deadlineAt: deadlineAt ?? campaign.deadlineAt,
        })
      },
      closeCampaign(id) {
        get().updateCampaign(id, { status: 'encerrada', deadlineAt: new Date().toISOString() })
      },

      // ---- Recompensas ----
      addReward(campaignId, data) {
        const campaign = get().campaigns.find((c) => c.id === campaignId)
        if (!campaign) return undefined
        const allRewards = get().campaigns.flatMap((c) => c.rewards)
        const reward: Reward = { ...data, id: nextId(allRewards), campaignId, claimed: 0 }
        set({
          campaigns: get().campaigns.map((c) =>
            c.id === campaignId ? { ...c, rewards: [...c.rewards, reward] } : c
          ),
        })
        return reward
      },
      updateReward(campaignId, rewardId, patch) {
        set({
          campaigns: get().campaigns.map((c) =>
            c.id === campaignId
              ? { ...c, rewards: c.rewards.map((r) => (r.id === rewardId ? { ...r, ...patch } : r)) }
              : c
          ),
        })
      },
      removeReward(campaignId, rewardId) {
        set({
          campaigns: get().campaigns.map((c) =>
            c.id === campaignId ? { ...c, rewards: c.rewards.filter((r) => r.id !== rewardId) } : c
          ),
          pledges: get().pledges.map((p) => (p.rewardId === rewardId ? { ...p, rewardId: null } : p)),
        })
      },

      // ---- Apoios ----
      back(input) {
        const backers = get().backers
        let backer = backers.find((b) => b.email.toLowerCase() === input.email.trim().toLowerCase())
        if (!backer) {
          backer = {
            id: nextId(backers),
            name: input.name.trim() || 'Apoiador',
            avatar: '',
            email: input.email.trim(),
            since: new Date().toISOString(),
            pledgeCount: 0,
          }
          set({ backers: [...backers, backer] })
        }

        const pledge: Pledge = {
          id: nextId(get().pledges),
          campaignId: input.campaignId,
          rewardId: input.rewardId,
          backerId: backer.id,
          amount: input.amount,
          at: new Date().toISOString(),
          status: 'confirmado',
          anonymous: input.anonymous,
          address: input.address,
          note: input.note,
        }

        const pledges = [...get().pledges, pledge]
        set({
          pledges,
          backers: get().backers.map((b) =>
            b.id === backer!.id ? { ...b, pledgeCount: b.pledgeCount + 1 } : b
          ),
          campaigns: syncClaimed(get().campaigns, pledges, input.campaignId),
        })
        return pledge
      },
      setPledgeStatus(id, status) {
        const pledges = get().pledges.map((p) => (p.id === id ? { ...p, status } : p))
        const campaignId = pledges.find((p) => p.id === id)?.campaignId
        set({ pledges, campaigns: campaignId ? syncClaimed(get().campaigns, pledges, campaignId) : get().campaigns })
      },
      cancelPledge(id) {
        get().setPledgeStatus(id, 'estornado')
      },
      removePledge(id) {
        const target = get().pledges.find((p) => p.id === id)
        const pledges = get().pledges.filter((p) => p.id !== id)
        set({
          pledges,
          campaigns: target ? syncClaimed(get().campaigns, pledges, target.campaignId) : get().campaigns,
        })
      },

      // ---- Novidades ----
      addUpdate(data) {
        const update: Update = {
          id: nextId(get().updates),
          campaignId: data.campaignId,
          title: data.title,
          body: data.body,
          at: data.scheduledAt ?? new Date().toISOString(),
          publicPost: data.publicPost,
          scheduledAt: data.scheduledAt,
        }
        set({ updates: [...get().updates, update] })
        return update
      },
      editUpdate(id, patch) {
        set({ updates: get().updates.map((u) => (u.id === id ? { ...u, ...patch } : u)) })
      },
      removeUpdate(id) {
        set({ updates: get().updates.filter((u) => u.id !== id) })
      },
      publishUpdate(id) {
        const now = new Date().toISOString()
        set({ updates: get().updates.map((u) => (u.id === id ? { ...u, at: now, scheduledAt: null } : u)) })
      },

      // ---- Prestação de contas ----
      addExpense(data) {
        const expense: Expense = { ...data, id: nextId(get().expenses) }
        set({ expenses: [...get().expenses, expense] })
        return expense
      },
      editExpense(id, patch) {
        set({ expenses: get().expenses.map((e) => (e.id === id ? { ...e, ...patch } : e)) })
      },
      removeExpense(id) {
        set({ expenses: get().expenses.filter((e) => e.id !== id) })
      },

      updateProfile(patch) {
        set({ profile: { ...get().profile, ...patch } })
      },
      reset() {
        set({ ...seed() })
      },
    }),
    { name: 'cf-data', version: 1 }
  )
)

export const EXPENSE_CATEGORIES: ExpenseCategory[] = [
  'producao',
  'material',
  'logistica',
  'equipe',
  'taxas',
  'comunicacao',
]
