import { defaultRangeExtractor, useWindowVirtualizer, type Range } from '@tanstack/react-virtual'
import { useCallback, useLayoutEffect, useRef, useState } from 'react'
import type { Book } from '../books'
import { usePageActive } from '../components/common/PageSection'

const OVERSCAN = 5

function estimateRowHeight() {
  return window.innerWidth <= 530 ? 125 : 100
}

export function useBookWindow(books: Book[], expandedId?: string) {
  const active = usePageActive()
  const [attached, setAttached] = useState(active)
  useLayoutEffect(() => setAttached(active), [active])
  const listRef = useRef<HTMLUListElement>(null)
  const [scrollMargin, setScrollMargin] = useState(0)
  const [rowHeight, setRowHeight] = useState(estimateRowHeight)
  const resizeAnchor = useRef<{ index: number; key: string; offset: number } | null>(null)
  const [focusedIndex, setFocusedIndex] = useState<number | null>(null)
  const enabled = typeof ResizeObserver !== 'undefined'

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

  const getItemKey = useCallback(
    (index: number) => {
      const id = books[index].id
      return id === expandedId ? 'expanded:' + id : id
    },
    [books, expandedId],
  )

  const virtualizer = useWindowVirtualizer<HTMLLIElement, string>({
    enabled,
    getScrollElement: () => (active && attached ? window : null),
    initialOffset: undefined,
    count: books.length,
    getItemKey,
    estimateSize: () => rowHeight,
    overscan: OVERSCAN,
    scrollMargin,
    rangeExtractor,
  })

  useLayoutEffect(() => {
    const list = listRef.current
    if (!active || !enabled || !list) return

    const anchor = resizeAnchor.current
    resizeAnchor.current = null
    if (
      anchor &&
      anchor.index < virtualizer.options.count &&
      virtualizer.options.getItemKey(anchor.index) === anchor.key
    ) {
      const position = virtualizer.getOffsetForIndex(anchor.index, 'start')
      if (position) window.scrollTo({ top: position[0] + anchor.offset, behavior: 'instant' })
    }

    function updateLayout() {
      if (!list || !list.offsetWidth) return
      const top = window.scrollY
      const margin = list.getBoundingClientRect().top + top
      const height = estimateRowHeight()
      if (height === rowHeight && margin === scrollMargin) return

      const item = virtualizer.getVirtualItemForOffset(top)
      if (item && top >= item.start && top < item.end && scrollMargin > 0) {
        resizeAnchor.current = { index: item.index, key: item.key, offset: top - item.start }
      }
      setScrollMargin(margin)
      if (height === rowHeight) return
      setRowHeight(height)
      virtualizer.measure()
    }

    updateLayout()
    const observer = new ResizeObserver(updateLayout)
    observer.observe(list)
    window.addEventListener('resize', updateLayout)
    return () => {
      observer.disconnect()
      window.removeEventListener('resize', updateLayout)
    }
  }, [active, enabled, virtualizer, rowHeight, scrollMargin])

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
