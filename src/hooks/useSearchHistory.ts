import { sameSearch, type BookSearch } from '../books'
import { HISTORY_KEY, addHistory, isHistoryItem } from '../storage'
import { usePersistentList } from './usePersistentList'

export function useSearchHistory() {
  const [history, setHistory, saveFailed] = usePersistentList(HISTORY_KEY, isHistoryItem)
  function remember(search: BookSearch) {
    setHistory((current) => addHistory(current, search))
  }
  function remove(search: BookSearch) {
    setHistory((current) => current.filter((item) => !sameSearch(item, search)))
  }
  return { history, remember, remove, saveFailed }
}
