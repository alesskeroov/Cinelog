import { Plus } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { useBrowseLists } from '@/api/lists'
import { errorMessage } from '@/api/problem'
import { useAuth } from '@/auth/useAuth'
import { ErrorState } from '@/components/ErrorState'
import { ListCard } from '@/components/ListCard'
import { Segmented } from '@/components/Segmented'
import { Button } from '@/components/ui/button'

/** Hamının açıq siyahıları: populyar (ən çox bəyənilən) və ya ən yeni. Qonaq da baxa bilər; yaratmaq üçün daxil olmaq lazımdır. */
export function ListsPage() {
  const { t } = useTranslation()
  const { status } = useAuth()
  const [sort, setSort] = useState<'popular' | 'recent'>('popular')
  const lists = useBrowseLists(sort)
  const items = lists.data?.pages.flatMap(p => p.items) ?? []

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-4">
          <h1 className="text-2xl font-semibold">{t('lists.title')}</h1>
          <Segmented label={t('sort.label')} value={sort} onChange={setSort}
            options={[{ value: 'popular', label: t('sort.popular') }, { value: 'recent', label: t('sort.recent') }]} />
        </div>
        {status === 'authenticated' && (
          <Button asChild><Link to="/lists/new"><Plus />{t('lists.new')}</Link></Button>
        )}
      </div>

      {lists.isError && <ErrorState message={errorMessage(lists.error, t)} />}
      {lists.isSuccess && items.length === 0 && <p className="text-sm text-muted-foreground">{t('lists.empty')}</p>}

      <div className="grid grid-cols-1 gap-x-5 gap-y-7 sm:grid-cols-2 lg:grid-cols-3">
        {items.map(l => <ListCard key={l.id} list={l} />)}
      </div>

      {lists.hasNextPage && (
        <Button variant="ghost" className="min-h-11" disabled={lists.isFetchingNextPage}
          onClick={() => void lists.fetchNextPage()}>{t('profile.more')}</Button>
      )}
    </div>
  )
}
