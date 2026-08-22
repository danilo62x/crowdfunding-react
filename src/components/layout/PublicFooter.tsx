import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import IconBase from '@/components/ui/IconBase'
import { CATEGORIES } from '@/data/mock'

export default function PublicFooter() {
  const { t } = useTranslation()
  const year = new Date().getFullYear()

  return (
    <footer className="surface-card border-t border-themed">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="flex flex-col items-start justify-between gap-8 lg:flex-row">
          <div className="max-w-sm min-w-0">
            <Link to="/" className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-500 text-white">
                <IconBase name="heart" size={18} />
              </span>
              <span className="text-lg font-bold text-heading">{t('brand')}</span>
            </Link>
            <p className="mt-4 text-sm text-muted">{t('footer.tagline')}</p>
          </div>
          <div className="flex min-w-0 flex-wrap gap-x-10 gap-y-2 text-sm">
            <Link to="/campanhas" className="text-muted transition hover:text-brand-600">
              {t('footer.discover')}
            </Link>
            {CATEGORIES.slice(0, 4).map((category) => (
              <Link
                key={category.id}
                to={`/categoria/${category.slug}`}
                className="text-muted transition hover:text-brand-600"
              >
                {category.name}
              </Link>
            ))}
            <Link to="/como-funciona" className="text-muted transition hover:text-brand-600">
              {t('footer.howItWorks')}
            </Link>
          </div>
        </div>
        <div className="mt-10 flex flex-col items-center justify-between gap-4 border-t border-themed pt-6 sm:flex-row">
          <p className="text-xs text-muted">
            © {year} {t('brand')}. {t('footer.rights')}
          </p>
          <div className="flex items-center gap-4 text-xs text-muted">
            <a href="#" className="hover:text-brand-500">
              {t('footer.terms')}
            </a>
            <a href="#" className="hover:text-brand-500">
              {t('footer.privacy')}
            </a>
            <a href="#" className="hover:text-brand-500">
              {t('footer.help')}
            </a>
          </div>
        </div>
      </div>
    </footer>
  )
}
