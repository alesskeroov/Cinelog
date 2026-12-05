import { Lock, Pencil } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { useUserLists } from '@/api/lists'
import { errorMessage } from '@/api/problem'
import type { ListSummaryDto } from '@/api/types'
import { ErrorState } from '@/components/ErrorState'
import { Button } from '@/components/ui/button'
import { posterUrl } from '@/lib/tmdbImage'
import { useProfileContext } from './profileContext'
import { SectionHeading } from './ui'

const STACK = 5

/** Profil tabı: siyahılar sətir-sətir — solda üst-üstə düşən plakatlar, sağda ad və film sayı. */
export function ProfileLists() {
  const { t } = useTranslation()
  const profile = useProfileContext()
  const lists = useUserLists(profile.userName)
  const items = lists.data?.pages.flatMap(p => p.items) ?? []

  return (
    <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_18rem] lg:gap-16">
      <section className="min-w-0">
        <SectionHeading>{t(profile.isMe ? 'profile.listsMine' : 'profile.tabs.lists')}</SectionHeading>
        {lists.isError && <ErrorState message={errorMessage(lists.error, t)} />}
        {lists.isSuccess && items.length === 0 && <p className="text-sm text-muted-foreground">{t('profile.listsEmpty')}</p>}
        <ul className="flex flex-col divide-y divide-border">
          {items.map(l => <ListRow key={l.id} list={l} mine={profile.isMe} />)}
        </ul>
        {lists.hasNextPage && (
          <Button variant="ghost" className="mt-3 min-h-11" disabled={lists.isFetchingNextPage}
            onClick={() => void lists.fetchNextPage()}>{t('profile.more')}</Button>
        )}
      </section>
      {profile.isMe && (
        <aside>
          <Button asChild variant="secondary" className="h-11 w-full rounded-[4px]">
            <Link to="/lists/new">{t('profile.newList')}</Link>
          </Button>
        </aside>
      )}
    </div>
  )
}

function ListRow({ list, mine }: { list: ListSummaryDto; mine: boolean }) {
  const { t } = useTranslation()
  const posters = list.previewPosters.slice(0, STACK)
  return (
    <li className="flex items-start gap-5 py-5 first:pt-1">
      <Link to={`/lists/${list.id}`} aria-label={list.name}
        className="flex w-44 shrink-0 overflow-hidden rounded-[4px] ring-1 ring-border transition-shadow hover:ring-2 hover:ring-brand sm:w-64">
        {Array.from({ length: STACK }, (_, i) => {
          const src = posterUrl(posters[i])
          return (
            <div key={i} style={{ zIndex: STACK - i }}
              className="relative -ml-[4%] aspect-[2/3] w-[23%] shrink-0 overflow-hidden border-r border-background/70 bg-card shadow-[3px_0_6px_rgba(0,0,0,.45)] first:ml-0">
              {src && <img src={src} alt="" loading="lazy" className="size-full object-cover" />}
            </div>
          )
        })}
      </Link>
      <div className="min-w-0 pt-1">
        <Link to={`/lists/${list.id}`} className="flex items-center gap-2 text-lg font-bold break-words hover:text-brand sm:text-xl">
          {mine && !list.isPublic && <Lock className="size-4 shrink-0" aria-label={t('lists.private')} />}
          <span className="line-clamp-2">{list.name}</span>
        </Link>
        <p className="mt-1 flex items-center gap-2 text-sm text-muted-foreground">
          {t('lists.films', { count: list.filmCount })}
          {mine && (
            <Link to={`/lists/${list.id}/edit`} aria-label={t('profile.editList')} title={t('profile.editList')} className="hover:text-foreground">
              <Pencil className="size-3.5" />
            </Link>
          )}
        </p>
        {list.description && <p className="mt-2 line-clamp-2 text-sm text-muted-foreground">{list.description}</p>}
      </div>
    </li>
  )
}
