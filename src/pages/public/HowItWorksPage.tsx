import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { usePageTitle } from '@/hooks/usePageTitle'
import IconBase from '@/components/ui/IconBase'

const STEPS = [1, 2, 3, 4, 5]
const FAQS = [1, 2, 3, 4, 5, 6]

export default function HowItWorksPage() {
  const { t } = useTranslation()
  usePageTitle(t('how.title'))
  const [open, setOpen] = useState<number | null>(1)

  const models = [
    {
      key: 'tudo-ou-nada' as const,
      icon: 'target',
      accent: 'text-brand-500',
      wrap: 'border-brand-200 dark:border-brand-500/30',
      bullets: [t('how.allBullet1'), t('how.allBullet2'), t('how.allBullet3')],
    },
    {
      key: 'flexivel' as const,
      icon: 'hourglass',
      accent: 'text-warning-500',
      wrap: 'border-warning-200 dark:border-warning-500/30',
      bullets: [t('how.flexBullet1'), t('how.flexBullet2'), t('how.flexBullet3')],
    },
  ]

  const fees = [
    { title: t('how.feePlatform'), desc: t('how.feePlatformDesc'), icon: 'layers' },
    { title: t('how.feePayment'), desc: t('how.feePaymentDesc'), icon: 'credit-card' },
    { title: t('how.feeTotal'), desc: t('how.feeTotalDesc'), icon: 'percent' },
  ]

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
      <header className="max-w-3xl">
        <h1 className="text-title-sm font-bold text-heading sm:text-title-md">{t('how.title')}</h1>
        <p className="mt-4 text-base leading-relaxed text-muted">{t('how.subtitle')}</p>
      </header>

      {/* Modelos */}
      <section className="mt-12">
        <h2 className="text-title-sm font-bold text-heading">{t('how.modelsTitle')}</h2>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted">{t('how.modelsIntro')}</p>
        <div className="mt-6 grid gap-6 md:grid-cols-2">
          {models.map((model) => (
            <article key={model.key} className={`surface-card min-w-0 rounded-2xl border-2 p-6 ${model.wrap}`}>
              <span className={`flex h-12 w-12 items-center justify-center rounded-xl border border-themed ${model.accent}`}>
                <IconBase name={model.icon} size={22} />
              </span>
              <h3 className="mt-4 text-lg font-bold text-heading">{t(`model.${model.key}`)}</h3>
              <p className="mt-1 text-sm font-medium text-muted">{t(`modelShort.${model.key}`)}</p>
              <p className="mt-3 text-sm leading-relaxed text-body">{t(`modelDesc.${model.key}`)}</p>
              <ul className="mt-4 space-y-2">
                {model.bullets.map((bullet) => (
                  <li key={bullet} className="flex min-w-0 gap-2 text-sm text-body">
                    <IconBase name="check" size={16} className={`mt-0.5 shrink-0 ${model.accent}`} />
                    <span className="min-w-0">{bullet}</span>
                  </li>
                ))}
              </ul>
            </article>
          ))}
        </div>
      </section>

      {/* Taxas */}
      <section className="mt-14">
        <h2 className="text-title-sm font-bold text-heading">{t('how.feesTitle')}</h2>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted">{t('how.feesDesc')}</p>
        <div className="mt-6 grid gap-4 sm:grid-cols-3">
          {fees.map((fee) => (
            <div key={fee.title} className="surface-card min-w-0 rounded-2xl border p-5">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-500 dark:bg-brand-500/15">
                <IconBase name={fee.icon} size={18} />
              </span>
              <p className="mt-3 font-semibold text-heading">{fee.title}</p>
              <p className="mt-1 text-sm leading-relaxed text-muted">{fee.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Linha do tempo */}
      <section className="mt-14">
        <h2 className="text-title-sm font-bold text-heading">{t('how.timelineTitle')}</h2>
        <ol className="mt-6 space-y-6 border-l border-themed pl-6">
          {STEPS.map((n) => (
            <li key={n} className="relative min-w-0">
              <span className="absolute top-1 -left-[31px] flex h-3 w-3 rounded-full border-2 border-brand-500 bg-[color:var(--tx-body-bg)]" />
              <p className="text-xs font-semibold tracking-wider text-brand-500 uppercase">
                {String(n).padStart(2, '0')}
              </p>
              <h3 className="mt-1 font-semibold text-heading">{t(`how.step${n}Title`)}</h3>
              <p className="mt-1 text-sm leading-relaxed text-muted">{t(`how.step${n}Desc`)}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* FAQ */}
      <section className="mt-14">
        <h2 className="text-title-sm font-bold text-heading">{t('how.faqTitle')}</h2>
        <ul className="mt-6 divide-y divide-[color:var(--tx-border)] border-y border-themed">
          {FAQS.map((n) => (
            <li key={n}>
              <button
                type="button"
                onClick={() => setOpen(open === n ? null : n)}
                aria-expanded={open === n}
                className="flex w-full items-center justify-between gap-3 py-4 text-left"
              >
                <span className="min-w-0 font-medium text-heading">{t(`how.faq${n}Q`)}</span>
                <IconBase
                  name="chevron-down"
                  size={18}
                  className={`shrink-0 text-muted transition ${open === n ? 'rotate-180' : ''}`}
                />
              </button>
              {open === n && <p className="pb-5 text-sm leading-relaxed text-muted">{t(`how.faq${n}A`)}</p>}
            </li>
          ))}
        </ul>
      </section>

      {/* CTA */}
      <section className="mt-14 overflow-hidden rounded-2xl bg-brand-500 p-8 text-white sm:p-10">
        <h2 className="text-title-sm font-bold">{t('how.ctaTitle')}</h2>
        <p className="mt-3 max-w-xl text-sm leading-relaxed text-white/85">{t('how.ctaDesc')}</p>
        <Link
          to="/registro"
          className="mt-6 inline-flex h-12 items-center gap-2 rounded-lg bg-white px-6 text-sm font-semibold text-brand-600 transition hover:bg-brand-50"
        >
          <IconBase name="rocket" size={18} />
          {t('how.ctaButton')}
        </Link>
      </section>
    </div>
  )
}
