import { useId, useRef, useState } from 'react'
import type { FormEvent, KeyboardEvent } from 'react'
import { MAX_QUERY_LENGTH } from '../../../books'
import type { BookSearch, SearchTarget } from '../../../books'

import { Button, IconButton } from '../../common/Button/Button'
import { CloseIcon, SearchIcon } from '../../common/Icons/Icons'
import { SearchHistory } from '../SearchHistory/SearchHistory'
import { TargetSelect } from '../TargetSelect/TargetSelect'
import styles from './SearchForm.module.css'

type SearchFormProps = {
  hasAdvancedSearch: boolean
  history: BookSearch[]
  onRemoveHistory: (search: BookSearch) => void
  onSearch: (search: BookSearch) => void
  onReset: () => void
}

export function SearchForm({
  history,
  hasAdvancedSearch,
  onRemoveHistory,
  onSearch,
  onReset,
}: SearchFormProps) {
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

  function closeAdvanced() {
    setPanel(null)
    advancedButton.current?.focus()
  }

  function submit(search: BookSearch) {
    const query = search.query.trim()
    if (!query) {
      setPanel(null)
      setGeneral('')
      setAdvanced('')
      setTarget('title')
      onReset()
      return
    }

    setPanel(null)
    setGeneral(search.target ? '' : query)
    setAdvanced(search.target ? query : '')
    setTarget(search.target ?? 'title')
    onSearch({ query, target: search.target })
  }

  function submitAdvanced(event: FormEvent) {
    event.preventDefault()
    submit({ query: advanced, target })
    advancedButton.current?.focus()
  }

  function handleEscape(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key !== 'Escape' || event.nativeEvent.isComposing) return
    if (!showAdvanced && !historyVisible) return
    event.preventDefault()
    if (showAdvanced) closeAdvanced()
    else {
      generalInput.current?.focus()
      setPanel(null)
    }
  }

  return (
    <div
      className={styles.searchTools}
      onKeyDown={handleEscape}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) {
          setPanel(null)
        }
      }}
    >
      <div
        className={
          historyVisible ? `${styles.searchField} ${styles.hasHistory}` : styles.searchField
        }
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget)) setPanel(null)
        }}
      >
        <form
          className={styles.generalSearch}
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
              onRemoveHistory(search)
            }}
          />
        )}
      </div>
      <button
        ref={advancedButton}
        type="button"
        className={styles.advancedTrigger}
        data-applied={hasAdvancedSearch}
        aria-expanded={showAdvanced}
        aria-controls={showAdvanced ? panelId : undefined}
        onClick={() => {
          setPanel(showAdvanced ? null : 'advanced')
        }}
      >
        상세검색
      </button>
      {showAdvanced && (
        <form
          className={styles.advancedPanel}
          id={panelId}
          aria-label="상세 검색"
          onSubmit={submitAdvanced}
        >
          <IconButton
            className={styles.advancedClose}
            aria-label="상세 검색 닫기"
            onClick={closeAdvanced}
          >
            <CloseIcon />
          </IconButton>
          <div className={styles.advancedFields}>
            <TargetSelect value={target} onChange={setTarget} />
            <input
              autoFocus
              className={styles.advancedInput}
              aria-label="상세 검색어"
              maxLength={MAX_QUERY_LENGTH}
              placeholder="검색어 입력"
              value={advanced}
              onChange={(event) => setAdvanced(event.target.value)}
            />
          </div>
          <Button type="submit">검색하기</Button>
        </form>
      )}
    </div>
  )
}
