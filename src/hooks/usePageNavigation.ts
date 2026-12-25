import { useLayoutEffect, useRef, useState } from 'react'

function currentPage(): 'search' | 'favorites' {
  return location.hash === '#favorites' ? 'favorites' : 'search'
}

export function usePageNavigation() {
  const [page, setPage] = useState(currentPage)
  const positions = useRef({ search: 0, favorites: 0 })
  const previous = useRef(page)

  useLayoutEffect(() => {
    const restoration = history.scrollRestoration
    history.scrollRestoration = 'manual'
    function navigate() {
      const next = currentPage()
      if (previous.current === next) return
      positions.current[previous.current] = window.scrollY
      setPage(next)
    }
    window.addEventListener('hashchange', navigate)
    return () => {
      window.removeEventListener('hashchange', navigate)
      history.scrollRestoration = restoration
    }
  }, [])

  // Wait for the destination list to supply its height before restoring the offset.
  useLayoutEffect(() => {
    if (page === previous.current) return
    previous.current = page
    const top = positions.current[page]
    if (window.scrollY !== top) window.scrollTo({ top, behavior: 'instant' })
  }, [page])

  return page
}
