import { useEffect, useRef } from 'react'
import { Button } from '../Button/Button'
import { usePageActive } from '../PageSection'
import styles from './LoadMore.module.css'

export function LoadMore({ onLoad }: { onLoad: () => void }) {
  const visible = usePageActive()
  const marker = useRef<HTMLDivElement>(null)
  const automatic = typeof IntersectionObserver !== 'undefined'

  useEffect(() => {
    const element = marker.current
    if (!visible || !automatic || !element) return

    // Observe once per batch, including a page containing only duplicates.
    let active = true
    const observer = new IntersectionObserver(
      (entries) => {
        if (
          !active ||
          !entries.some((entry) => entry.isIntersecting) ||
          element.closest('[hidden]')
        )
          return
        active = false
        observer.disconnect()
        onLoad()
      },
      { rootMargin: '0px 0px 160px' },
    )
    observer.observe(element)
    return () => {
      active = false
      observer.disconnect()
    }
  }, [visible, automatic, onLoad])

  if (!visible) return null
  return (
    <div className={styles.loadMore} ref={marker}>
      <Button variant="secondary" className={automatic ? styles.focusOnly : ''} onClick={onLoad}>
        더 보기
      </Button>
    </div>
  )
}
