import { ArrowDown, ArrowUp, GripVertical, MoreHorizontal, Pencil, X } from 'lucide-react'
import { useState, type DragEvent } from 'react'
import { useTranslation } from 'react-i18next'
import type { TitleRefDto } from '@/api/types'
import { Poster } from '@/components/Poster'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Textarea } from '@/components/ui/textarea'
import { cn } from '@/lib/utils'

export type EditorRow = { title: TitleRefDto; note: string }

export const NOTE_MAX = 500

/** Sürüklə-burax: valideyn hansı sətrin sürükləndiyini saxlayır, burada yalnız hadisələr ötürülür. */
export type DragHandlers = {
  dragging: boolean
  over: boolean
  onDragStart: (e: DragEvent) => void
  onDragOver: (e: DragEvent) => void
  onDrop: (e: DragEvent) => void
  onDragEnd: () => void
}

type Props = {
  row: EditorRow
  index: number
  count: number
  drag: DragHandlers
  onMove: (from: number, to: number) => void
  onRemove: (index: number) => void
  onNote: (index: number, note: string) => void
}

/** Siyahı görünüşü: tutacaq, plakat, ad + il, sağda "Qeyd əlavə et", yuxarı/aşağı/çıxar. */
export function ListEditorRow({ row, index, count, drag, onMove, onRemove, onNote }: Props) {
  const { t } = useTranslation()
  const [noteOpen, setNoteOpen] = useState(row.note !== '')
  return (
    <li draggable onDragStart={drag.onDragStart} onDragOver={drag.onDragOver} onDrop={drag.onDrop} onDragEnd={drag.onDragEnd}
      className={cn('flex border-b border-border last:border-b-0', drag.dragging && 'opacity-40', drag.over && 'bg-accent/40')}>
      <span className="flex w-10 shrink-0 cursor-grab items-center justify-center border-r border-border bg-muted/30 text-muted-foreground active:cursor-grabbing"
        aria-hidden>
        <GripVertical className="size-4" />
      </span>
      <div className="flex min-w-0 flex-1 gap-3 p-3">
        <Poster path={row.title.posterPath} name={row.title.name} className="w-12 shrink-0 rounded" />
        <div className="flex min-w-0 flex-1 flex-col justify-center gap-2">
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
            <p className="min-w-0 font-serif text-lg font-bold">
              {row.title.name}
              {row.title.releaseYear && <span className="ml-2 font-sans text-base font-normal text-muted-foreground">{row.title.releaseYear}</span>}
            </p>
            <div className="flex shrink-0 items-center gap-1">
              {!noteOpen && (
                <button type="button" onClick={() => setNoteOpen(true)}
                  className="mr-2 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
                  <Pencil className="size-3.5" />{t('lists.editor.addNote')}
                </button>
              )}
              <Button type="button" variant="ghost" size="icon" className="size-8" aria-label={t('lists.editor.moveUp')}
                disabled={index === 0} onClick={() => onMove(index, index - 1)}><ArrowUp /></Button>
              <Button type="button" variant="ghost" size="icon" className="size-8" aria-label={t('lists.editor.moveDown')}
                disabled={index === count - 1} onClick={() => onMove(index, index + 1)}><ArrowDown /></Button>
              <Button type="button" variant="ghost" size="icon" className="size-8" aria-label={t('lists.editor.remove')}
                onClick={() => onRemove(index)}><X /></Button>
            </div>
          </div>
          {noteOpen && (
            <Textarea value={row.note} onChange={e => onNote(index, e.target.value)} maxLength={NOTE_MAX} rows={2} autoFocus={row.note === ''}
              onBlur={() => { if (!row.note.trim()) setNoteOpen(false) }}
              placeholder={t('lists.editor.notePlaceholder')} aria-label={`${t('lists.editor.notePlaceholder')}: ${row.title.name}`}
              className="min-h-0 resize-y text-sm" />
          )}
        </div>
      </div>
    </li>
  )
}

/** Şəbəkə görünüşü: plakat, altda "…" menyusu (yerini dəyiş, çıxar). */
export function ListEditorTile({ row, index, count, drag, onMove, onRemove }: Omit<Props, 'onNote'>) {
  const { t } = useTranslation()
  return (
    <li draggable onDragStart={drag.onDragStart} onDragOver={drag.onDragOver} onDrop={drag.onDrop} onDragEnd={drag.onDragEnd}
      title={row.title.releaseYear ? `${row.title.name} (${row.title.releaseYear})` : row.title.name}
      className={cn('flex w-28 cursor-grab flex-col gap-1 rounded-md bg-muted/40 p-1.5 active:cursor-grabbing',
        drag.dragging && 'opacity-40', drag.over && 'ring-2 ring-brand')}>
      <Poster path={row.title.posterPath} name={row.title.name} className="w-full rounded ring-1 ring-border" />
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button type="button" aria-label={`${t('lists.editor.options')}: ${row.title.name}`}
            className="ml-auto rounded px-1 text-muted-foreground hover:text-foreground">
            <MoreHorizontal className="size-4" />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem disabled={index === 0} onSelect={() => onMove(index, index - 1)}>{t('lists.editor.moveLeft')}</DropdownMenuItem>
          <DropdownMenuItem disabled={index === count - 1} onSelect={() => onMove(index, index + 1)}>{t('lists.editor.moveRight')}</DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem variant="destructive" onSelect={() => onRemove(index)}>{t('lists.editor.remove')}</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </li>
  )
}
