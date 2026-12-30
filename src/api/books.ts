import { infiniteQueryOptions, skipToken, type InfiniteData } from '@tanstack/react-query'
import { isBookPage, uniqueBooks, type BookSearch, type BookPage } from '../books'

export const BOOK_STALE_TIME = 60_000

function collectBooks({ pages }: InfiniteData<BookPage>) {
  const seen = new Set<string>()
  const last = pages[pages.length - 1]
  return {
    books: pages.flatMap((page) => uniqueBooks(page.books, seen)),
    total: pages[0].total,
    hasNext: last.hasNext,
    limit: last.limit,
    pageCount: pages.length,
  }
}

export function bookSearchOptions(search?: BookSearch) {
  return infiniteQueryOptions({
    queryKey: ['books', search] as const,
    queryFn: search
      ? ({ pageParam, signal }) => fetchBookPage(search, pageParam, signal)
      : skipToken,
    initialPageParam: 1,
    getNextPageParam: (last, pages) => (last.hasNext ? pages.length + 1 : undefined),
    select: collectBooks,
    staleTime: BOOK_STALE_TIME,
    retry: false,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  })
}

async function fetchBookPage(
  search: BookSearch,
  page: number,
  signal: AbortSignal,
): Promise<BookPage> {
  const params = new URLSearchParams({ query: search.query, page: String(page) })
  if (search.target) params.set('target', search.target)

  let response: Response
  try {
    response = await fetch(`/api/books?${params}`, { signal })
  } catch (error) {
    if (signal.aborted) throw error
    throw new Error('네트워크 연결을 확인한 후 다시 시도해 주세요.', { cause: error })
  }

  const body = await response.json().catch(() => null)
  if (!response.ok) {
    const message = typeof body?.message === 'string' ? body.message : '도서를 불러오지 못했습니다.'
    throw new Error(message)
  }
  if (!isBookPage(body)) throw new Error('검색 결과를 읽을 수 없습니다.')
  return body
}
