import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'
import { createBooksMiddleware } from './server/books.ts'

export default defineConfig(({ mode }) => {
  const { KAKAO_REST_API_KEY } = loadEnv(mode, process.cwd(), 'KAKAO_REST_API_KEY')
  const books = createBooksMiddleware(KAKAO_REST_API_KEY?.trim() ?? '')

  return {
    plugins: [
      react(),
      {
        name: 'books-api',
        configureServer(server) {
          server.middlewares.use(books)
        },
        configurePreviewServer(server) {
          server.middlewares.use(books)
        },
      },
    ],
  }
})
