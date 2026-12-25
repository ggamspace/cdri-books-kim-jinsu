import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { once } from 'node:events'
import test from 'node:test'
import { createBooksMiddleware } from '../server/books.ts'
import { documentFor, result } from './fixtures.mjs'

async function useServer(t, middleware) {
  const server = createServer((request, response) => {
    void middleware(request, response, () => {
      response.writeHead(404).end()
    })
  })
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  t.after(
    () =>
      new Promise((resolve, reject) =>
        server.close((error) => (error ? reject(error) : resolve())),
      ),
  )
  const origin = `http://127.0.0.1:${server.address().port}`
  return (url, options) => fetch(origin + url, options)
}

test('키는 upstream 헤더에서만 사용하고 검색 조건·페이지를 올바르게 전달한다', async (t) => {
  const request = await useServer(
    t,
    createBooksMiddleware('unit-key', async (url, init) => {
      assert.equal(url.origin + url.pathname, 'https://dapi.kakao.com/v3/search/book')
      assert.deepEqual(Object.fromEntries(url.searchParams), {
        query: '노르웨이 숲',
        page: '2',
        size: '10',
        target: 'title',
      })
      assert.equal(init.headers.Authorization, 'KakaoAK unit-key')
      return result(
        [documentFor(1), documentFor(1), { ...documentFor(2), url: 'javascript:alert(1)' }],
        21,
        false,
      )
    }),
  )
  const params = new URLSearchParams({ query: ' 노르웨이 숲 ', page: '2', target: 'title' })
  const response = await request(`/api/books?${params}`)
  assert.equal(response.status, 200)
  assert.equal(response.headers.get('cache-control'), 'no-store')
  const raw = await response.text()
  const data = JSON.parse(raw)
  assert.equal(data.books.length, 2)
  assert.equal(data.books[1].url, '')
  assert.equal(data.total, 21)
  assert.equal(data.hasNext, true)
  assert.ok(!raw.includes('unit-key'))
})

test('빈 결과와 Kakao 페이지 상한을 처리한다', async (t) => {
  const request = await useServer(
    t,
    createBooksMiddleware('unit-key', async () => result([], 0, false)),
  )
  const response = await request('/api/books?query=empty&page=50')
  assert.equal(response.status, 200)
  assert.deepEqual(await response.json(), { books: [], total: 0, hasNext: false })
})

test('잘못된 입력과 설정 누락에서 upstream을 사용하지 않는다', async (t) => {
  const request = await useServer(
    t,
    createBooksMiddleware('', () => assert.fail('unexpected upstream call')),
  )
  for (const url of [
    '/api/books?query=%20',
    '/api/books?query=x&page=51',
    '/api/books?query=x&target=person&page=51',
    '/api/books?query=x&target=isbn',
  ]) {
    assert.equal((await request(url)).status, 400)
  }
  const wrongMethod = await request('/api/books?query=abc', { method: 'POST' })
  assert.equal(wrongMethod.status, 405)
  assert.equal(wrongMethod.headers.get('allow'), 'GET')
  assert.equal((await request('/api/books?query=abc')).status, 503)
  assert.equal((await request('/other')).status, 404)
})

test('일반 검색과 모든 상세검색은 마지막 페이지에서만 실제 조회 한도를 알린다', async (t) => {
  const request = await useServer(
    t,
    createBooksMiddleware('unit-key', async (url) => {
      const params = url.searchParams
      const pageable = params.has('target') ? 15 : undefined
      return Response.json({
        documents: [documentFor(1)],
        meta: { total_count: 1200, pageable_count: pageable, is_end: false },
      })
    }),
  )
  for (const [target, finalPage, limit] of [
    ['', 50, 500],
    ['title', 2, 15],
    ['person', 2, 15],
    ['publisher', 2, 15],
  ]) {
    const path = '/api/books?query=책' + (target ? '&target=' + target : '') + '&page='
    const before = await (await request(path + (finalPage - 1))).json()
    assert.equal(before.hasNext, true)
    assert.equal(before.limit, undefined)
    const last = await (await request(path + finalPage)).json()
    assert.equal(last.hasNext, false)
    assert.equal(last.total, 1200)
    assert.equal(last.limit, limit)
  }
})

test('요청 한도, upstream 실패, 잘못된 본문을 안정된 오류로 변환한다', async (t) => {
  const request = await useServer(
    t,
    createBooksMiddleware('unit-key', async (url) => {
      switch (url.searchParams.get('query')) {
        case 'quota':
          return new Response('upstream details', { status: 429 })
        case 'rejected':
          return new Response('upstream details', { status: 401 })
        case 'network':
          throw new Error('upstream details')
        default:
          return Response.json({ documents: 'invalid' })
      }
    }),
  )
  for (const [query, status] of [
    ['quota', 429],
    ['rejected', 502],
    ['network', 502],
    ['malformed', 502],
  ]) {
    const response = await request(`/api/books?query=${query}`)
    assert.equal(response.status, status)
    assert.ok(!(await response.text()).includes('upstream details'))
  }
})

test('저자명은 요청한 페이지만 person으로 조회하고 카카오의 결과와 총건수를 사용한다', async (t) => {
  const calls = []
  const request = await useServer(
    t,
    createBooksMiddleware('unit-key', async (url) => {
      const params = Object.fromEntries(url.searchParams)
      calls.push(params)
      const book = { ...documentFor(Number(params.page)), authors: ['에이 라이터'] }
      return result([book], 792, false)
    }),
  )
  const path = '/api/books?target=person&query=' + encodeURIComponent('A   Writer') + '&page='
  const first = await (await request(path + 1)).json()
  assert.deepEqual(calls, [{ target: 'person', query: 'A   Writer', page: '1', size: '10' }])
  assert.equal(first.total, 792)
  assert.deepEqual(first.books[0].authors, ['에이 라이터'])
  assert.equal(first.hasNext, true)
  const second = await (await request(path + 2)).json()
  assert.equal(calls.length, 2)
  assert.deepEqual(calls[1], { target: 'person', query: 'A   Writer', page: '2', size: '10' })
  assert.equal(second.books[0].title, '검증 도서 2')
})

test('저자명이 0건이거나 오류가 발생해도 일반 검색을 추가로 요청하지 않는다', async (t) => {
  const calls = []
  const request = await useServer(
    t,
    createBooksMiddleware('unit-key', async (url) => {
      calls.push(url.searchParams.get('target'))
      return url.searchParams.get('query') === '실패'
        ? new Response(null, { status: 429 })
        : result([])
    }),
  )
  const empty = await request('/api/books?target=person&query=무라카미')
  assert.deepEqual(await empty.json(), { books: [], total: 0, hasNext: false })
  assert.equal((await request('/api/books?target=person&query=실패')).status, 429)
  assert.deepEqual(calls, ['person', 'person'])
})
