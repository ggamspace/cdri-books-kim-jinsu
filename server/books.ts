import type { IncomingMessage, ServerResponse } from 'node:http'
import {
  MAX_API_PAGE,
  MAX_QUERY_LENGTH,
  PAGE_SIZE,
  isSearchTarget,
  uniqueBooks,
} from '../src/books.ts'
import type { Book, BookPage } from '../src/books.ts'

const BOOK_ENDPOINT = 'https://dapi.kakao.com/v3/search/book'

type Document = {
  isbn?: unknown
  title?: unknown
  authors?: unknown
  publisher?: unknown
  datetime?: unknown
  contents?: unknown
  thumbnail?: unknown
  url?: unknown
  price?: unknown
  sale_price?: unknown
}

function string(value: unknown) {
  return typeof value === 'string' ? value.trim() : ''
}

function webUrl(value: unknown) {
  try {
    const url = new URL(string(value))
    return url.protocol === 'https:' || url.protocol === 'http:' ? url.href : ''
  } catch {
    return ''
  }
}

function price(value: unknown) {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0 ? value : null
}

function toBook(document: Document): Book | null {
  const title = string(document.title)
  if (!title) return null

  const authors = Array.isArray(document.authors)
    ? document.authors.map(string).filter(Boolean)
    : []
  const isbn = string(document.isbn).split(/\s+/)
  const preferredIsbn =
    isbn.find((value) => /^\d{13}$/.test(value)) ??
    isbn.find((value) => /^\d{9}[\dX]$/i.test(value))
  const url = webUrl(document.url)

  return {
    id: preferredIsbn
      ? `isbn:${preferredIsbn.toUpperCase()}`
      : url ||
        JSON.stringify([title, authors, string(document.publisher), string(document.datetime)]),
    title,
    authors,
    contents: string(document.contents),
    thumbnail: webUrl(document.thumbnail),
    url,
    price: price(document.price),
    salePrice: price(document.sale_price),
  }
}

function json(response: ServerResponse, status: number, data: BookPage | { message: string }) {
  response.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  })
  response.end(JSON.stringify(data))
}

export function createBooksMiddleware(key: string, request: typeof fetch = fetch) {
  return async (incoming: IncomingMessage, response: ServerResponse, next: () => void) => {
    let url: URL
    try {
      url = new URL(incoming.url || '/', 'http://localhost')
    } catch {
      return next()
    }
    if (url.pathname !== '/api/books') return next()
    if (incoming.method !== 'GET') {
      response.setHeader('Allow', 'GET')
      return json(response, 405, { message: 'GET 요청만 지원합니다.' })
    }

    const query = url.searchParams.get('query')?.trim()
    const target = url.searchParams.get('target')
    const page = Number(url.searchParams.get('page') ?? 1)
    if (
      !query ||
      query.length > MAX_QUERY_LENGTH ||
      (target !== null && !isSearchTarget(target)) ||
      !Number.isInteger(page) ||
      page < 1 ||
      page > MAX_API_PAGE
    ) {
      return json(response, 400, { message: '검색어 또는 검색 조건을 확인해 주세요.' })
    }
    if (!key)
      return json(response, 503, { message: '서버에 카카오 REST API 키가 설정되지 않았습니다.' })

    const client = new AbortController()
    const timeout = AbortSignal.timeout(8000)
    const signal = AbortSignal.any([client.signal, timeout])
    const onClose = () => client.abort()
    response.once('close', onClose)

    try {
      const upstream = new URL(BOOK_ENDPOINT)
      upstream.search = new URLSearchParams({
        query,
        page: String(page),
        size: String(PAGE_SIZE),
      }).toString()
      if (target) upstream.searchParams.set('target', target)
      const result = await request(upstream, {
        headers: { Authorization: `KakaoAK ${key}` },
        redirect: 'error',
        signal,
      })
      if (client.signal.aborted) return
      if (result.status === 429)
        return json(response, 429, {
          message: '검색 요청 한도에 도달했습니다. 잠시 후 다시 시도해 주세요.',
        })
      if (!result.ok)
        return json(response, 502, {
          message: '카카오 도서 검색에 실패했습니다. 잠시 후 다시 시도해 주세요.',
        })

      const payload = await result.json()
      if (client.signal.aborted) return
      const total = payload?.meta?.total_count
      const isEnd = payload?.meta?.is_end
      const pageable = payload?.meta?.pageable_count
      if (
        !Number.isSafeInteger(total) ||
        total < 0 ||
        typeof isEnd !== 'boolean' ||
        !Array.isArray(payload.documents)
      ) {
        return json(response, 502, { message: '카카오 도서 검색 응답을 읽을 수 없습니다.' })
      }
      const books = payload.documents
        .filter((item: unknown): item is Document => Boolean(item && typeof item === 'object'))
        .map(toBook)
        .filter((book: Book | null): book is Book => book !== null)
      const maxBooks = MAX_API_PAGE * PAGE_SIZE
      const limit =
        Number.isSafeInteger(pageable) && pageable >= 0 ? Math.min(maxBooks, pageable) : maxBooks
      const reachedLimit = page * PAGE_SIZE >= limit
      json(response, 200, {
        books: uniqueBooks(books),
        total,
        hasNext: !isEnd && !reachedLimit,
        ...(reachedLimit && total > limit ? { limit } : {}),
      })
    } catch {
      if (client.signal.aborted) return
      return json(response, timeout.aborted ? 504 : 502, {
        message: timeout.aborted
          ? '검색 응답 시간이 초과되었습니다.'
          : '카카오 도서 검색에 연결하지 못했습니다.',
      })
    } finally {
      response.off('close', onClose)
    }
  }
}
