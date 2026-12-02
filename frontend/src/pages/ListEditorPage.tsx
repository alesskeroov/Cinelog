import { Check, RotateCw } from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate, useParams } from 'react-router'
import { useCreateList, useList, useUpdateList } from '@/api/lists'
import { errorMessage } from '@/api/problem'
import type { ListDetailsDto, TitleRefDto } from '@/api/types'
import { ConfirmDialog } from '@/components/ConfirmDialog'
import { ErrorState } from '@/components/ErrorState'
import { ListEditorRow, type EditorRow } from '@/components/lists/ListEditorRow'
import { TitlePicker } from '@/components/lists/TitlePicker'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'

const NAME_MAX = 100
const DESCRIPTION_MAX = 1000
const MAX_ITEMS = 250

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
  if (list.isError) return <ErrorState message={errorMessage(list.error, t)} />
  if (!list.data) return null
  if (!list.data.isMine) return <ErrorState message={t('lists.notFound')} />
  // key: yenidən yükləyəndə (yeni versiya) forma sıfırdan qurulur
  return <Editor key={list.data.version} id={id} initial={fromList(list.data)} onReload={() => void list.refetch()} />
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

  const back = () => navigate(id ? `/lists/${id}` : '/lists')
  const cancel = () => (dirty ? setConfirmLeave(true) : back())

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

  return (
    <form onSubmit={submit} className="mx-auto flex w-full max-w-3xl flex-col gap-6">
      <h1 className="text-2xl font-semibold">{t(id ? 'lists.editor.editTitle' : 'lists.editor.newTitle')}</h1>

      {conflict ? (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-sm">
          <span>{t('lists.editor.conflict')}</span>
          <Button type="button" variant="outline" className="min-h-11" onClick={onReload}><RotateCw />{t('lists.editor.reload')}</Button>
        </div>
      ) : error && <p role="alert" className="text-sm text-destructive">{errorMessage(error, t)}</p>}

      <div className="flex flex-col gap-2">
        <Label htmlFor="list-name">{t('lists.editor.name')}</Label>
        <Input id="list-name" value={form.name} maxLength={NAME_MAX} className="min-h-11" aria-invalid={nameError}
          onChange={e => { change({ name: e.target.value }); setNameError(false) }} />
        {nameError && <p className="text-sm text-destructive">{t('lists.editor.nameRequired')}</p>}
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="list-description">{t('lists.editor.description')}</Label>
        <Textarea id="list-description" value={form.description} maxLength={DESCRIPTION_MAX} rows={3}
          onChange={e => change({ description: e.target.value })} />
      </div>

      <label className="flex min-h-11 items-center gap-3 text-sm">
        <Checkbox checked={form.isPublic} onCheckedChange={v => change({ isPublic: v === true })} />
        {t('lists.editor.visibility')}
      </label>

      <section className="flex flex-col gap-3">
        <h2 className="text-sm font-medium">{t('lists.editor.films')} · {form.rows.length}</h2>
        <TitlePicker disabled={form.rows.length >= MAX_ITEMS} onPick={add} />
        {form.rows.length >= MAX_ITEMS && <p className="text-sm text-muted-foreground">{t('lists.editor.limitReached', { max: MAX_ITEMS })}</p>}
        <ol>
          {form.rows.map((row, i) => (
            <ListEditorRow key={row.title.id} row={row} index={i} count={form.rows.length}
              onMove={move} onRemove={remove} onNote={note} />
          ))}
        </ol>
      </section>

      <div className="sticky bottom-0 flex justify-end gap-2 border-t border-border bg-background/95 py-3 backdrop-blur">
        <Button type="button" variant="ghost" className="min-h-11" onClick={cancel}>{t('lists.editor.cancel')}</Button>
        <Button type="submit" disabled={saving} className="min-h-11 bg-brand text-brand-foreground hover:bg-brand/90">
          <Check />{t('lists.editor.save')}
        </Button>
      </div>

      <ConfirmDialog open={confirmLeave} onOpenChange={setConfirmLeave}
        title={t('lists.editor.discardTitle')} description={t('lists.editor.discardBody')}
        confirmLabel={t('lists.editor.discard')} onConfirm={back} />
    </form>
  )
}
