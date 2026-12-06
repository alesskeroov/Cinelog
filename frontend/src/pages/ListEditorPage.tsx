import { ChevronDown, ChevronsUpDown, LayoutGrid, List as ListIcon, RotateCw } from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate, useParams } from 'react-router'
import { useCreateList, useList, useUpdateList } from '@/api/lists'
import { errorMessage } from '@/api/problem'
import type { ListDetailsDto, TitleRefDto } from '@/api/types'
import { ConfirmDialog } from '@/components/ConfirmDialog'
import { ErrorState } from '@/components/ErrorState'
import { ListEditorRow, ListEditorTile, type DragHandlers, type EditorRow } from '@/components/lists/ListEditorRow'
import { TitlePicker } from '@/components/lists/TitlePicker'
import { Button } from '@/components/ui/button'
import { useTouchReorder } from '@/hooks/useTouchReorder'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { cn } from '@/lib/utils'
import { currentLanguage } from '@/i18n'

const NAME_MAX = 100
const DESCRIPTION_MAX = 1000
const MAX_ITEMS = 250

const SORTS = ['nameAsc', 'nameDesc', 'releaseNewest', 'releaseOldest', 'reverse'] as const
type Sort = (typeof SORTS)[number]

type Form = { name: string; description: string; isPublic: boolean; rows: EditorRow[]; version: number }

const emptyForm: Form = { name: '', description: '', isPublic: true, rows: [], version: 0 }

const fromList = (l: ListDetailsDto): Form => ({
  name: l.name, description: l.description ?? '', isPublic: l.isPublic, version: l.version,
  rows: l.items.map(i => ({ title: i.title, note: i.note ?? '' })),
})

/** /lists/new və /lists/:id/edit. Hər şey bir "Yadda saxla" ilə tək sorğuda göndərilir. */
export function ListEditorPage() {
  const { id } = useParams<{ id: string }>()
  return id ? <EditExisting id={id} /> : <Editor initial={emptyForm} />
}

function EditExisting({ id }: { id: string }) {
  const { t } = useTranslation()
  const list = useList(id)
  // Redaktor siyahının bir "şəklini" götürür. Arxa fonda yenilənən sorğu (şəbəkə qayıdanda, invalidasiya)
  // formanı sıfırlamamalıdır — yoxsa saxlanmamış dəyişikliklər səssizcə itər. Yalnız "Yenidən yüklə" yeniləyir.
  const [snapshot, setSnapshot] = useState<{ data: ListDetailsDto; round: number } | null>(null)
  if (list.data && snapshot?.data.id !== list.data.id)
    setSnapshot({ data: list.data, round: (snapshot?.round ?? 0) + 1 })   // render zamanı ilkin dəyər (effect lazım deyil)

  const reload = () => void list.refetch().then(r => {
    if (r.data) setSnapshot(prev => ({ data: r.data!, round: (prev?.round ?? 0) + 1 }))
  })

  if (list.isError && !snapshot) return <ErrorState message={errorMessage(list.error, t)} />
  if (!snapshot) return null
  if (!snapshot.data.isMine) return <ErrorState message={t('lists.notFound')} />
  return <Editor key={`${id}:${snapshot.round}`} id={id} initial={fromList(snapshot.data)} onReload={reload} />
}

function Editor({ id, initial, onReload }: { id?: string; initial: Form; onReload?: () => void }) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const create = useCreateList()
  const update = useUpdateList(id ?? '')
  const [form, setForm] = useState<Form>(initial)
  const [dirty, setDirty] = useState(false)
  const [nameError, setNameError] = useState(false)
  const [confirmLeave, setConfirmLeave] = useState(false)
  const [leaveTo, setLeaveTo] = useState<string | null>(null)
  const saving = create.isPending || update.isPending
  const error = create.error ?? update.error
  const conflict = update.error?.status === 409

  // Saxlanmamış dəyişiklik varsa, səhifəni bağlayanda/yeniləyəndə brauzer xəbərdarlıq edir
  useEffect(() => {
    if (!dirty) return
    const warn = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])

  // Tətbiq daxilindəki linklər (menyu və s.): BrowserRouter-də useBlocker yoxdur, ona görə klikləri
  // capture fazasında tuturuq — React Router-in Link-i defaultPrevented görüb keçidi etmir.
  useEffect(() => {
    if (!dirty) return
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
      const anchor = (e.target as Element | null)?.closest('a')
      if (!anchor || anchor.target === '_blank' || !anchor.href) return
      const url = new URL(anchor.href, window.location.href)
      if (url.origin !== window.location.origin) return
      e.preventDefault()
      e.stopPropagation()
      setLeaveTo(url.pathname + url.search + url.hash)
      setConfirmLeave(true)
    }
    document.addEventListener('click', onClick, true)
    return () => document.removeEventListener('click', onClick, true)
  }, [dirty])

  const change = (patch: Partial<Form>) => { setForm(f => ({ ...f, ...patch })); setDirty(true) }
  const setRows = (fn: (rows: EditorRow[]) => EditorRow[]) => { setForm(f => ({ ...f, rows: fn(f.rows) })); setDirty(true) }

  const move = (from: number, to: number) => setRows(rows => {
    const next = [...rows]
    const [row] = next.splice(from, 1)
    next.splice(to, 0, row)
    return next
  })
  const remove = (index: number) => setRows(rows => rows.filter((_, i) => i !== index))
  const note = (index: number, value: string) => setRows(rows => rows.map((r, i) => i === index ? { ...r, note: value } : r))
  const add = (title: TitleRefDto) => setRows(rows =>
    rows.some(r => r.title.id === title.id) || rows.length >= MAX_ITEMS ? rows : [...rows, { title, note: '' }])

  const [view, setView] = useState<'list' | 'grid'>('list')
  // Letterboxd kimi: sıralama bir dəfəlik əməliyyatdır — sətirlərin sırasını dəyişir, sonra əllə də dəyişmək olar
  const sortRows = (sort: Sort) => setRows(rows => {
    if (sort === 'reverse') return [...rows].reverse()
    const byName = (a: EditorRow, b: EditorRow) => a.title.name.localeCompare(b.title.name, currentLanguage())
    const byYear = (dir: 1 | -1) => (a: EditorRow, b: EditorRow) =>
      a.title.releaseYear == null ? 1 : b.title.releaseYear == null ? -1 : dir * (a.title.releaseYear - b.title.releaseYear)
    const cmp = { nameAsc: byName, nameDesc: (a: EditorRow, b: EditorRow) => byName(b, a),
      releaseNewest: byYear(-1), releaseOldest: byYear(1) }[sort]
    return [...rows].sort(cmp)
  })

  const back = () => navigate(id ? `/lists/${id}` : '/lists')
  const cancel = () => { setLeaveTo(null); if (dirty) setConfirmLeave(true); else back() }
  const leave = () => { setDirty(false); if (leaveTo) navigate(leaveTo); else back() }

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (!form.name.trim()) { setNameError(true); return }
    const body = {
      name: form.name, description: form.description || null, isPublic: form.isPublic,
      items: form.rows.map(r => ({ titleId: r.title.id, note: r.note || null })),
    }
    const done = (saved: ListDetailsDto) => { setDirty(false); navigate(`/lists/${saved.id}`) }
    if (id) update.mutate({ ...body, version: form.version }, { onSuccess: done })
    else create.mutate(body, { onSuccess: done })
  }

  // Sürüklə-burax: hansı sətir tutulub, hansının üstündəyik
  const [dragFrom, setDragFrom] = useState<number | null>(null)
  const [dragOver, setDragOver] = useState<number | null>(null)
  // Telefonda HTML5 drag işləmir — barmaqla sürükləmə ayrıca
  const touch = useTouchReorder({ group: 'list-editor', onMove: (from, to) => move(from, to) })
  const lifted = dragFrom ?? touch.from
  const target = dragFrom !== null ? dragOver : touch.over
  const dragFor = (i: number): DragHandlers => ({
    dragging: lifted === i,
    over: target === i && lifted !== null && lifted !== i,
    touchSlot: touch.slot(i),
    touchHandle: touch.bind(i, { handle: true }),
    touchItem: touch.bind(i),
    onDragStart: e => { e.dataTransfer.effectAllowed = 'move'; setDragFrom(i) },
    onDragOver: e => { if (dragFrom === null) return; e.preventDefault(); if (dragOver !== i) setDragOver(i) },
    onDrop: e => { e.preventDefault(); if (dragFrom !== null && dragFrom !== i) move(dragFrom, i); setDragFrom(null); setDragOver(null) },
    onDragEnd: () => { setDragFrom(null); setDragOver(null) },
  })

  const full = form.rows.length >= MAX_ITEMS
  const fieldClass = 'min-h-10 border-transparent bg-muted/60 focus-visible:bg-muted'

  return (
    <form onSubmit={submit} className="mx-auto flex w-full max-w-5xl flex-col gap-6">
      <h1 className="border-b border-border pb-4 text-3xl font-light">{t(id ? 'lists.editor.editTitle' : 'lists.editor.newTitle')}</h1>

      {conflict ? (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-sm">
          <span>{t('lists.editor.conflict')}</span>
          <Button type="button" variant="outline" className="min-h-11" onClick={onReload}><RotateCw />{t('lists.editor.reload')}</Button>
        </div>
      ) : error && <p role="alert" className="text-sm text-destructive">{errorMessage(error, t)}</p>}

      <div className="grid gap-6 md:grid-cols-2 md:gap-x-14">
        <div className="flex flex-col gap-6">
          <div className="flex flex-col gap-2">
            <Label htmlFor="list-name" className="gap-1.5">
              <span className="size-1.5 rounded-full bg-brand" aria-hidden />{t('lists.editor.name')}
            </Label>
            <Input id="list-name" value={form.name} maxLength={NAME_MAX} className={fieldClass} aria-invalid={nameError}
              onChange={e => { change({ name: e.target.value }); setNameError(false) }} />
            {nameError && <p className="text-sm text-destructive">{t('lists.editor.nameRequired')}</p>}
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="list-visibility">{t('lists.editor.visibility')}</Label>
            <div className="relative">
              <select id="list-visibility" value={form.isPublic ? 'public' : 'private'}
                onChange={e => change({ isPublic: e.target.value === 'public' })}
                className={cn('w-full cursor-pointer appearance-none rounded-md border px-3 pr-9 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring/50 [&_option]:bg-popover', fieldClass)}>
                <option value="public">{t('lists.editor.public')}</option>
                <option value="private">{t('lists.editor.private')}</option>
              </select>
              <ChevronsUpDown className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor="list-description">{t('lists.editor.description')}</Label>
          <Textarea id="list-description" value={form.description} maxLength={DESCRIPTION_MAX}
            onChange={e => change({ description: e.target.value })}
            className={cn('min-h-36 flex-1 resize-y', fieldClass)} />
        </div>
      </div>

      <div className="flex flex-wrap items-start justify-between gap-3 border-t border-border pt-5">
        <div className="w-full sm:max-w-md sm:flex-1">
          <TitlePicker disabled={full} onPick={add} />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex overflow-hidden rounded-md border border-border" role="group">
            {(['list', 'grid'] as const).map(v => (
              <button key={v} type="button" aria-pressed={view === v} aria-label={t(v === 'list' ? 'lists.editor.viewList' : 'lists.editor.viewGrid')}
                onClick={() => setView(v)}
                className={cn('flex size-10 items-center justify-center text-muted-foreground hover:text-foreground',
                  view === v && 'bg-muted text-foreground')}>
                {v === 'list' ? <ListIcon className="size-4" /> : <LayoutGrid className="size-4" />}
              </button>
            ))}
          </div>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button type="button" variant="outline" className="min-h-10 font-semibold" disabled={form.rows.length < 2}>
                {t('lists.editor.sortBy')}<ChevronDown />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-auto min-w-64">
              {SORTS.map(s => (
                <DropdownMenuItem key={s} onSelect={() => sortRows(s)}>{t(`lists.editor.sorts.${s}`)}</DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
          <Button type="button" variant="secondary" className="min-h-10 font-semibold" onClick={cancel}>{t('lists.editor.cancel')}</Button>
          <Button type="submit" disabled={saving} className="min-h-10 bg-brand font-semibold text-brand-foreground hover:bg-brand/90">
            {t('lists.editor.save')}
          </Button>
        </div>
      </div>
      {full && <p className="-mt-3 text-sm text-muted-foreground">{t('lists.editor.limitReached', { max: MAX_ITEMS })}</p>}

      <section aria-label={t('lists.editor.films')} className="rounded-lg border border-border">
        {form.rows.length === 0 ? (
          <p className="p-8 text-center text-sm text-muted-foreground">{t('lists.editor.empty')}</p>
        ) : view === 'list' ? (
          <ol>
            {form.rows.map((row, i) => (
              <ListEditorRow key={row.title.id} row={row} index={i} count={form.rows.length} drag={dragFor(i)}
                onMove={move} onRemove={remove} onNote={note} />
            ))}
          </ol>
        ) : (
          <ol className="flex flex-wrap gap-2 p-3">
            {form.rows.map((row, i) => (
              <ListEditorTile key={row.title.id} row={row} index={i} count={form.rows.length} drag={dragFor(i)}
                onMove={move} onRemove={remove} />
            ))}
          </ol>
        )}
      </section>

      <ConfirmDialog open={confirmLeave} onOpenChange={setConfirmLeave}
        title={t('lists.editor.discardTitle')} description={t('lists.editor.discardBody')}
        confirmLabel={t('lists.editor.discard')} onConfirm={leave} />
    </form>
  )
}
