import { Trash2 } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useLocation } from 'react-router'
import { useAddComment, useComments, useDeleteComment, type CommentTarget } from '@/api/comments'
import { errorMessage } from '@/api/problem'
import { useAuth } from '@/auth/useAuth'
import { Avatar } from '@/components/Avatar'
import { ErrorState } from '@/components/ErrorState'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { relativeTime } from '@/lib/feed'
import { Pagination } from '@/components/Pagination'
import { usePager } from '@/lib/usePager'

const MAX = 1000

/** Rəyin və ya siyahının altındakı şərhlər: siyahı (köhnədən yeniyə), yazma forması, silmə. */
export function CommentSection({ target }: { target: CommentTarget }) {
  const { t } = useTranslation()
  const { user } = useAuth()
  const location = useLocation()
  const comments = useComments(target)
  const pager = usePager(comments, JSON.stringify(target), 'comments-heading')
  const add = useAddComment(target)
  const remove = useDeleteComment(target)
  const [body, setBody] = useState('')
  const items = pager.items
  const trimmed = body.trim()

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (!trimmed || trimmed.length > MAX) return
    add.mutate(trimmed, { onSuccess: () => setBody('') })
  }

  return (
    <section aria-labelledby="comments-heading" className="mt-8 flex flex-col gap-4 border-t border-border pt-6">
      <h2 id="comments-heading" className="text-sm font-semibold tracking-wide text-muted-foreground uppercase">
        {t('comments.title', { count: items.length })}
      </h2>

      {comments.isError && <ErrorState message={errorMessage(comments.error, t)} />}
      {comments.isSuccess && items.length === 0 && <p className="text-sm text-muted-foreground">{t('comments.empty')}</p>}

      <ul className="flex flex-col divide-y divide-border">
        {items.map(c => (
          <li key={c.id} className="flex gap-3 py-3">
            <Avatar name={c.user.displayName} src={c.user.avatarUrl} size="sm" />
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <Link to={`/u/${c.user.userName}`} className="font-medium text-foreground hover:underline">{c.user.displayName}</Link>
                <span>{relativeTime(c.createdAt)}</span>
                {c.canDelete && (
                  <button type="button" onClick={() => remove.mutate(c.id)} disabled={remove.isPending}
                    className="ml-auto inline-flex min-h-8 items-center gap-1 rounded px-1.5 hover:text-destructive"
                    aria-label={t('comments.delete')} title={t('comments.delete')}>
                    <Trash2 className="size-3.5" aria-hidden />
                  </button>
                )}
              </div>
              <p className="mt-1 text-sm whitespace-pre-line break-words">{c.body}</p>
            </div>
          </li>
        ))}
      </ul>

      <Pagination page={pager.page} hasMore={pager.hasMore} disabled={pager.loading} onChange={pager.go} className="mt-3" />

      {user ? (
        <form onSubmit={submit} className="flex flex-col gap-2">
          <Textarea value={body} onChange={e => setBody(e.target.value)} rows={3} maxLength={MAX}
            placeholder={t('comments.placeholder')} aria-label={t('comments.placeholder')} />
          <div className="flex items-center gap-3">
            <span className="text-xs text-muted-foreground tabular-nums">{body.length}/{MAX}</span>
            {add.isError && <p role="alert" className="text-xs text-destructive">{errorMessage(add.error, t)}</p>}
            <Button type="submit" className="ml-auto min-h-11" disabled={!trimmed || add.isPending}>{t('comments.post')}</Button>
          </div>
        </form>
      ) : (
        <Link to={`/login?next=${encodeURIComponent(location.pathname)}`} className="text-sm text-brand hover:underline">
          {t('comments.signIn')}
        </Link>
      )}
    </section>
  )
}
