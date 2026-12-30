import { useCallback, useLayoutEffect, useRef, useState } from 'react'
import { useBookWindow } from '../../../hooks/useBookWindow'
import type { Book, BookSearch } from '../../../books'
import { BookRow } from '../BookRow/BookRow'
import styles from './BookList.module.css'

export type BookActions = { favorites: ReadonlySet<string>; onToggle: (book: Book) => void }

export function BookList({
  search,
  total,
  books,
  favorites,
  onToggle,
}: BookActions & { books: Book[]; total: number; search?: BookSearch }) {
  // Each submission closes the details while preserving the rows and their images.
  const [expanded, setExpanded] = useState<{ id: string; search?: BookSearch } | null>(null)
  const anchor = useRef<{ row: HTMLElement; top: number } | null>(null)
  const onExpand = useCallback(
    (id: string, button: HTMLButtonElement) => {
      const row = button.closest('li')
      if (row) anchor.current = { row, top: row.getBoundingClientRect().top }
      setExpanded((previous) =>
        previous?.id === id && previous.search === search ? null : { id, search },
      )
    },
    [search],
  )
  const expandedId = expanded?.search === search ? expanded?.id : undefined
  const { listRef, height, rows, measure, setFocusedIndex } = useBookWindow(books, expandedId)

  // Closing a different row above the viewport must not move the clicked book.
  useLayoutEffect(() => {
    const previous = anchor.current
    anchor.current = null
    if (!previous?.row.isConnected) return
    const delta = previous.row.getBoundingClientRect().top - previous.top
    if (delta) window.scrollBy({ top: delta, behavior: 'instant' })
  }, [expanded])

  return (
    <ul
      ref={listRef}
      className={
        height === undefined ? styles.bookList : `${styles.bookList} ${styles.virtualList}`
      }
      style={{ height }}
      onFocus={(event) => {
        const index = event.target.closest('li')?.dataset.index
        if (index !== undefined) setFocusedIndex(Number(index))
      }}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setFocusedIndex(null)
      }}
    >
      {rows.map(({ index, offset }) => {
        const book = books[index]
        return (
          <BookRow
            key={book.id}
            book={book}
            index={index}
            setSize={total}
            measure={measure}
            offset={offset}
            saved={favorites.has(book.id)}
            expanded={expandedId === book.id}
            onToggle={onToggle}
            onExpand={onExpand}
          />
        )
      })}
    </ul>
  )
}
