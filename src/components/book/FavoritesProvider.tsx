import { createContext, useContext, useMemo, type ReactNode } from 'react'
import { isBook, type Book } from '../../books'
import { usePersistentList } from '../../hooks/usePersistentList'
import { FAVORITES_KEY } from '../../storage'

type Favorites = {
  books: Book[]
  ids: ReadonlySet<string>
  toggleFavorite: (book: Book) => void
}

const FavoritesContext = createContext<Favorites | null>(null)

export function useFavorites() {
  const favorites = useContext(FavoritesContext)
  if (!favorites) throw new Error('useFavorites는 FavoritesProvider 안에서 사용해야 합니다.')
  return favorites
}

export function FavoritesProvider({ children }: { children: ReactNode }) {
  const [books, setBooks, saveFailed] = usePersistentList(FAVORITES_KEY, isBook)
  const ids = useMemo(() => new Set(books.map((book) => book.id)), [books])

  function toggleFavorite(book: Book) {
    setBooks((current) =>
      current.some(({ id }) => id === book.id)
        ? current.filter(({ id }) => id !== book.id)
        : [{ ...book, authors: [...book.authors] }, ...current],
    )
  }

  return (
    <FavoritesContext.Provider value={{ books, ids, toggleFavorite }}>
      {saveFailed && <p role="status">찜 목록을 저장할 수 없어 이 탭에서만 유지됩니다.</p>}
      {children}
    </FavoritesContext.Provider>
  )
}
