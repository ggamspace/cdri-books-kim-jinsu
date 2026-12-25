import {
  skipToken,
  useInfiniteQuery,
  useQueryClient,
  type InfiniteData,
} from '@tanstack/react-query'
import { useCallback, useMemo, useState } from 'react'
import { fetchBookPage } from '../api/books'
import { sameSearch, uniqueBooks, type BookPage, type BookSearch } from '../books'

const FRESH_FOR_MS = 60_000
const bookKey = (search?: BookSearch) => ['books', search?.query, search?.target] as const

export function useBookSearch() {
  const client = useQueryClient()
  const [search, setSearch] = useState<BookSearch>()
  const result = useInfiniteQuery({
    queryKey: bookKey(search),
    queryFn: search
      ? ({ pageParam, signal }) => fetchBookPage(search, pageParam, signal)
      : skipToken,
    initialPageParam: 1,
    getNextPageParam: (last, _pages, page) => (last.hasNext ? page + 1 : undefined),
    staleTime: FRESH_FOR_MS,
    retry: false,
    refetchOnWindowFocus: false,
  })

  const books = useMemo(() => {
    const seen = new Set<string>()
    return result.data?.pages.flatMap((page) => uniqueBooks(page.books, seen)) ?? []
  }, [result.data])

  const { fetchNextPage, hasNextPage, isFetching } = result
  const loadMore = useCallback(() => {
    if (hasNextPage && !isFetching) void fetchNextPage({ cancelRefetch: false })
  }, [fetchNextPage, hasNextPage, isFetching])

  function runSearch(next: BookSearch) {
    const key = bookKey(next)
    const cached = client.getQueryState<InfiniteData<BookPage, number>>(key)
    const expired = cached && Date.now() - cached.dataUpdatedAt >= FRESH_FOR_MS
    // Refetching an infinite query normally refreshes every loaded page in sequence.
    // On a fresh submission we only need page one. Keep its original timestamp.
    if (expired && cached.fetchStatus === 'idle' && cached.data && cached.data.pages.length > 1) {
      client.setQueryData(
        key,
        {
          pages: cached.data.pages.slice(0, 1),
          pageParams: cached.data.pageParams.slice(0, 1),
        },
        { updatedAt: cached.dataUpdatedAt },
      )
    }
    if (
      sameSearch(search, next) &&
      !result.isFetching &&
      (expired || result.isRefetchError || (result.isError && !result.data))
    ) {
      void result.refetch()
    }
    setSearch(next)
  }

  return { search, runSearch, resetSearch: () => setSearch(undefined), result, books, loadMore }
}
