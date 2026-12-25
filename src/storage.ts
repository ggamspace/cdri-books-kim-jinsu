import { isRecord, isSearchTarget, sameSearch, MAX_QUERY_LENGTH } from './books'
import type { BookSearch } from './books'

const HISTORY_LIMIT = 8
export const HISTORY_KEY = 'certicos.books.history.v1'
export const FAVORITES_KEY = 'certicos.books.favorites.v1'

export function isHistoryItem(value: unknown): value is BookSearch {
  return (
    isRecord(value) &&
    typeof value.query === 'string' &&
    value.query.trim() !== '' &&
    value.query.length <= MAX_QUERY_LENGTH &&
    (value.target === undefined ||
      (typeof value.target === 'string' && isSearchTarget(value.target)))
  )
}

export function addHistory(history: BookSearch[], search: BookSearch) {
  return [search, ...history.filter((item) => !sameSearch(item, search))].slice(0, HISTORY_LIMIT)
}

export function readList<T>(key: string, isItem: (value: unknown) => value is T): T[] {
  try {
    const data: unknown = JSON.parse(localStorage.getItem(key) ?? '[]')
    return Array.isArray(data) ? data.filter(isItem) : []
  } catch {
    return []
  }
}
