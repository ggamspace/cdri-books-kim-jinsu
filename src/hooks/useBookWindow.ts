import { defaultRangeExtractor, useWindowVirtualizer, type Range } from '@tanstack/react-virtual'
import { useCallback, useLayoutEffect, useRef, useState } from 'react'
import type { Book } from '../books'
import { usePageActive } from '../components/common/PageSection'

const ROW_HEIGHT = 100
const OVERSCAN = 5

export function useBookWindow(books: Book[], expandedId?: string) {
  const active = usePageActive()
  // Reconnect after the page has restored its own scroll position in the layout phase.
  const [attached, setAttached] = useState(active)
  useLayoutEffect(() => setAttached(active), [active])
  const listRef = useRef<HTMLUListElement>(null)
  const [scrollMargin, setScrollMargin] = useState(0)
  const [focusedIndex, setFocusedIndex] = useState<number | null>(null)
  const enabled = typeof ResizeObserver !== 'undefined'

  // Keep keyboard focus mounted even if the user scrolls with the mouse.
  const rangeExtractor = useCallback(
    (range: Range) => {
      const indexes = defaultRangeExtractor(range)
      if (focusedIndex !== null && focusedIndex < range.count && !indexes.includes(focusedIndex)) {
        indexes.push(focusedIndex)
        indexes.sort((a, b) => a - b)
      }
      return indexes
    },
    [focusedIndex],
  )

  // A collapsed book and its open details have different measured heights.
  const getItemKey = useCallback(
    (index: number) => {
      const id = books[index].id
      return id === expandedId ? 'expanded:' + id : id
    },
    [books, expandedId],
  )

  const virtualizer = useWindowVirtualizer<HTMLLIElement>({
    enabled,
    // Detach the window while hidden so zero-height rows never replace measured sizes.
    getScrollElement: () => (active && attached ? window : null),
    // Read the restored window offset on attachment, never the other tab's initial offset.
    initialOffset: undefined,
    count: books.length,
    getItemKey,
    estimateSize: () => ROW_HEIGHT,
    overscan: OVERSCAN,
    scrollMargin,
    rangeExtractor,
  })

  useLayoutEffect(() => {
    const list = listRef.current
    if (!active || !enabled || !list) return
    let width = list.offsetWidth
    function updateLayout() {
      if (!list || !list.offsetWidth) return
      setScrollMargin(list.getBoundingClientRect().top + window.scrollY)
      if (width !== list.offsetWidth) {
        width = list.offsetWidth
        virtualizer.measure()
      }
    }
    updateLayout()
    const observer = new ResizeObserver(updateLayout)
    observer.observe(list)
    window.addEventListener('resize', updateLayout)
    return () => {
      observer.disconnect()
      window.removeEventListener('resize', updateLayout)
    }
  }, [active, enabled, virtualizer])

  const rows = !active
    ? []
    : enabled
      ? virtualizer
          .getVirtualItems()
          .map(({ index, start }) => ({ index, offset: start - scrollMargin }))
      : books.map((_, index) => ({ index, offset: undefined }))

  return {
    listRef,
    rows,
    height: active && enabled ? virtualizer.getTotalSize() : undefined,
    measure: enabled ? virtualizer.measureElement : undefined,
    setFocusedIndex,
  }
}
