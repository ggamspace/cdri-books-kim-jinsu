import { useCallback, useMemo } from 'react'
import { isBook, type Book } from '../books'
import { FAVORITES_KEY } from '../storage'
import { usePersistentList } from './usePersistentList'

export function useFavorites() {
  const [saved, setSaved, saveFailed] = usePersistentList(FAVORITES_KEY, isBook)
  const favorites = useMemo(() => new Set(saved.map((book) => book.id)), [saved])

  const toggleFavorite = useCallback(
    (book: Book) => {
      setSaved((current) =>
        current.some(({ id }) => id === book.id)
          ? current.filter(({ id }) => id !== book.id)
          : [{ ...book, authors: [...book.authors] }, ...current],
      )
    },
    [setSaved],
  )

  return { saved, favorites, toggleFavorite, saveFailed }
}
