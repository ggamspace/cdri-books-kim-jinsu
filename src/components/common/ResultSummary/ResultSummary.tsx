import { formatCount } from '../../../utils/format'
import { EmptyBookIcon } from '../Icons/Icons'
import styles from './ResultSummary.module.css'

type CountProps = { label: string; total: number | undefined; pending?: boolean; detail?: string }
export function Count({ label, total, pending, detail }: CountProps) {
  return (
    <p className={styles.count} aria-live="polite">
      {label}{' '}
      {pending ? (
        <span>검색 중…</span>
      ) : total !== undefined ? (
        <span>
          총 <strong>{formatCount(total)}</strong>건
        </span>
      ) : null}
      {detail && (
        <span className={styles.searchCondition} title={detail}>
          {detail}
        </span>
      )}
    </p>
  )
}

export function EmptyState({ children }: { children: string }) {
  return (
    <div className={styles.emptyState} role="status">
      <EmptyBookIcon />
      <p>{children}</p>
    </div>
  )
}
