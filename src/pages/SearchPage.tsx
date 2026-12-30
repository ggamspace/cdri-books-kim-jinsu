import { TARGET_LABELS } from '../books'
import type { BookActions } from '../components/book/BookList/BookList'
import { Count } from '../components/common/ResultSummary/ResultSummary'
import { SearchForm } from '../components/search/SearchForm/SearchForm'
import { SearchResults } from '../components/search/SearchResults/SearchResults'
import { useBookSearch } from '../hooks/useBookSearch'
import { useSearchHistory } from '../hooks/useSearchHistory'

export function SearchPage({ favorites, onToggle }: BookActions) {
  const state = useBookSearch()
  const { history, remember, remove, saveFailed } = useSearchHistory()
  return (
    <>
      <h1 id="search-title">도서 검색</h1>
      <SearchForm
        history={history}
        onReset={state.resetSearch}
        hasAdvancedSearch={Boolean(state.search?.target)}
        onRemoveHistory={remove}
        onSearch={(search) => {
          remember(search)
          state.runSearch(search)
        }}
      />
      {saveFailed && <p role="status">검색 기록을 저장할 수 없어 이 탭에서만 유지됩니다.</p>}
      <Count
        label="도서 검색 결과"
        pending={Boolean(state.search && state.result.isPending)}
        total={state.search ? state.result.data?.pages[0].total : 0}
        detail={
          state.search?.target
            ? `${TARGET_LABELS[state.search.target]} · ${state.search.query}`
            : undefined
        }
      />
      <SearchResults state={state} favorites={favorites} onToggle={onToggle} />
    </>
  )
}
