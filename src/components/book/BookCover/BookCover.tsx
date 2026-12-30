import { useState } from 'react'
import type { Book } from '../../../books'
import { safeLink } from '../../../utils/safeLink'
import { HeartIcon } from '../../common/Icons/Icons'
import styles from './BookCover.module.css'

export function BookCover({
  book,
  saved,
  expanded,
  onToggle,
}: {
  book: Book
  saved: boolean
  expanded: boolean
  onToggle: () => void
}) {
  const [broken, setBroken] = useState('')
  const src = safeLink(book.thumbnail)
  return (
    <div className={expanded ? `${styles.bookCover} ${styles.expanded}` : styles.bookCover}>
      {src && broken !== src ? (
        <img src={src} alt="" loading="lazy" onError={() => setBroken(src)} />
      ) : (
        <span className={styles.coverFallback} aria-hidden="true">
          <span>{book.title}</span>
        </span>
      )}
      <button
        type="button"
        className={styles.favoriteButton}
        aria-label={`${book.title} 찜하기`}
        aria-pressed={saved}
        onClick={onToggle}
      >
        <HeartIcon filled={saved} />
      </button>
    </div>
  )
}
