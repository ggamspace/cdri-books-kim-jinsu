import { useEffect, useState } from 'react'
import { IconButton } from '../Button/Button'
import styles from './BackToTop.module.css'

const SHOW_AFTER_PX = 500

export function BackToTop() {
  const [visible, setVisible] = useState(() => window.scrollY >= SHOW_AFTER_PX)

  useEffect(() => {
    function update() {
      setVisible(window.scrollY >= SHOW_AFTER_PX)
    }
    window.addEventListener('scroll', update, { passive: true })
    return () => window.removeEventListener('scroll', update)
  }, [])

  if (!visible) return null
  return (
    <IconButton
      className={styles.backToTop}
      aria-label="맨 위로 이동"
      title="맨 위로 이동"
      onClick={() => {
        const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
        document
          .querySelector<HTMLElement>('nav a[aria-current="page"]')
          ?.focus({ preventScroll: true })
        window.scrollTo({ top: 0, behavior: reducedMotion ? 'instant' : 'smooth' })
      }}
    >
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path
          d="M5 11 12 4l7 7M12 4v16"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </IconButton>
  )
}
