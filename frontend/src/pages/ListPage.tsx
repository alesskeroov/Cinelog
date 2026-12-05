import { Lock, Pencil, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate, useParams } from 'react-router'
import { useDeleteList, useList } from '@/api/lists'
import { errorMessage } from '@/api/problem'
import { useAuth } from '@/auth/useAuth'
import { Avatar } from '@/components/Avatar'
import { CommentSection } from '@/components/CommentSection'
import { ConfirmDialog } from '@/components/ConfirmDialog'
import { ErrorState } from '@/components/ErrorState'
import { Poster } from '@/components/Poster'
import { LikeButton } from '@/components/LikeButton'
import { Button } from '@/components/ui/button'

/** Siyahı: başlıq, müəllif, açıqlama, filmlər sırası ilə və qeydləri. Sahibinə redaktə və silmə. */
export function ListPage() {
  const { id = '' } = useParams<{ id: string }>()
  const { t } = useTranslation()
  const { user } = useAuth()
  const navigate = useNavigate()
  const list = useList(id)
  const remove = useDeleteList(id)
  const [confirm, setConfirm] = useState(false)

  if (list.isError) return <ErrorState message={errorMessage(list.error, t)} />
  if (!list.data) return null
  const l = list.data

  const onDelete = () => remove.mutate(undefined, {
    onSuccess: () => navigate(user ? `/u/${user.userName}/lists` : '/lists', { replace: true }),
  })

  return (
    <article className="mx-auto flex w-full max-w-3xl flex-col gap-6">
      <header className="flex flex-col gap-3">
        <Link to={`/u/${l.owner.userName}`} className="flex w-fit items-center gap-2 text-sm text-muted-foreground hover:text-foreground">
          <Avatar name={l.owner.displayName} src={l.owner.avatarUrl} size="sm" />{l.owner.displayName}
        </Link>
        <h1 className="flex items-center gap-2 text-2xl font-semibold break-words">
          {!l.isPublic && <Lock className="size-5 shrink-0" aria-label={t('lists.private')} />}{l.name}
        </h1>
        {l.description && <p className="whitespace-pre-line text-muted-foreground">{l.description}</p>}
        <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
          <span>{t('lists.films', { count: l.items.length })}</span>
          {l.isPublic && <LikeButton kind="lists" id={l.id} liked={l.likedByMe} count={l.likeCount} own={l.isMine} />}
          {l.isMine && (
            <span className="ml-auto flex gap-2">
              <Button asChild variant="outline" className="min-h-11"><Link to={`/lists/${l.id}/edit`}><Pencil />{t('lists.edit')}</Link></Button>
              <Button variant="ghost" className="min-h-11 text-destructive" onClick={() => setConfirm(true)}><Trash2 />{t('lists.delete')}</Button>
            </span>
          )}
        </div>
        {remove.isError && <p role="alert" className="text-sm text-destructive">{errorMessage(remove.error, t)}</p>}
      </header>

      {l.items.length === 0 && <p className="text-sm text-muted-foreground">{t('lists.noItems')}</p>}
      <ol className="flex flex-col">
        {l.items.map(item => (
          <li key={item.title.id} className="flex gap-4 border-b border-border py-4 last:border-b-0">
            <span className="w-6 shrink-0 pt-1 text-right text-sm text-muted-foreground tabular-nums">{item.position}</span>
            <Link to={`/titles/${item.title.id}`} className="w-16 shrink-0">
              <Poster path={item.title.posterPath} name={item.title.name} year={item.title.releaseYear} mediaType={item.title.mediaType} />
            </Link>
            <div className="min-w-0">
              <Link to={`/titles/${item.title.id}`} className="font-medium hover:text-brand">{item.title.name}</Link>
              {item.title.releaseYear && <span className="ml-2 text-sm text-muted-foreground">{item.title.releaseYear}</span>}
              {item.note && <p className="mt-1 text-sm whitespace-pre-line text-muted-foreground">{item.note}</p>}
            </div>
          </li>
        ))}
      </ol>

      {l.isPublic && <CommentSection target={{ kind: 'lists', id: l.id }} />}

      <ConfirmDialog open={confirm} onOpenChange={setConfirm}
        title={t('lists.deleteTitle')} description={t('lists.deleteBody', { name: l.name })}
        confirmLabel={t('lists.delete')} onConfirm={onDelete} />
    </article>
  )
}
