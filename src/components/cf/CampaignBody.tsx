import IconBase from '@/components/ui/IconBase'
import { cfImage } from '@/data/mock'
import type { Block } from '@/data/types'

interface Props {
  blocks: Block[]
  /** Tipografia menor, usada na prévia do editor. */
  compact?: boolean
}

/**
 * Renderiza a história da campanha a partir dos blocos. É o MESMO componente
 * usado na página pública e na prévia do editor — o que se vê é o que sai.
 */
export default function CampaignBody({ blocks, compact = false }: Props) {
  const text = compact ? 'text-sm leading-relaxed' : 'text-base leading-relaxed'

  return (
    <div className={compact ? 'space-y-4' : 'space-y-6'}>
      {blocks.map((block, i) => {
        switch (block.type) {
          case 'heading':
            return (
              <h2 key={i} className={`min-w-0 pt-1 font-bold text-heading ${compact ? 'text-lg' : 'text-xl sm:text-2xl'}`}>
                {block.text}
              </h2>
            )

          case 'quote':
            return (
              <blockquote
                key={i}
                className={`min-w-0 border-l-4 border-brand-500 py-1 pl-5 text-heading italic ${
                  compact ? 'text-sm' : 'text-lg leading-relaxed'
                }`}
              >
                {block.text}
              </blockquote>
            )

          case 'list':
            return (
              <ul key={i} className="space-y-2 pl-5">
                {(block.items ?? []).map((item, j) => (
                  <li key={j} className={`min-w-0 list-disc text-body marker:text-brand-500 ${text}`}>
                    {item}
                  </li>
                ))}
              </ul>
            )

          case 'image':
            return (
              <figure key={i} className="overflow-hidden rounded-xl border border-themed">
                <img
                  src={cfImage(block.seed ?? `bloco-${i}`, 1200, 700)}
                  alt={block.caption ?? ''}
                  loading="lazy"
                  className="aspect-[12/7] w-full object-cover"
                />
                {block.caption && (
                  <figcaption className="border-t border-themed px-4 py-2 text-xs text-muted">
                    {block.caption}
                  </figcaption>
                )}
              </figure>
            )

          case 'video':
            return (
              <figure key={i} className="overflow-hidden rounded-xl border border-themed">
                <div className="relative">
                  <img
                    src={cfImage(block.seed ?? `video-${i}`, 1200, 700)}
                    alt={block.caption ?? ''}
                    loading="lazy"
                    className="aspect-[12/7] w-full object-cover"
                  />
                  <span className="absolute inset-0 flex items-center justify-center bg-gray-900/35">
                    <span className="flex h-14 w-14 items-center justify-center rounded-full bg-white/90 text-brand-600 shadow-theme-lg">
                      <IconBase name="video" size={24} />
                    </span>
                  </span>
                </div>
                {block.caption && (
                  <figcaption className="border-t border-themed px-4 py-2 text-xs text-muted">
                    {block.caption}
                  </figcaption>
                )}
              </figure>
            )

          default:
            return (
              <p key={i} className={`min-w-0 text-body ${text}`}>
                {block.text}
              </p>
            )
        }
      })}
    </div>
  )
}
