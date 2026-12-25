export const PAGE_SIZE = 10
export const MAX_API_PAGE = 50
export const MAX_QUERY_LENGTH = 200

export const TARGET_LABELS = {
  title: '제목',
  person: '저자명',
  publisher: '출판사',
} as const

export type SearchTarget = keyof typeof TARGET_LABELS
export type BookSearch = { query: string; target?: SearchTarget }

export type Book = {
  id: string
  title: string
  authors: string[]
  contents: string
  thumbnail: string
  url: string
  price: number | null
  salePrice: number | null
}

export type BookPage = {
  books: Book[]
  total: number
  hasNext: boolean
  limit?: number
}

export function isSearchTarget(value: string): value is SearchTarget {
  return Object.hasOwn(TARGET_LABELS, value)
}

export function sameSearch(a: BookSearch | undefined, b: BookSearch) {
  return a?.query === b.query && a.target === b.target
}

export function uniqueBooks(books: Book[], seen = new Set<string>()) {
  return books.filter(({ id }) => {
    if (seen.has(id)) return false
    seen.add(id)
    return true
  })
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function isPrice(value: unknown) {
  return value === null || (typeof value === 'number' && Number.isFinite(value))
}

export function isBook(value: unknown): value is Book {
  return (
    isRecord(value) &&
    typeof value.id === 'string' &&
    typeof value.title === 'string' &&
    Array.isArray(value.authors) &&
    value.authors.every((author) => typeof author === 'string') &&
    typeof value.contents === 'string' &&
    typeof value.thumbnail === 'string' &&
    typeof value.url === 'string' &&
    isPrice(value.price) &&
    isPrice(value.salePrice)
  )
}

export function isBookPage(value: unknown): value is BookPage {
  return (
    isRecord(value) &&
    typeof value.total === 'number' &&
    Number.isSafeInteger(value.total) &&
    value.total >= 0 &&
    typeof value.hasNext === 'boolean' &&
    (value.limit === undefined ||
      (typeof value.limit === 'number' && Number.isSafeInteger(value.limit) && value.limit >= 0)) &&
    Array.isArray(value.books) &&
    value.books.every(isBook)
  )
}
