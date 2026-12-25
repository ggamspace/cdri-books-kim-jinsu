import { useCallback, useEffect, useRef, useState } from 'react'
import { readList } from '../storage'

export function usePersistentList<T>(key: string, isItem: (value: unknown) => value is T) {
  const [items, setItems] = useState(() => readList(key, isItem))
  const [saveFailed, setSaveFailed] = useState(false)
  const latest = useRef(items)

  useEffect(() => {
    function sync(event: StorageEvent) {
      if (event.storageArea !== localStorage || (event.key !== key && event.key !== null)) return
      latest.current = readList(key, isItem)
      setItems(latest.current)
      setSaveFailed(false)
    }
    window.addEventListener('storage', sync)
    return () => window.removeEventListener('storage', sync)
  }, [key, isItem])

  // Only write local edits. A storage event from another tab should never trigger a write back.
  const update = useCallback(
    (change: (current: T[]) => T[]) => {
      const next = change(latest.current)
      latest.current = next
      setItems(next)
      try {
        localStorage.setItem(key, JSON.stringify(next))
        setSaveFailed(false)
      } catch {
        setSaveFailed(true)
      }
    },
    [key],
  )
  return [items, update, saveFailed] as const
}
