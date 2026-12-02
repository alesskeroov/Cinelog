import { Plus } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { useUserLists } from '@/api/lists'
import { errorMessage } from '@/api/problem'
import { ErrorState } from '@/components/ErrorState'
import { ListCard } from '@/components/ListCard'
import { Button } from '@/components/ui/button'
import { useProfileContext } from './profileContext'

/** Profil tabı: siyahılar. Sahibi gizliləri də görür (kilid ikonu ilə) — backend süzür. */
export function ProfileLists() {
  const { t } = useTranslation()
  const profile = useProfileContext()
  const lists = useUserLists(profile.userName)
  const items = lists.data?.pages.flatMap(p => p.items) ?? []

  return (
    <section className="flex flex-col gap-5">
      {profile.isMe && (
        <div className="flex justify-end">
          <Button asChild variant="outline" className="min-h-11"><Link to="/lists/new"><Plus />{t('lists.new')}</Link></Button>
        </div>
      )}
      {lists.isError && <ErrorState message={errorMessage(lists.error, t)} />}
      {lists.isSuccess && items.length === 0 && <p className="text-sm text-muted-foreground">{t('profile.listsEmpty')}</p>}
      <div className="grid grid-cols-1 gap-x-5 gap-y-7 sm:grid-cols-2 lg:grid-cols-3">
        {items.map(l => <ListCard key={l.id} list={l} showPrivacy={profile.isMe} />)}
      </div>
      {lists.hasNextPage && (
        <Button variant="ghost" className="min-h-11" disabled={lists.isFetchingNextPage}
          onClick={() => void lists.fetchNextPage()}>{t('profile.more')}</Button>
      )}
    </section>
  )
}
