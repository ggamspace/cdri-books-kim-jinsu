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
    <ButtonLink className={styles.buy} href={url} target="_blank" rel="noopener noreferrer">
      구매하기
    </ButtonLink>
  ) : (
    <Button className={styles.buy} disabled>
      구매하기
    </Button>
  )
}

type BookRowProps = {
  book: Book
  expanded: boolean
  onExpand: (id: string, button: HTMLButtonElement) => void
}

export const BookRow = memo(function BookRow({ book, expanded, onExpand }: BookRowProps) {
  const detailsId = useId()
  return (
    <>
      <BookCover book={book} expanded={expanded} />
      <div className={expanded ? styles.expandedInfo : styles.info}>
        <h3>{book.title}</h3>
        {book.authors.length > 0 && <p>{book.authors.join(', ')}</p>}
      </div>
      {!expanded && (
        <>
          <BookPrice book={book} />
          <PurchaseLink book={book} />
        </>
      )}
      <Button
        variant="secondary"
        className={styles.toggle}
        aria-expanded={expanded}
        aria-controls={expanded ? detailsId : undefined}
        onClick={(event) => onExpand(book.id, event.currentTarget)}
      >
        상세보기 <Chevron />
      </Button>
      {expanded && (
        <div className={styles.details} id={detailsId}>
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
    </>
  )
})
