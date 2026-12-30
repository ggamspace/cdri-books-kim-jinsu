import { useId, useRef, useState } from 'react'
import { TARGET_LABELS, type SearchTarget } from '../../../books'
import { Chevron } from '../../common/Icons/Icons'
import styles from './TargetSelect.module.css'

const targets = Object.keys(TARGET_LABELS) as SearchTarget[]

type TargetSelectProps = {
  value: SearchTarget
  onChange: (target: SearchTarget) => void
}

export function TargetSelect({ value, onChange }: TargetSelectProps) {
  const id = useId()
  const trigger = useRef<HTMLButtonElement>(null)
  const [open, setOpen] = useState(false)

  function choose(target: SearchTarget) {
    onChange(target)
    setOpen(false)
    trigger.current?.focus()
  }

  return (
    <div
      className={styles.targetSelect}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false)
      }}
    >
      <button
        ref={trigger}
        className={styles.targetTrigger}
        type="button"
        aria-label={`검색 조건 ${TARGET_LABELS[value]}`}
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        onClick={(event) => {
          event.currentTarget.focus()
          setOpen(!open)
        }}
      >
        {TARGET_LABELS[value]}
        <Chevron size={12} />
      </button>
      {open && (
        <ul className={styles.targetOptions} aria-label="검색 조건" id={id}>
          {targets.map((target) => (
            <li key={target}>
              <button
                type="button"
                aria-pressed={target === value}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => choose(target)}
              >
                {TARGET_LABELS[target]}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
