import { useState } from 'react'
import { usePageActive } from '../components/common/PageSection'
import { PAGE_SIZE, type Book } from '../books'
import { BookList, type BookActions } from '../components/book/BookList/BookList'
import { Count, EmptyState } from '../components/common/ResultSummary/ResultSummary'
import { LoadMore } from '../components/common/LoadMore/LoadMore'

export function FavoritesPage({ books, favorites, onToggle }: BookActions & { books: Book[] }) {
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
      {books.length > 0 && (
        <BookList
          total={books.length}
          books={books.slice(0, limit)}
          favorites={favorites}
          onToggle={onToggle}
        />
      )}
      {books.length > limit && <LoadMore key={limit} onLoad={() => setLimit(limit + PAGE_SIZE)} />}
    </>
  )
}
