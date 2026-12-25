import { createServer } from 'vite'
import react from '@vitejs/plugin-react'
import { createBooksMiddleware } from '../server/books.ts'
import { fixtureFetch } from './fixtures.mjs'

const server = await createServer({
  configFile: false,
  cacheDir: 'node_modules/.vite-browser-test',
  plugins: [
    react(),
    {
      name: 'test-books-api',
      transformIndexHtml(html) {
        return html
          .replace('<title>CDRI 도서 검색</title>', '<title>CDRI · 테스트 화면</title>')
          .replace(
            '<body>',
            `<body>
            <aside style="padding:10px 16px;text-align:center;background:#eef4ff;color:#23488b;font-size:14px">
              <strong>테스트용 데이터</strong> · ‘검증’ 검색 → 12권 · ‘없음’ → 빈 결과 · ‘실패’ → 오류 안내
            </aside>`,
          )
      },
      configureServer(vite) {
        vite.middlewares.use(createBooksMiddleware('test-only', fixtureFetch))
      },
    },
  ],
  server: { host: '127.0.0.1', port: 4174, strictPort: true },
})
await server.listen()
server.printUrls()
