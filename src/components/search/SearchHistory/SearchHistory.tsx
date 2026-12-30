import { TARGET_LABELS, type BookSearch } from '../../../books'
import { IconButton } from '../../common/Button/Button'
import { CloseIcon } from '../../common/Icons/Icons'
import styles from './SearchHistory.module.css'

function historyLabel(search: BookSearch) {
  return search.target ? `${TARGET_LABELS[search.target]} · ${search.query}` : search.query
}

type HistoryProps = {
  id: string
  history: BookSearch[]
  onSelect: (search: BookSearch) => void
  onRemove: (search: BookSearch) => void
}

export function SearchHistory({ id, history, onSelect, onRemove }: HistoryProps) {
  return (
    <ul className={styles.history} id={id} aria-label="검색 기록">
      {history.map((search) => (
        <li key={JSON.stringify([search.target, search.query])}>
          <button type="button" className={styles.historySearch} onClick={() => onSelect(search)}>
            {historyLabel(search)}
          </button>
          <IconButton
            className={styles.closeIcon}
            aria-label={`${historyLabel(search)} 기록 삭제`}
            onClick={() => onRemove(search)}
          >
            <CloseIcon size={24} />
          </IconButton>
        </li>
      ))}
    </ul>
  )
}
