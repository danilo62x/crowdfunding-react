import type {
  Backer,
  Campaign,
  CampaignStatus,
  Category,
  Creator,
  Expense,
  ExpenseCategory,
  Outcome,
  Pledge,
  Reward,
  SeriesPoint,
  Update,
} from './types'

export const MS_DAY = 86_400_000

/** Valor mínimo de um apoio sem recompensa. */
export const MIN_FREE_AMOUNT = 10

/** Percentual a partir do qual a campanha entra em "quase lá". */
export const ALMOST_THERE = 80

/** Janela usada no cálculo de "em alta". */
export const TRENDING_WINDOW_HOURS = 48

// ---------------------------------------------------------------------------
// Apoios — a base de tudo que é derivado
// ---------------------------------------------------------------------------

/** Só o apoio confirmado entra no arrecadado. Recusado e estornado saem na hora. */
export function isCounted(pledge: Pledge): boolean {
  return pledge.status === 'confirmado'
}

/** Confirmado ou pendente segura a vaga da recompensa. */
export function holdsStock(pledge: Pledge): boolean {
  return pledge.status === 'confirmado' || pledge.status === 'pendente'
}

export function pledgesOf(pledges: Pledge[], campaignId: number): Pledge[] {
  return pledges.filter((p) => p.campaignId === campaignId)
}

/** Arrecadado = soma dos apoios confirmados. Nunca é um campo da campanha. */
export function raisedOf(pledges: Pledge[], campaignId: number): number {
  return pledges.reduce((sum, p) => (p.campaignId === campaignId && isCounted(p) ? sum + p.amount : sum), 0)
}

/** Número de apoiadores distintos com apoio confirmado. */
export function backerCountOf(pledges: Pledge[], campaignId: number): number {
  const ids = new Set<number>()
  for (const p of pledges) if (p.campaignId === campaignId && isCounted(p)) ids.add(p.backerId)
  return ids.size
}

/** Percentual da meta, sem teto — pode passar de 100. */
export function progressOf(raised: number, goal: number): number {
  if (goal <= 0) return 0
  return (raised / goal) * 100
}

/** Percentual limitado a 100, para a largura da barra. */
export function barWidth(raised: number, goal: number): number {
  return Math.max(0, Math.min(100, progressOf(raised, goal)))
}

// ---------------------------------------------------------------------------
// Prazo e situação
// ---------------------------------------------------------------------------

export function msLeft(deadlineAt: string, now = Date.now()): number {
  return new Date(deadlineAt).getTime() - now
}

/** Dias inteiros restantes, nunca negativo. */
export function daysLeftOf(deadlineAt: string, now = Date.now()): number {
  return Math.max(0, Math.ceil(msLeft(deadlineAt, now) / MS_DAY))
}

/** Horas restantes — usado quando falta menos de um dia. */
export function hoursLeftOf(deadlineAt: string, now = Date.now()): number {
  return Math.max(0, Math.ceil(msLeft(deadlineAt, now) / 3_600_000))
}

export function isExpired(deadlineAt: string, now = Date.now()): boolean {
  return msLeft(deadlineAt, now) <= 0
}

/**
 * Situação de verdade da campanha. Uma campanha "no ar" cujo prazo já venceu
 * aparece como encerrada na mesma hora, sem precisar recarregar nem gravar nada.
 */
export function effectiveStatus(campaign: Campaign, now = Date.now()): CampaignStatus {
  if (campaign.status === 'no-ar' && isExpired(campaign.deadlineAt, now)) return 'encerrada'
  return campaign.status
}

export function isLive(campaign: Campaign, now = Date.now()): boolean {
  return effectiveStatus(campaign, now) === 'no-ar'
}

/**
 * Resultado de uma campanha encerrada:
 * - `sucesso` — bateu a meta, o dinheiro é liberado;
 * - `parcial` — flexível abaixo da meta, fica com o que arrecadou;
 * - `falhou`  — tudo-ou-nada abaixo da meta, os apoios seriam estornados.
 */
export function outcomeOf(campaign: Campaign, raised: number, now = Date.now()): Outcome | null {
  if (effectiveStatus(campaign, now) !== 'encerrada') return null
  if (raised >= campaign.goal) return 'sucesso'
  return campaign.model === 'flexivel' ? 'parcial' : 'falhou'
}

/** O que a campanha de fato recebe. No tudo-ou-nada sem meta, nada. */
export function settledAmount(campaign: Campaign, raised: number, now = Date.now()): number {
  return outcomeOf(campaign, raised, now) === 'falhou' ? 0 : raised
}

/** Quanto falta para a meta (zero quando já bateu). */
export function missingToGoal(raised: number, goal: number): number {
  return Math.max(0, goal - raised)
}

// ---------------------------------------------------------------------------
// Estoque das recompensas
// ---------------------------------------------------------------------------

/** Vagas já tomadas — derivado dos apoios, não do campo gravado. */
export function claimedOf(reward: Reward, pledges: Pledge[]): number {
  return pledges.reduce((n, p) => (p.rewardId === reward.id && holdsStock(p) ? n + 1 : n), 0)
}

/** Vagas restantes. `null` = faixa sem limite. */
export function remainingOf(reward: Reward, pledges: Pledge[]): number | null {
  if (reward.stock === null) return null
  return Math.max(0, reward.stock - claimedOf(reward, pledges))
}

export function isSoldOut(reward: Reward, pledges: Pledge[]): boolean {
  const left = remainingOf(reward, pledges)
  return left !== null && left <= 0
}

/** Faixa apertada — mostra o aviso de "últimas unidades". */
export function isLowStock(reward: Reward, pledges: Pledge[]): boolean {
  const left = remainingOf(reward, pledges)
  return left !== null && left > 0 && left <= 5
}

// ---------------------------------------------------------------------------
// Em alta e quase lá
// ---------------------------------------------------------------------------

export function raisedSince(pledges: Pledge[], campaignId: number, sinceMs: number): number {
  return pledges.reduce(
    (sum, p) =>
      p.campaignId === campaignId && isCounted(p) && new Date(p.at).getTime() >= sinceMs ? sum + p.amount : sum,
    0
  )
}

/**
 * "Em alta" é calculado, não é um campo: arrecadado nas últimas 48 horas
 * dividido pelos dias que a campanha está no ar.
 */
export function trendingScore(campaign: Campaign, pledges: Pledge[], now = Date.now()): number {
  if (!isLive(campaign, now)) return 0
  const window = now - TRENDING_WINDOW_HOURS * 3_600_000
  const recent = raisedSince(pledges, campaign.id, window)
  const daysLive = Math.max(1, (now - new Date(campaign.launchedAt).getTime()) / MS_DAY)
  return recent / daysLive
}

/** Acima de 80% da meta e ainda no ar. */
export function isAlmostThere(campaign: Campaign, pledges: Pledge[], now = Date.now()): boolean {
  if (!isLive(campaign, now)) return false
  return progressOf(raisedOf(pledges, campaign.id), campaign.goal) >= ALMOST_THERE
}

export function trendingCampaigns(campaigns: Campaign[], pledges: Pledge[], limit = 4, now = Date.now()): Campaign[] {
  return campaigns
    .filter((c) => isLive(c, now))
    .map((c) => ({ c, score: trendingScore(c, pledges, now) }))
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((x) => x.c)
}

export function almostThereCampaigns(campaigns: Campaign[], pledges: Pledge[], now = Date.now()): Campaign[] {
  return campaigns
    .filter((c) => isAlmostThere(c, pledges, now))
    .sort(
      (a, b) =>
        progressOf(raisedOf(pledges, b.id), b.goal) - progressOf(raisedOf(pledges, a.id), a.goal)
    )
}

// ---------------------------------------------------------------------------
// Séries e rankings
// ---------------------------------------------------------------------------

const dayKey = (iso: string) => iso.slice(0, 10)

/** Arrecadação por dia nos últimos `days` dias. */
export function dailySeries(pledges: Pledge[], campaignId: number, days = 30, now = Date.now()): SeriesPoint[] {
  const buckets = new Map<string, SeriesPoint>()
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(now - i * MS_DAY)
    const key = d.toISOString().slice(0, 10)
    buckets.set(key, { date: key, amount: 0, count: 0 })
  }
  for (const p of pledges) {
    if (p.campaignId !== campaignId || !isCounted(p)) continue
    const bucket = buckets.get(dayKey(p.at))
    if (!bucket) continue
    bucket.amount += p.amount
    bucket.count += 1
  }
  return [...buckets.values()]
}

/** Faixas mais escolhidas, da mais popular para a menos. */
export function topRewards(campaign: Campaign, pledges: Pledge[]) {
  return campaign.rewards
    .map((reward) => {
      const rows = pledges.filter((p) => p.rewardId === reward.id && isCounted(p))
      return {
        reward,
        count: rows.length,
        amount: rows.reduce((sum, p) => sum + p.amount, 0),
      }
    })
    .sort((a, b) => b.count - a.count || b.amount - a.amount)
}

export function recentPledges(pledges: Pledge[], campaignId: number, limit = 8): Pledge[] {
  return pledges
    .filter((p) => p.campaignId === campaignId && isCounted(p))
    .sort((a, b) => (a.at < b.at ? 1 : -1))
    .slice(0, limit)
}

// ---------------------------------------------------------------------------
// Prestação de contas
// ---------------------------------------------------------------------------

export interface ExpenseGroup {
  category: ExpenseCategory
  amount: number
  /** Fatia da despesa dentro do total gasto. */
  share: number
  count: number
}

export function expensesOf(expenses: Expense[], campaignId: number): Expense[] {
  return expenses.filter((e) => e.campaignId === campaignId)
}

export function expenseTotal(expenses: Expense[], campaignId: number): number {
  return expensesOf(expenses, campaignId).reduce((sum, e) => sum + e.amount, 0)
}

/** Soma as despesas por rubrica e devolve a fatia de cada uma. */
export function expenseByCategory(expenses: Expense[], campaignId: number): ExpenseGroup[] {
  const rows = expensesOf(expenses, campaignId)
  const total = rows.reduce((sum, e) => sum + e.amount, 0)
  const map = new Map<ExpenseCategory, ExpenseGroup>()
  for (const e of rows) {
    const current = map.get(e.category) ?? { category: e.category, amount: 0, share: 0, count: 0 }
    current.amount += e.amount
    current.count += 1
    map.set(e.category, current)
  }
  return [...map.values()]
    .map((g) => ({ ...g, share: total > 0 ? (g.amount / total) * 100 : 0 }))
    .sort((a, b) => b.amount - a.amount)
}

// ---------------------------------------------------------------------------
// Nomes, buscas e filtros
// ---------------------------------------------------------------------------

/**
 * Nome mostrado para um apoio. No site público o apoio anônimo vira
 * "Apoiador anônimo"; na área do criador (reveal) o nome aparece.
 */
export function backerLabel(pledge: Pledge, backers: Backer[], reveal: boolean, anonLabel: string): string {
  if (pledge.anonymous && !reveal) return anonLabel
  return backers.find((b) => b.id === pledge.backerId)?.name ?? anonLabel
}

export function backerById(backers: Backer[], id: number): Backer | undefined {
  return backers.find((b) => b.id === id)
}

export function campaignBySlug(campaigns: Campaign[], slug: string): Campaign | undefined {
  return campaigns.find((c) => c.slug === slug)
}

export function categoryById(categories: Category[], id: number): Category | undefined {
  return categories.find((c) => c.id === id)
}

export function categoryBySlug(categories: Category[], slug: string): Category | undefined {
  return categories.find((c) => c.slug === slug)
}

export function creatorById(creators: Creator[], id: number): Creator | undefined {
  return creators.find((c) => c.id === id)
}

export function rewardById(campaigns: Campaign[], id: number | null): Reward | undefined {
  if (id === null) return undefined
  for (const c of campaigns) {
    const found = c.rewards.find((r) => r.id === id)
    if (found) return found
  }
  return undefined
}

export function updatesOf(updates: Update[], campaignId: number, onlyPublished = true, now = Date.now()): Update[] {
  return updates
    .filter((u) => u.campaignId === campaignId)
    .filter((u) => !onlyPublished || new Date(u.at).getTime() <= now)
    .sort((a, b) => (a.at < b.at ? 1 : -1))
}

export function slugify(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

export type CampaignSort = 'em-alta' | 'quase-la' | 'recentes' | 'encerrando'

export interface CampaignFilter {
  search?: string
  categoryId?: number | null
  status?: CampaignStatus | 'todas'
  /** Só campanhas no ar cujo prazo acaba em até N dias. */
  withinDays?: number | null
}

export function filterCampaigns(
  campaigns: Campaign[],
  filter: CampaignFilter,
  pledges: Pledge[],
  now = Date.now()
): Campaign[] {
  const term = (filter.search ?? '').trim().toLowerCase()
  return campaigns.filter((c) => {
    if (filter.categoryId != null && c.categoryId !== filter.categoryId) return false
    if (filter.status && filter.status !== 'todas' && effectiveStatus(c, now) !== filter.status) return false
    if (filter.withinDays != null) {
      if (!isLive(c, now)) return false
      if (daysLeftOf(c.deadlineAt, now) > filter.withinDays) return false
    }
    if (term) {
      const haystack = `${c.title} ${c.tagline}`.toLowerCase()
      if (!haystack.includes(term)) return false
    }
    return true
  })
}

export function sortCampaigns(
  campaigns: Campaign[],
  sort: CampaignSort,
  pledges: Pledge[],
  now = Date.now()
): Campaign[] {
  const list = [...campaigns]
  switch (sort) {
    case 'quase-la':
      return list.sort(
        (a, b) => progressOf(raisedOf(pledges, b.id), b.goal) - progressOf(raisedOf(pledges, a.id), a.goal)
      )
    case 'recentes':
      return list.sort((a, b) => (a.launchedAt < b.launchedAt ? 1 : -1))
    case 'encerrando':
      return list.sort((a, b) => {
        const aLive = isLive(a, now)
        const bLive = isLive(b, now)
        if (aLive !== bLive) return aLive ? -1 : 1
        return msLeft(a.deadlineAt, now) - msLeft(b.deadlineAt, now)
      })
    default:
      return list.sort((a, b) => trendingScore(b, pledges, now) - trendingScore(a, pledges, now))
  }
}

/** Resumo de uma categoria: campanhas, arrecadado e apoiadores. */
export function categoryStats(campaigns: Campaign[], pledges: Pledge[], categoryId: number) {
  const rows = campaigns.filter((c) => c.categoryId === categoryId && c.status !== 'rascunho' && c.status !== 'analise')
  const ids = new Set(rows.map((c) => c.id))
  const counted = pledges.filter((p) => ids.has(p.campaignId) && isCounted(p))
  const backers = new Set(counted.map((p) => p.backerId))
  return {
    campaigns: rows.length,
    raised: counted.reduce((sum, p) => sum + p.amount, 0),
    backers: backers.size,
    live: rows.filter((c) => isLive(c)).length,
  }
}

// ---------------------------------------------------------------------------
// Validação do apoio
// ---------------------------------------------------------------------------

export interface PledgeErrors {
  amount?: { key: string; params?: Record<string, unknown> }
  address?: { key: string }
  reward?: { key: string }
}

/**
 * Regras do apoio:
 * - o valor precisa alcançar o mínimo da faixa escolhida;
 * - apoio sem recompensa é permitido, com um mínimo simbólico;
 * - faixa esgotada não pode ser escolhida;
 * - **o endereço só é exigido quando a recompensa é física**.
 */
export function validatePledge(
  amount: number,
  reward: Reward | null,
  address: string,
  pledges: Pledge[]
): PledgeErrors {
  const errors: PledgeErrors = {}

  if (reward && isSoldOut(reward, pledges)) {
    errors.reward = { key: 'back.errors.soldOut' }
  }

  if (!Number.isFinite(amount) || amount <= 0) {
    errors.amount = { key: 'back.errors.amountRequired' }
  } else if (reward && amount < reward.minAmount) {
    errors.amount = { key: 'back.errors.belowMin', params: { min: reward.minAmount } }
  } else if (!reward && amount < MIN_FREE_AMOUNT) {
    errors.amount = { key: 'back.errors.belowFreeMin', params: { min: MIN_FREE_AMOUNT } }
  }

  if (reward?.physical && !address.trim()) {
    errors.address = { key: 'back.errors.addressRequired' }
  }

  return errors
}

export function hasErrors(errors: PledgeErrors): boolean {
  return Boolean(errors.amount || errors.address || errors.reward)
}
