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
      <circle cx="10.5" cy="10.5" r="8" />
      <path d="m16.5 16.5 5 5" strokeLinecap="round" />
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
      <circle cx="40" cy="40" r="40" fill="#72C5CB" />
      <path fill="#263B52" d="M24 19h6l-3 41h-5c-3 0-5-2-5-6l4-32c.2-2 1-3 3-3Z" />
      <path fill="#FFD34C" d="M28 19h26c1.1 0 1.8.8 2 2l6 27c.2 1-.5 1.6-1.5 1.6H25L28 19Z" />
      <path fill="#FFF" d="M23 49h37c-1.3 2.4-1.3 6.2 0 9H23c-4.4 0-4.4-9 0-9Z" />
      <path fill="#FFD34C" d="M25 58h36a1 1 0 1 1 0 2H25v-2Z" />
    </svg>
  )
}
