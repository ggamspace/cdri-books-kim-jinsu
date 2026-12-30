import type { ComponentPropsWithoutRef } from 'react'
import styles from './Button.module.css'

type NativeButton = ComponentPropsWithoutRef<'button'>
type ButtonProps = NativeButton & { variant?: 'primary' | 'secondary' }

export function Button({
  variant = 'primary',
  className = '',
  type = 'button',
  ...props
}: ButtonProps) {
  return (
    <button
      {...props}
      type={type}
      className={`${styles.button} ${styles[variant]} ${className}`.trim()}
    />
  )
}

export function IconButton({
  className = '',
  type = 'button',
  ...props
}: NativeButton & { 'aria-label': string }) {
  return <button {...props} type={type} className={`${styles.iconButton} ${className}`.trim()} />
}

export function ButtonLink({ className = '', ...props }: ComponentPropsWithoutRef<'a'>) {
  return <a {...props} className={`${styles.button} ${styles.primary} ${className}`.trim()} />
}
