import type { BookSearch } from '../../../books'
import type { useBookSearch } from '../../../hooks/useBookSearch'
import { formatCount } from '../../../utils/format'
import { BookList } from '../../book/BookList/BookList'
import { BookSkeleton } from '../../book/BookSkeleton/BookSkeleton'
import { Button } from '../../common/Button/Button'
import { LoadMore } from '../../common/LoadMore/LoadMore'
import { EmptyState } from '../../common/ResultSummary/ResultSummary'
import styles from './SearchResults.module.css'

type SearchResultsProps = {
  search?: BookSearch
  results: ReturnType<typeof useBookSearch>['results']
}

export function SearchResults({ search, results }: SearchResultsProps) {
  if (!search) return <EmptyState>검색된 결과가 없습니다.</EmptyState>
  if (results.pending) return <BookSkeleton />

  const { data, error, loadMore } = results
  if (!data) {
    return (
      <div className={styles.resultMessage}>
        <p role="alert">{error?.message || '검색 결과를 불러오지 못했습니다.'}</p>
        <Button variant="secondary" disabled={!error?.retry} onClick={error?.retry}>
          다시 시도
        </Button>
      </div>
    )
  }

  const { books, total, hasNext, limit, pageCount } = data
  return (
    <>
      {books.length > 0 && <BookList search={search} total={total} books={books} />}
      {books.length === 0 && !hasNext && <EmptyState>검색된 결과가 없습니다.</EmptyState>}
      {loadMore && <LoadMore key={pageCount} onLoad={loadMore} />}
      {limit !== undefined && limit < total && !hasNext && (
        <p className={styles.pagingStatus} role="status">
          전체 {formatCount(total)}건 중 최대 {formatCount(limit)}권까지 조회할 수 있습니다.
        </p>
      )}
      {results.loadingMore && (
        <p className={styles.pagingStatus} role="status">
          도서를 더 불러오고 있습니다.
        </p>
      )}
      {error && (
        <div className={styles.pagingStatus}>
          <p role="alert">
            {!error.nextPage && '저장된 결과를 표시하고 있습니다. '}
            {error.message}
          </p>
          <Button variant="secondary" disabled={!error.retry} onClick={error.retry}>
            {error.nextPage ? '추가 도서 다시 불러오기' : '다시 시도'}
          </Button>
        </div>
      )}
    </>
  )
}
