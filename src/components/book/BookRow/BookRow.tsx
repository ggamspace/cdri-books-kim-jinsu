import { memo, useId } from 'react'
import type { Book } from '../../../books'
import { safeLink } from '../../../utils/safeLink'
import { Button, ButtonLink } from '../../common/Button/Button'
import { Chevron } from '../../common/Icons/Icons'
import { BookCover } from '../BookCover/BookCover'
import { BookPrice } from '../BookPrice/BookPrice'
import styles from './BookRow.module.css'

function PurchaseLink({ book }: { book: Book }) {
  const url = safeLink(book.url)
  return url ? (
    <ButtonLink className={styles.purchase} href={url} target="_blank" rel="noopener noreferrer">
      구매하기
    </ButtonLink>
  ) : (
    <Button className={styles.purchase} disabled>
      구매하기
    </Button>
  )
}

type BookRowProps = {
  index: number
  offset?: number
  measure?: (element: HTMLLIElement | null) => void
  setSize: number
  book: Book
  saved: boolean
  expanded: boolean
  onToggle: (book: Book) => void
  onExpand: (id: string, button: HTMLButtonElement) => void
}

export const BookRow = memo(function BookRow({
  book,
  index,
  offset,
  measure,
  setSize,
  saved,
  expanded,
  onToggle,
  onExpand,
}: BookRowProps) {
  const detailsId = useId()
  return (
    <li
      ref={measure}
      className={expanded ? `${styles.bookRow} ${styles.expanded}` : styles.bookRow}
      data-index={index}
      aria-setsize={setSize}
      aria-posinset={index + 1}
      style={offset === undefined ? undefined : { transform: `translateY(${offset}px)` }}
    >
      <BookCover book={book} expanded={expanded} saved={saved} onToggle={() => onToggle(book)} />
      <div className={styles.bookIdentity}>
        <h3>{book.title}</h3>
        {book.authors.length > 0 && <p>{book.authors.join(', ')}</p>}
      </div>
      {!expanded && <BookPrice book={book} />}
      {!expanded && (
        <div className={styles.rowPurchase}>
          <PurchaseLink book={book} />
        </div>
      )}
      <Button
        variant="secondary"
        className={styles.detailsToggle}
        aria-expanded={expanded}
        aria-controls={expanded ? detailsId : undefined}
        onClick={(event) => onExpand(book.id, event.currentTarget)}
      >
        상세보기 <Chevron />
      </Button>
      {expanded && (
        <div className={styles.bookDetails} id={detailsId}>
          <div className={styles.description}>
            <h4>책 소개</h4>
            <p>{book.contents || '책 소개가 없습니다.'}</p>
          </div>
          <div>
            <BookPrice book={book} detailed />
            <PurchaseLink book={book} />
          </div>
        </div>
      )}
    </li>
  )
})
