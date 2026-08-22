import { useTranslation } from 'react-i18next'
import { relativeParts } from '@/lib/format'

interface Props {
  iso: string
  className?: string
  now?: number
}

/** Tempo relativo com plural correto em qualquer idioma. */
export default function TimeAgo({ iso, className, now }: Props) {
  const { t } = useTranslation()
  const { key, count } = relativeParts(iso, now)
  return <span className={className}>{count === 0 ? t('time.justNow') : t(key, { count })}</span>
}
