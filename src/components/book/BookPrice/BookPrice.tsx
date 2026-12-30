import type { Book } from '../../../books'
import { formatPrice } from '../../../utils/format'
import styles from './BookPrice.module.css'

export function BookPrice({ book, detailed = false }: { book: Book; detailed?: boolean }) {
  const displayPrice = formatPrice(book.salePrice ?? book.price)
  const discounted = book.salePrice !== null && book.price !== null && book.salePrice < book.price

  if (!detailed) return <strong className={styles.rowPrice}>{displayPrice}</strong>
  return (
    <dl className={styles.details}>
      {discounted && (
        <div>
          <dt>원가</dt>
          <dd>
            <s>{formatPrice(book.price)}</s>
          </dd>
        </div>
      )}
      <div>
        <dt>{discounted ? '할인가' : '판매가'}</dt>
        <dd>
          <strong>{displayPrice}</strong>
        </dd>
      </div>
    </dl>
  )
}
