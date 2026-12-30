import { useState } from 'react'
import type { Book } from '../../../books'
import { safeLink } from '../../../utils/safeLink'
import { HeartIcon } from '../../common/Icons/Icons'
import { useFavorites } from '../FavoritesProvider'
import layout from '../bookLayout.module.css'
import styles from './BookCover.module.css'

function FavoriteButton({ book }: { book: Book }) {
  const { ids, toggleFavorite } = useFavorites()
  const saved = ids.has(book.id)
  return (
    <button
      type="button"
      className={styles.favorite}
      aria-label={`${book.title} 찜하기`}
      aria-pressed={saved}
      onClick={() => toggleFavorite(book)}
    >
      <HeartIcon filled={saved} />
    </button>
  )
}

export function BookCover({ book, expanded }: { book: Book; expanded: boolean }) {
  const [broken, setBroken] = useState('')
  const src = safeLink(book.thumbnail)
  return (
    <div className={`${layout.cover} ${expanded ? styles.expanded : styles.cover}`}>
      {src && broken !== src ? (
        <img src={src} alt="" loading="lazy" onError={() => setBroken(src)} />
      ) : (
        <span className={styles.fallback} aria-hidden="true">
          <span>{book.title}</span>
        </span>
      )}
      <FavoriteButton book={book} />
    </div>
  )
}
