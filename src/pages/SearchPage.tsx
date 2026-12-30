import { TARGET_LABELS } from '../books'
import { Count } from '../components/common/ResultSummary/ResultSummary'
import { SearchForm } from '../components/search/SearchForm/SearchForm'
import { SearchResults } from '../components/search/SearchResults/SearchResults'
import { useBookSearch } from '../hooks/useBookSearch'

export function SearchPage() {
  const { search, runSearch, results } = useBookSearch()
  return (
    <>
      <h1 id="search-title">도서 검색</h1>
      <SearchForm hasAdvancedSearch={Boolean(search?.target)} onSearch={runSearch} />
      <Count
        label="도서 검색 결과"
        pending={Boolean(search && results.pending)}
        total={search ? results.data?.total : 0}
        detail={search?.target ? `${TARGET_LABELS[search.target]} · ${search.query}` : undefined}
      />
      <SearchResults search={search} results={results} />
    </>
  )
}
