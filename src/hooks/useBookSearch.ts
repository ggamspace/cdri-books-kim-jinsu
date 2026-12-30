import { useInfiniteQuery, useQueryClient } from '@tanstack/react-query'
import { useCallback, useState } from 'react'
import { bookSearchOptions, BOOK_STALE_TIME } from '../api/books'
import { sameSearch, type BookSearch } from '../books'

export function useBookSearch() {
  const client = useQueryClient()
  const [search, setSearch] = useState<BookSearch>()
  const query = useInfiniteQuery(bookSearchOptions(search))

  function runSearch(next: BookSearch | undefined) {
    setSearch(next)
    if (!next) return

    const { queryKey } = bookSearchOptions(next)
    const cached = client.getQueryState(queryKey)
    if (!cached || cached.fetchStatus !== 'idle') return

    const expired = Date.now() - cached.dataUpdatedAt >= BOOK_STALE_TIME
    const data = cached.data
    if (expired && data && data.pages.length > 1) {
      client.setQueryData(
        queryKey,
        { pages: data.pages.slice(0, 1), pageParams: data.pageParams.slice(0, 1) },
        { updatedAt: cached.dataUpdatedAt },
      )
    }

    if (sameSearch(search, next) && (expired || query.isLoadingError || query.isRefetchError)) {
      void query.refetch()
    }
  }

  const { fetchNextPage, refetch } = query
  const loadMore = useCallback(() => {
    void fetchNextPage({ cancelRefetch: false })
  }, [fetchNextPage])
  const canLoadMore = query.hasNextPage && query.fetchStatus === 'idle' && !query.isError
  const retry = query.isFetchNextPageError ? loadMore : () => void refetch()

  return {
    search,
    runSearch,
    results: {
      data: query.data,
      loading: query.isLoading,
      paused: query.isPaused,
      loadingMore: query.isFetchingNextPage,
      loadMore: canLoadMore ? loadMore : undefined,
      error: query.error && {
        message: query.error.message,
        nextPage: query.isFetchNextPageError,
        retry: query.isFetching ? undefined : retry,
      },
    },
  }
}
