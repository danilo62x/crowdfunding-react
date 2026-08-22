/**
 * Domínio da Vaquinha.
 *
 * Regra de ouro deste template: **nada de valor arrecadado, número de
 * apoiadores ou percentual de meta gravado na campanha**. Tudo isso é derivado
 * dos apoios confirmados em `src/data/query.ts`. Assim, estornar ou recusar um
 * apoio tira o valor da conta na mesma hora, sem recarregar a página.
 */

export type CampaignStatus = 'rascunho' | 'analise' | 'no-ar' | 'encerrada'

/** Modelo de financiamento — muda o que acontece quando o prazo acaba. */
export type FundingModel = 'tudo-ou-nada' | 'flexivel'

export type PledgeStatus = 'confirmado' | 'pendente' | 'recusado' | 'estornado'

export type BlockType = 'paragraph' | 'heading' | 'quote' | 'list' | 'image' | 'video'

/** Bloco da história da campanha — o mesmo objeto é editado no app e lido no site. */
export interface Block {
  type: BlockType
  /** paragraph / heading / quote */
  text?: string
  /** list */
  items?: string[]
  /** image / video — semente determinística da imagem */
  seed?: string
  /** image / video — legenda */
  caption?: string
}

/** Faixa de apoio. `stock` nulo = sem limite; `claimed` conta os apoios já feitos. */
export interface Reward {
  id: number
  campaignId: number
  title: string
  description: string
  minAmount: number
  items: string[]
  stock: number | null
  claimed: number
  /** Mês/ano previsto de entrega (ISO). */
  deliveryAt: string
  /** Quando verdadeiro, o apoio exige endereço de entrega. */
  physical: boolean
}

export interface Campaign {
  id: number
  slug: string
  title: string
  tagline: string
  coverSeed: string
  categoryId: number
  creatorId: number
  blocks: Block[]
  goal: number
  model: FundingModel
  status: CampaignStatus
  launchedAt: string
  deadlineAt: string
  rewards: Reward[]
}

export interface Pledge {
  id: number
  campaignId: number
  rewardId: number | null
  backerId: number
  amount: number
  at: string
  status: PledgeStatus
  /** Some da lista pública, mas o criador continua vendo o nome. */
  anonymous: boolean
  address: string | null
  note: string
}

export interface Backer {
  id: number
  name: string
  avatar: string
  email: string
  since: string
  /** Apoios do histórico do apoiador na plataforma inteira. */
  pledgeCount: number
}

export interface Update {
  id: number
  campaignId: number
  title: string
  body: string
  at: string
  /** Falso = novidade só para quem apoiou. */
  publicPost: boolean
  scheduledAt: string | null
}

/** Uma linha da prestação de contas. `category` é a rubrica. */
export interface Expense {
  id: number
  campaignId: number
  label: string
  amount: number
  category: ExpenseCategory
  at: string
  note: string
}

export type ExpenseCategory = 'producao' | 'material' | 'logistica' | 'equipe' | 'taxas' | 'comunicacao'

export interface Category {
  id: number
  slug: string
  name: string
  icon: string
  color: string
}

/** Criador da campanha (perfil público). */
export interface Creator {
  id: number
  name: string
  bio: string
  avatar: string
  city: string
  campaignCount: number
}

/** Ponto da série de arrecadação por dia. */
export interface SeriesPoint {
  date: string
  amount: number
  count: number
}

/** Resultado de uma campanha já encerrada. */
export type Outcome = 'sucesso' | 'parcial' | 'falhou'
