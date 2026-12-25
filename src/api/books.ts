import { isBookPage, type BookSearch, type BookPage } from '../books'

export async function fetchBookPage(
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
