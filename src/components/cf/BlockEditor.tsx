import { useTranslation } from 'react-i18next'
import IconBase from '@/components/ui/IconBase'
import type { Block, BlockType } from '@/data/types'

interface Props {
  blocks: Block[]
  onChange: (index: number, block: Block) => void
  onAdd: (block: Block) => void
  onRemove: (index: number) => void
  onMove: (index: number, direction: -1 | 1) => void
}

const TYPES: { type: BlockType; icon: string }[] = [
  { type: 'paragraph', icon: 'file-text' },
  { type: 'heading', icon: 'list' },
  { type: 'list', icon: 'list' },
  { type: 'quote', icon: 'quote' },
  { type: 'image', icon: 'image' },
  { type: 'video', icon: 'video' },
]

/** Bloco vazio do tipo pedido, já com os campos que aquele tipo usa. */
export function emptyBlock(type: BlockType): Block {
  switch (type) {
    case 'list':
      return { type, items: [''] }
    case 'image':
    case 'video':
      return { type, seed: 'novo-bloco', caption: '' }
    default:
      return { type, text: '' }
  }
}

const control =
  'focus-ring w-full rounded-lg border border-themed bg-transparent px-3 py-2 text-sm text-body placeholder:text-muted'

/** Editor da história em blocos: tipo, conteúdo e ordem de cada bloco. */
export default function BlockEditor({ blocks, onChange, onAdd, onRemove, onMove }: Props) {
  const { t } = useTranslation()

  return (
    <div className="space-y-4">
      {blocks.map((block, index) => (
        <div key={index} className="rounded-xl border border-themed p-4">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <select
              value={block.type}
              onChange={(e) => onChange(index, emptyBlock(e.target.value as BlockType))}
              className="focus-ring h-8 rounded-lg border border-themed bg-transparent px-2 text-xs font-medium text-body"
            >
              {TYPES.map((tp) => (
                <option key={tp.type} value={tp.type}>
                  {t(`blocks.${tp.type}`)}
                </option>
              ))}
            </select>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => onMove(index, -1)}
                disabled={index === 0}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-muted transition hover:text-heading disabled:opacity-30"
                aria-label={t('editor.moveUp')}
              >
                <IconBase name="arrow-up" size={15} />
              </button>
              <button
                type="button"
                onClick={() => onMove(index, 1)}
                disabled={index === blocks.length - 1}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-muted transition hover:text-heading disabled:opacity-30"
                aria-label={t('editor.moveDown')}
              >
                <IconBase name="arrow-down" size={15} />
              </button>
              <button
                type="button"
                onClick={() => onRemove(index)}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-muted transition hover:text-error-500"
                aria-label={t('common.remove')}
              >
                <IconBase name="trash" size={15} />
              </button>
            </div>
          </div>

          {block.type === 'list' ? (
            <div className="space-y-2">
              {(block.items ?? []).map((item, j) => (
                <div key={j} className="flex gap-2">
                  <input
                    value={item}
                    onChange={(e) => {
                      const items = [...(block.items ?? [])]
                      items[j] = e.target.value
                      onChange(index, { ...block, items })
                    }}
                    className={control}
                    placeholder={t('editor.listItem')}
                  />
                  <button
                    type="button"
                    onClick={() => onChange(index, { ...block, items: (block.items ?? []).filter((_, k) => k !== j) })}
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-themed text-muted transition hover:text-error-500"
                    aria-label={t('common.remove')}
                  >
                    <IconBase name="x" size={15} />
                  </button>
                </div>
              ))}
              <button
                type="button"
                onClick={() => onChange(index, { ...block, items: [...(block.items ?? []), ''] })}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-themed px-3 text-xs font-medium text-body"
              >
                <IconBase name="plus" size={13} />
                {t('editor.addListItem')}
              </button>
            </div>
          ) : block.type === 'image' || block.type === 'video' ? (
            <div className="grid gap-2 sm:grid-cols-2">
              <label className="min-w-0 space-y-1">
                <span className="text-xs text-muted">{t('editor.imageSeed')}</span>
                <input
                  value={block.seed ?? ''}
                  onChange={(e) => onChange(index, { ...block, seed: e.target.value })}
                  className={control}
                  placeholder="horta-canteiros"
                />
              </label>
              <label className="min-w-0 space-y-1">
                <span className="text-xs text-muted">{t('editor.caption')}</span>
                <input
                  value={block.caption ?? ''}
                  onChange={(e) => onChange(index, { ...block, caption: e.target.value })}
                  className={control}
                  placeholder={t('editor.placeholderCaption')}
                />
              </label>
            </div>
          ) : block.type === 'heading' ? (
            <input
              value={block.text ?? ''}
              onChange={(e) => onChange(index, { ...block, text: e.target.value })}
              className={`${control} font-semibold`}
              placeholder={t('editor.placeholderHeading')}
            />
          ) : (
            <textarea
              value={block.text ?? ''}
              onChange={(e) => onChange(index, { ...block, text: e.target.value })}
              rows={block.type === 'quote' ? 2 : 4}
              className={control}
              placeholder={block.type === 'quote' ? t('editor.placeholderQuote') : t('editor.placeholderParagraph')}
            />
          )}
        </div>
      ))}

      <div className="flex flex-wrap gap-2 border-t border-themed pt-4">
        <span className="self-center text-xs tracking-wider text-muted uppercase">{t('editor.addBlock')}</span>
        {TYPES.map((tp) => (
          <button
            key={tp.type}
            type="button"
            onClick={() => onAdd(emptyBlock(tp.type))}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-themed px-3 text-xs font-medium text-body transition hover:bg-gray-50 dark:hover:bg-gray-800"
          >
            <IconBase name={tp.icon} size={14} />
            {t(`blocks.${tp.type}`)}
          </button>
        ))}
      </div>
    </div>
  )
}
