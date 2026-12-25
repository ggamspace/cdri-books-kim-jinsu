import { createContext, useContext, type ComponentProps } from 'react'

const ActivePage = createContext(true)

export function usePageActive() {
  return useContext(ActivePage)
}

export function PageSection({ active, ...props }: ComponentProps<'section'> & { active: boolean }) {
  return (
    <ActivePage.Provider value={active}>
      <section {...props} hidden={!active} />
    </ActivePage.Provider>
  )
}
