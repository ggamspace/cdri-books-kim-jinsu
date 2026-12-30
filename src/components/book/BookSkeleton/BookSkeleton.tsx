import { PAGE_SIZE } from '../../../books'
import listStyles from '../BookList/BookList.module.css'
import layout from '../bookLayout.module.css'
import styles from './BookSkeleton.module.css'

export function BookSkeleton() {
  return (
    <div
      role="status"
      className={`${listStyles.list} ${styles.skeleton}`}
      aria-label="도서를 검색하고 있습니다."
    >
      {Array.from({ length: PAGE_SIZE }, (_, index) => (
        <div key={index} className={layout.row} aria-hidden="true">
          <span className={layout.cover} />
          <span className={styles.info} />
          <span className={styles.price} />
          <span className={styles.buy} />
          <span className={styles.toggle} />
        </div>
      ))}
    </div>
  )
}
