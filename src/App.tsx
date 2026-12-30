import { FavoritesProvider } from './components/book/FavoritesProvider'
import { BackToTop } from './components/common/BackToTop/BackToTop'
import { PageSection } from './components/common/PageSection'
import { usePageNavigation } from './hooks/usePageNavigation'
import { FavoritesPage } from './pages/FavoritesPage'
import { SearchPage } from './pages/SearchPage'
import styles from './App.module.css'

export function App() {
  const page = usePageNavigation()
  const showFavorites = page === 'favorites'

  return (
    <>
      <header className={styles.siteHeader} data-page={page}>
        <a className={styles.brand} href="#search">
          CERTICOS BOOKS
        </a>
        <nav aria-label="주 메뉴">
          <a href="#search" aria-current={!showFavorites ? 'page' : undefined}>
            도서 검색
          </a>
          <a href="#favorites" aria-current={showFavorites ? 'page' : undefined}>
            내가 찜한 책
          </a>
        </nav>
      </header>
      <main className={styles.workspace}>
        <FavoritesProvider>
          <PageSection active={!showFavorites} aria-labelledby="search-title">
            <SearchPage />
          </PageSection>
          <PageSection
            className={styles.favorites}
            active={showFavorites}
            aria-label="내가 찜한 책"
          >
            <FavoritesPage />
          </PageSection>
        </FavoritesProvider>
      </main>
      <BackToTop />
    </>
  )
}
