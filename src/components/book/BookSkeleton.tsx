import { PAGE_SIZE } from '../../books'
import listStyles from './BookList.module.css'
import coverStyles from './BookCover.module.css'
import styles from './BookRow.module.css'

export function BookSkeleton() {
  return (
    <div role="status" className={listStyles.bookList} aria-label="도서를 검색하고 있습니다.">
      {Array.from({ length: PAGE_SIZE }, (_, index) => (
        <div key={index} className={`${styles.bookRow} ${styles.skeleton}`} aria-hidden="true">
          <span className={coverStyles.bookCover} />
          <span className={styles.bookIdentity} />
          <span className={styles.rowPrice} />
          <span className={styles.rowPurchase} />
          <span className={styles.detailsToggle} />
        </div>
      ))}
    </div>
  )
}
