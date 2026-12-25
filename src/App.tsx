import { PageSection } from './components/common/PageSection'
import { usePageNavigation } from './hooks/usePageNavigation'
import { BackToTop } from './components/common/BackToTop'
import { FavoritesPage } from './pages/FavoritesPage'
import { SearchPage } from './pages/SearchPage'
import { useFavorites } from './hooks/useFavorites'
import styles from './App.module.css'

export function App() {
  const page = usePageNavigation()
  const showFavorites = page === 'favorites'
  const { saved, favorites, toggleFavorite, saveFailed } = useFavorites()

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
        {saveFailed && <p role="status">찜 목록을 저장할 수 없어 이 탭에서만 유지됩니다.</p>}
        <PageSection active={!showFavorites} aria-labelledby="search-title">
          <SearchPage favorites={favorites} onToggle={toggleFavorite} />
        </PageSection>
        <PageSection className={styles.favorites} active={showFavorites} aria-label="내가 찜한 책">
          <FavoritesPage books={saved} favorites={favorites} onToggle={toggleFavorite} />
        </PageSection>
      </main>
      <BackToTop className={styles.backToTop} />
    </>
  )
}
