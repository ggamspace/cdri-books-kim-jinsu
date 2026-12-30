import { useCallback, useLayoutEffect, useRef, useState } from 'react'
import { useBookWindow } from '../../../hooks/useBookWindow'
import type { Book, BookSearch } from '../../../books'
import { BookRow } from '../BookRow/BookRow'
import layout from '../bookLayout.module.css'
import styles from './BookList.module.css'

type BookListProps = {
  books: Book[]
  total: number
  search?: BookSearch
}

export function BookList({ books, total, search }: BookListProps) {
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
      className={height === undefined ? styles.list : styles.virtualList}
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
        const isExpanded = expandedId === book.id
        return (
          <li
            key={book.id}
            ref={measure}
            className={isExpanded ? layout.expanded : layout.row}
            data-index={index}
            aria-setsize={total}
            aria-posinset={index + 1}
            style={offset === undefined ? undefined : { transform: `translateY(${offset}px)` }}
          >
            <BookRow book={book} expanded={isExpanded} onExpand={onExpand} />
          </li>
        )
      })}
    </ul>
  )
}
