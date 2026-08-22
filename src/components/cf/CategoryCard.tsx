import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import IconBase from '@/components/ui/IconBase'
import { formatMoney } from '@/lib/format'
import { categoryStats } from '@/data/query'
import type { Campaign, Category, Pledge } from '@/data/types'

interface Props {
  category: Category
  campaigns: Campaign[]
  pledges: Pledge[]
}

export default function CategoryCard({ category, campaigns, pledges }: Props) {
  const { t, i18n } = useTranslation()
  const stats = categoryStats(campaigns, pledges, category.id)

  return (
    <Link
      to={`/categoria/${category.slug}`}
      className="surface-card group flex min-w-0 flex-col rounded-2xl border p-5 transition hover:shadow-theme-md"
    >
      <span
        className="flex h-12 w-12 items-center justify-center rounded-xl"
        style={{ backgroundColor: `${category.color}1a`, color: category.color }}
      >
        <IconBase name={category.icon} size={22} />
      </span>
      <h3 className="mt-4 min-w-0 font-semibold text-heading transition group-hover:text-brand-500">
        {category.name}
      </h3>
      <p className="mt-1 text-xs text-muted">{t('category.statCampaigns', { count: stats.campaigns })}</p>
      <p className="mt-3 text-sm font-bold text-heading">{formatMoney(stats.raised, i18n.language)}</p>
      <p className="text-xs text-muted">{t('category.statRaised')}</p>
    </Link>
  )
}
