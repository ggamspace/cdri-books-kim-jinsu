import type { useBookSearch } from '../../../hooks/useBookSearch'
import { formatCount } from '../../../utils/format'
import { BookList, type BookActions } from '../../book/BookList/BookList'
import { BookSkeleton } from '../../book/BookSkeleton/BookSkeleton'
import { Button } from '../../common/Button/Button'
import { EmptyState } from '../../common/ResultSummary/ResultSummary'
import { LoadMore } from '../../common/LoadMore/LoadMore'
import styles from './SearchResults.module.css'

export function SearchResults({
  state,
  favorites,
  onToggle,
}: BookActions & { state: ReturnType<typeof useBookSearch> }) {
  const { result, books, loadMore, search } = state
  if (!search) return <EmptyState>검색된 결과가 없습니다.</EmptyState>

  if (result.isPending) {
    return <BookSkeleton />
  }

  if (!result.data) {
    return (
      <div className={styles.resultMessage}>
        <p role="alert">{result.error?.message || '검색 결과를 불러오지 못했습니다.'}</p>
        <Button
          variant="secondary"
          disabled={result.isFetching}
          onClick={() => void result.refetch()}
        >
          다시 시도
        </Button>
      </div>
    )
  }

  const limit = result.data.pages.at(-1)?.limit
  const total = result.data.pages[0].total
  return (
    <>
      {books.length > 0 && (
        <BookList
          search={search}
          total={total}
          books={books}
          favorites={favorites}
          onToggle={onToggle}
        />
      )}
      {books.length === 0 && !result.hasNextPage && (
        <EmptyState>검색된 결과가 없습니다.</EmptyState>
      )}
      {result.hasNextPage && !result.isFetching && !result.isError && (
        <LoadMore key={result.data.pages.length} onLoad={loadMore} />
      )}
      {limit !== undefined && limit < total && !result.hasNextPage && (
        <p className={styles.pagingStatus} role="status">
          전체 {formatCount(total)}건 중 최대 {formatCount(limit)}권까지 조회할 수 있습니다.
        </p>
      )}
      {result.isRefetchError && (
        <div className={styles.pagingStatus}>
          <p role="alert">저장된 결과를 표시하고 있습니다. {result.error?.message}</p>
          <Button variant="secondary" onClick={() => void result.refetch()}>
            다시 시도
          </Button>
        </div>
      )}
      {result.isFetchingNextPage && (
        <p className={styles.pagingStatus} role="status">
          도서를 더 불러오고 있습니다.
        </p>
      )}
      {result.isFetchNextPageError && (
        <div className={styles.pagingStatus}>
          <p role="alert">{result.error?.message || '다음 페이지를 불러오지 못했습니다.'}</p>
          <Button variant="secondary" onClick={loadMore} disabled={result.isFetching}>
            추가 도서 다시 불러오기
          </Button>
        </div>
      )}
    </>
  )
}
