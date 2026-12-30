import styles from './Icons.module.css'

export function SearchIcon() {
  return (
    <svg
      aria-hidden="true"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
    >
      <circle cx="10" cy="11" r="7.5" />
      <path d="m15.5 16.5 4.5 4.5" strokeLinecap="round" />
    </svg>
  )
}

export function CloseIcon({ size = 16 }: { size?: number }) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="square"
    >
      <path d="M5 5l14 14M19 5 5 19" />
    </svg>
  )
}

export function Chevron({ size = 16 }: { size?: number }) {
  return (
    <svg
      aria-hidden="true"
      className={styles.chevron}
      width={size}
      height={size}
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinejoin="round"
    >
      <path d="m2.5 5.5 5.5 5.4 5.5-5.4" />
    </svg>
  )
}

export function HeartIcon({ filled }: { filled: boolean }) {
  return (
    <svg
      aria-hidden="true"
      width="1em"
      height="1em"
      viewBox="0 0 24 24"
      fill={filled ? 'currentColor' : 'none'}
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinejoin="round"
    >
      <path d="M12 21C9.1 19.2 2 14 2 8.7 2 5.5 4.4 3 7.5 3 9.4 3 11 4 12 5.6 13 4 14.6 3 16.5 3 19.6 3 22 5.5 22 8.7 22 14 14.9 19.2 12 21Z" />
    </svg>
  )
}

export function EmptyBookIcon() {
  return (
    <svg aria-hidden="true" width="80" height="80" viewBox="0 0 80 80" fill="none">
      <circle cx="40" cy="40" r="40" fill="#71C7CD" />
      <path fill="#2A4A60" d="M25 18.5h4L26 61.5h-4c-5 0-5.5-8-3.8-12.5l3.2-27.5q.3-3 3.6-3Z" />
      <path fill="#FFCE3B" d="M28 18.5h27.5L62.5 49H26.25ZM26 59.5h36.5v2H25.75Z" />
      <path fill="#FFF" d="M22 49h39.5q-2.5 5.4 0 10.8H22c-4 0-4-10.8 0-10.8Z" />
      <path
        stroke="#E6EBEF"
        strokeWidth=".35"
        d="M20 51h41 M19.5 52.2h41 M19 53.4h41.5 M19 54.6h41.5 M19 55.8h41.5 M19.5 57h41 M20 58.2h41"
      />
    </svg>
  )
}
