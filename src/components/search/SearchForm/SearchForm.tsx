import { useId, useRef, useState, type FocusEvent, type FormEvent, type KeyboardEvent } from 'react'
import { MAX_QUERY_LENGTH, type BookSearch, type SearchTarget } from '../../../books'
import { useSearchHistory } from '../../../hooks/useSearchHistory'
import { Button, IconButton } from '../../common/Button/Button'
import { CloseIcon, SearchIcon } from '../../common/Icons/Icons'
import { SearchHistory } from '../SearchHistory/SearchHistory'
import { TargetSelect } from '../TargetSelect/TargetSelect'
import styles from './SearchForm.module.css'

type SearchFormProps = {
  hasAdvancedSearch: boolean
  onSearch: (search: BookSearch | undefined) => void
}

export function SearchForm({ hasAdvancedSearch, onSearch }: SearchFormProps) {
  const { history, remember, remove, saveFailed } = useSearchHistory()
  const [general, setGeneral] = useState('')
  const [advanced, setAdvanced] = useState('')
  const [target, setTarget] = useState<SearchTarget>('title')
  const [panel, setPanel] = useState<'history' | 'advanced' | null>(null)
  const showAdvanced = panel === 'advanced'
  const historyVisible = panel === 'history' && history.length > 0
  const generalInput = useRef<HTMLInputElement>(null)
  const advancedButton = useRef<HTMLButtonElement>(null)
  const historyId = useId()
  const panelId = useId()

  function closePanel() {
    const trigger = showAdvanced ? advancedButton : generalInput
    trigger.current?.focus()
    setPanel(null)
  }

  function handleEscape(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key !== 'Escape' || event.nativeEvent.isComposing) return
    if (!showAdvanced && !historyVisible) return
    event.preventDefault()
    closePanel()
  }

  function handleBlur(event: FocusEvent<HTMLDivElement>) {
    if (!event.currentTarget.contains(event.relatedTarget)) setPanel(null)
  }

  function submit({ query, target }: BookSearch) {
    const trimmed = query.trim()
    const search = trimmed ? { query: trimmed, target } : undefined

    setPanel(null)
    setGeneral(search?.target ? '' : trimmed)
    setAdvanced(search?.target ? trimmed : '')
    setTarget(search?.target ?? 'title')

    if (search) remember(search)
    onSearch(search)
  }

  function submitAdvanced(event: FormEvent) {
    event.preventDefault()
    submit({ query: advanced, target })
    advancedButton.current?.focus()
  }

  return (
    <>
      <div className={styles.form} onKeyDown={handleEscape} onBlur={handleBlur}>
        <div className={styles.field} onBlur={handleBlur}>
          <form
            className={historyVisible ? styles.withHistory : styles.searchBar}
            onSubmit={(event) => {
              event.preventDefault()
              submit({ query: general })
            }}
          >
            <IconButton type="submit" aria-label="검색하기">
              <SearchIcon />
            </IconButton>
            <input
              ref={generalInput}
              type="search"
              aria-label="검색어"
              aria-controls={historyVisible ? historyId : undefined}
              maxLength={MAX_QUERY_LENGTH}
              placeholder="검색어를 입력하세요"
              value={general}
              onFocus={() => setPanel('history')}
              onClick={() => setPanel('history')}
              onChange={(event) => setGeneral(event.target.value)}
            />
          </form>
          {historyVisible && (
            <SearchHistory
              id={historyId}
              history={history}
              onSelect={(search) => {
                generalInput.current?.focus()
                submit(search)
              }}
              onRemove={(search) => {
                generalInput.current?.focus()
                remove(search)
              }}
            />
          )}
        </div>
        <button
          ref={advancedButton}
          type="button"
          className={styles.advancedButton}
          data-applied={hasAdvancedSearch}
          aria-expanded={showAdvanced}
          aria-controls={showAdvanced ? panelId : undefined}
          onClick={() => setPanel(showAdvanced ? null : 'advanced')}
        >
          상세검색
        </button>
        {showAdvanced && (
          <form
            className={styles.panel}
            id={panelId}
            aria-label="상세 검색"
            onSubmit={submitAdvanced}
          >
            <IconButton className={styles.close} aria-label="상세 검색 닫기" onClick={closePanel}>
              <CloseIcon />
            </IconButton>
            <div className={styles.fields}>
              <TargetSelect value={target} onChange={setTarget} />
              <input
                autoFocus
                aria-label="상세 검색어"
                maxLength={MAX_QUERY_LENGTH}
                placeholder="검색어 입력"
                value={advanced}
                onChange={(event) => setAdvanced(event.target.value)}
              />
            </div>
            <Button className={styles.submit} type="submit">
              검색하기
            </Button>
          </form>
        )}
      </div>
      {saveFailed && <p role="status">검색 기록을 저장할 수 없어 이 탭에서만 유지됩니다.</p>}
    </>
  )
}
