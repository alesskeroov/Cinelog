import { ArrowDown, ArrowUp, X } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import type { TitleRefDto } from '@/api/types'
import { Poster } from '@/components/Poster'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'

export type EditorRow = { title: TitleRefDto; note: string }

export const NOTE_MAX = 500

type Props = {
  row: EditorRow
  index: number
  count: number
  onMove: (from: number, to: number) => void
  onRemove: (index: number) => void
  onNote: (index: number, note: string) => void
}

/** Redaktorda bir film: sıra nömrəsi, plakat, ad, qeyd, yuxarı/aşağı/çıxar. */
export function ListEditorRow({ row, index, count, onMove, onRemove, onNote }: Props) {
  const { t } = useTranslation()
  return (
    <li className="flex gap-3 border-b border-border py-3 last:border-b-0">
      <span className="w-6 shrink-0 pt-1 text-right text-sm text-muted-foreground tabular-nums">{index + 1}</span>
      <Poster path={row.title.posterPath} name={row.title.name} className="w-12 shrink-0 rounded" />
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <p className="text-sm font-medium">
          {row.title.name}{row.title.releaseYear && <span className="ml-1.5 text-muted-foreground">{row.title.releaseYear}</span>}
        </p>
        <Textarea value={row.note} onChange={e => onNote(index, e.target.value)} maxLength={NOTE_MAX} rows={2}
          placeholder={t('lists.editor.notePlaceholder')} aria-label={`${t('lists.editor.notePlaceholder')}: ${row.title.name}`}
          className="min-h-0 resize-y text-sm" />
      </div>
      <div className="flex shrink-0 flex-col gap-1">
        <Button type="button" variant="ghost" size="icon" aria-label={t('lists.editor.moveUp')}
          disabled={index === 0} onClick={() => onMove(index, index - 1)}><ArrowUp /></Button>
        <Button type="button" variant="ghost" size="icon" aria-label={t('lists.editor.moveDown')}
          disabled={index === count - 1} onClick={() => onMove(index, index + 1)}><ArrowDown /></Button>
        <Button type="button" variant="ghost" size="icon" aria-label={t('lists.editor.remove')}
          onClick={() => onRemove(index)}><X /></Button>
      </div>
    </li>
  )
}
