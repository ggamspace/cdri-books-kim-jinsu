import { useState } from 'react'
import { PAGE_SIZE } from '../books'
import { BookList } from '../components/book/BookList/BookList'
import { useFavorites } from '../components/book/FavoritesProvider'
import { LoadMore } from '../components/common/LoadMore/LoadMore'
import { usePageActive } from '../components/common/PageSection'
import { Count, EmptyState } from '../components/common/ResultSummary/ResultSummary'

export function FavoritesPage() {
  const { books } = useFavorites()
  const active = usePageActive()
  const [limit, setLimit] = useState(PAGE_SIZE)
  return (
    <>
      {active && (
        <>
          <h1>내가 찜한 책</h1>
          <Count label="찜한 책" total={books.length} />
          {books.length === 0 && <EmptyState>찜한 책이 없습니다.</EmptyState>}
        </>
      )}
      {books.length > 0 && <BookList total={books.length} books={books.slice(0, limit)} />}
      {books.length > limit && <LoadMore key={limit} onLoad={() => setLimit(limit + PAGE_SIZE)} />}
    </>
  )
}
