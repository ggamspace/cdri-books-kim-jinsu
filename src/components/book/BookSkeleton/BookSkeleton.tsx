import { PAGE_SIZE } from '../../../books'
import styles from './BookSkeleton.module.css'

export function BookSkeleton() {
  return (
    <div role="status" className={styles.list} aria-label="도서를 검색하고 있습니다.">
      {Array.from({ length: PAGE_SIZE }, (_, index) => (
        <div key={index} className={styles.skeleton} aria-hidden="true">
          <span className={styles.cover} />
          <span className={styles.identity} />
          <span className={styles.price} />
          <span className={styles.purchase} />
          <span className={styles.toggle} />
        </div>
      ))}
    </div>
  )
}
