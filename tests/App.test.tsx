import { onlineManager, QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, expect, test, vi } from 'vitest'
import { App } from '../src/App'
import { FavoritesProvider } from '../src/components/book/FavoritesProvider'
import { BookList } from '../src/components/book/BookList/BookList'
import type { Book } from '../src/books'
import { FAVORITES_KEY } from '../src/storage'

function book(id: string, salePrice = 13300): Book {
  return {
    id,
    title: '도서 ' + id,
    authors: ['김작가'],
    contents: '소개 ' + id,
    price: 16000,
    salePrice,
    thumbnail: '',
    url: 'https://example.com/books/' + id,
  }
}

function page(books: Book[], total = books.length, hasNext = false) {
  return Response.json({ books, total, hasNext })
}

function mockScroll() {
  let notify: ((entries: { isIntersecting: boolean }[]) => void) | undefined
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      constructor(private callback: NonNullable<typeof notify>) {}
      observe() {
        notify = this.callback
      }
      disconnect() {
        if (notify === this.callback) notify = undefined
      }
    },
  )

  return async () => {
    await screen.findByRole('button', { name: '더 보기' })
    const intersect = notify!
    await act(async () => {
      intersect([{ isIntersecting: true }])
      intersect([{ isIntersecting: true }])
    })
  }
}

function start() {
  const request = vi.fn<typeof fetch>()
  vi.stubGlobal('fetch', request)
  const user = userEvent.setup()
  const client = new QueryClient({ defaultOptions: { queries: { gcTime: Infinity } } })
  const view = render(
    <QueryClientProvider client={client}>
      <App />
    </QueryClientProvider>,
  )
  const input = screen.getByRole('searchbox')
  async function search(query: string) {
    await user.clear(input)
    await user.type(input, query + '{Enter}')
  }
  return { user, input, request, search, unmount: view.unmount }
}

afterEach(() => {
  cleanup()
  onlineManager.setOnline(true)
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  localStorage.clear()
  window.history.replaceState(null, '', '/')
})

test('공백은 검색을 초기화하고 입력을 확정했을 때만 요청한다', async () => {
  const { user, input, request } = start()
  await user.type(input, '  {Enter}')
  expect(screen.queryByRole('alert')).toBeNull()
  expect((input as HTMLInputElement).value).toBe('')
  expect(screen.getByText('0')).toBeTruthy()
  await user.type(input, '  숲  ')
  expect(request).not.toHaveBeenCalled()
  request.mockResolvedValueOnce(page([]))
  await user.keyboard('{Enter}')
  expect(request).toHaveBeenCalledTimes(1)
  expect(String(request.mock.calls[0][0])).toBe(
    '/api/books?query=' + encodeURIComponent('숲') + '&page=1',
  )
  expect(await screen.findByText('검색된 결과가 없습니다.')).toBeTruthy()
})

test('상세 검색과 일반 검색이 서로 초기화되고 검색 기록은 조건까지 보존한다', async () => {
  const { user, input, search, request } = start()
  request.mockImplementation(async () => page([book('1')]))
  await user.type(input, '작성 중')
  const open = screen.getByRole('button', { name: '상세검색' })
  await user.click(open)
  await user.click(screen.getByRole('button', { name: /^검색 조건 / }))
  await user.click(screen.getByRole('button', { name: '출판사' }))
  await user.type(screen.getByLabelText('상세 검색어'), '민음사{Enter}')
  await screen.findByRole('heading', { name: '도서 1' })
  expect((input as HTMLInputElement).value).toBe('')
  expect(screen.getByText('출판사 · 민음사')).toBeTruthy()
  expect(open.dataset.applied).toBe('true')
  expect(String(request.mock.calls[0][0])).toContain('target=publisher')
  await search('민음사')
  expect(screen.queryByText('출판사 · 민음사')).toBeNull()
  expect(open.dataset.applied).toBe('false')
  expect(String(request.mock.calls[1][0])).not.toContain('target=')
  await user.click(open)
  expect(screen.getByRole('button', { name: /^검색 조건 / }).textContent).toBe('제목')
  expect((screen.getByLabelText('상세 검색어') as HTMLInputElement).value).toBe('')
  await user.keyboard('{Escape}')
  await user.click(input)
  await user.click(screen.getByRole('button', { name: '출판사 · 민음사 기록 삭제' }))
  expect(screen.queryByRole('button', { name: '출판사 · 민음사' })).toBeNull()
  expect(screen.getByRole('button', { name: '민음사' })).toBeTruthy()
})

test('목록 끝에서 다음 도서를 한 번만 추가하고 중복을 제거하며 열린 상세를 유지한다', async () => {
  const scrollToEnd = mockScroll()
  const { user, request, search } = start()
  request
    .mockResolvedValueOnce(page([book('1'), book('2')], 3, true))
    .mockResolvedValueOnce(page([book('2'), book('3')], 3))
  await search('책')
  const first = await screen.findByRole('heading', { name: '도서 1' })
  await user.click(within(first.closest('li')!).getByRole('button', { name: '상세보기' }))
  expect(request).toHaveBeenCalledTimes(1)
  await scrollToEnd()
  await screen.findByRole('heading', { name: '도서 3' })
  expect(screen.getByRole('heading', { name: '도서 1' })).toBe(first)
  expect(screen.getByText('소개 1')).toBeTruthy()
  expect(screen.getAllByRole('listitem')).toHaveLength(3)
  expect(screen.queryByRole('button', { name: '더 보기' })).toBeNull()
  await search('책')
  expect(screen.getAllByRole('listitem')).toHaveLength(3)
  expect(request).toHaveBeenCalledTimes(2)
})

test('중복 도서만 있는 페이지 다음에도 남은 결과를 불러온다', async () => {
  const scrollToEnd = mockScroll()
  const { request, search } = start()
  request
    .mockResolvedValueOnce(page([book('1')], 2, true))
    .mockResolvedValueOnce(page([book('1')], 2, true))
    .mockResolvedValueOnce(page([book('2')], 2))
  await search('소설')
  await scrollToEnd()
  await scrollToEnd()
  await screen.findByRole('heading', { name: '도서 2' })
  expect(screen.getAllByRole('listitem')).toHaveLength(2)
  expect(request).toHaveBeenCalledTimes(3)
})

test('찜 목록은 서버 요청 없이 10권씩 이어서 표시한다', async () => {
  const scrollToEnd = mockScroll()
  const saved = Array.from({ length: 21 }, (_, index) => book(String(index + 1)))
  localStorage.setItem(FAVORITES_KEY, JSON.stringify(saved))
  const { request, user } = start()
  await user.click(screen.getByRole('link', { name: '내가 찜한 책' }))
  await screen.findByRole('heading', { name: '도서 1' })
  expect(screen.getAllByRole('listitem')).toHaveLength(10)
  await scrollToEnd()
  expect(screen.getAllByRole('listitem')).toHaveLength(20)
  await scrollToEnd()
  expect(screen.getAllByRole('listitem')).toHaveLength(21)
  expect(screen.queryByRole('button', { name: '더 보기' })).toBeNull()
  expect(request).not.toHaveBeenCalled()
})

test('한 번에 한 권의 상세만 열고 구매는 새 탭에서 진행한다', async () => {
  const { user, request, search } = start()
  request.mockResolvedValueOnce(page([book('1'), book('2')]))
  await search('책')
  const buttons = await screen.findAllByRole('button', { name: /상세보기/ })
  await user.click(buttons[0])
  expect(screen.getByText('소개 1')).toBeTruthy()
  await user.click(buttons[1])
  expect(screen.queryByText('소개 1')).toBeNull()
  const row = screen.getByText('소개 2').closest('li')!
  const link = within(row).getByRole('link', { name: '구매하기' })
  expect(link.getAttribute('target')).toBe('_blank')
  expect(link.getAttribute('href')).toBe('https://example.com/books/2')
})

test('찜 화면에서 해제하면 검색 결과의 하트만 바뀌고 상세보기는 유지된다', async () => {
  const { user, request, search } = start()
  request.mockResolvedValueOnce(page([book('1')]))
  await search('소설')
  await user.click(await screen.findByRole('button', { name: '상세보기' }))
  await user.click(screen.getByRole('button', { name: '도서 1 찜하기', pressed: false }))

  await user.click(screen.getByRole('link', { name: '내가 찜한 책' }))
  await user.click(screen.getByRole('button', { name: '도서 1 찜하기', pressed: true }))
  expect(screen.getByText('찜한 책이 없습니다.')).toBeTruthy()

  await user.click(screen.getByRole('link', { name: '도서 검색' }))
  expect(screen.getByRole('button', { name: '도서 1 찜하기', pressed: false })).toBeTruthy()
  expect(screen.getByText('소개 1')).toBeTruthy()
  expect(request).toHaveBeenCalledTimes(1)
})

test('찜 당시 가격은 재검색과 앱 재시작 뒤에도 보존된다', async () => {
  const { user, request, search, unmount } = start()
  request.mockResolvedValueOnce(page([book('1')])).mockResolvedValueOnce(page([book('1', 9000)]))
  await search('첫 가격')
  await user.click(await screen.findByRole('button', { name: '도서 1 찜하기' }))
  await search('바뀐 가격')
  await screen.findByText('9,000원')
  unmount()
  const next = start()
  await next.user.click(screen.getByRole('link', { name: '내가 찜한 책' }))
  expect(await screen.findByText('13,300원')).toBeTruthy()
  expect(next.request).not.toHaveBeenCalled()
})

test('첫 요청이 실패하면 같은 조건으로 다시 시도할 수 있다', async () => {
  const { user, request, search } = start()
  request
    .mockResolvedValueOnce(Response.json({ message: '일시적인 오류' }, { status: 502 }))
    .mockResolvedValueOnce(page([book('1')]))
  await search('책')
  expect((await screen.findByRole('alert')).textContent).toContain('일시적인 오류')
  expect(screen.queryByText('0', { selector: 'strong' })).toBeNull()
  expect(screen.queryByText('검색된 결과가 없습니다.')).toBeNull()
  await user.click(screen.getByRole('button', { name: '다시 시도' }))
  await screen.findByRole('heading', { name: '도서 1' })
  expect(screen.getByText('1', { selector: 'strong' }).parentElement?.textContent).toBe('총 1건')
  expect(request).toHaveBeenCalledTimes(2)
})

test('성공한 빈 응답과 검색 전에는 총 0건을 표시한다', async () => {
  const { request, search } = start()
  expect(screen.getByText('0', { selector: 'strong' }).parentElement?.textContent).toBe('총 0건')
  request.mockResolvedValueOnce(page([]))
  await search('없는 책')
  await screen.findByText('검색된 결과가 없습니다.')
  expect(screen.getByText('0', { selector: 'strong' }).parentElement?.textContent).toBe('총 0건')
  expect(screen.queryByRole('alert')).toBeNull()
})

test('조회 한도에 도달하면 첫 응답의 총건수를 유지하고 목록 끝에 한도를 안내한다', async () => {
  const scrollToEnd = mockScroll()
  const { request, search } = start()
  request
    .mockResolvedValueOnce(page([book('1')], 1200, true))
    .mockResolvedValueOnce(
      Response.json({ books: [book('2')], total: 1201, limit: 500, hasNext: false }),
    )
  await search('책')
  await screen.findByRole('heading', { name: '도서 1' })
  expect(screen.queryByText(/조회할 수 있습니다/)).toBeNull()
  await scrollToEnd()
  await screen.findByText('전체 1,200건 중 최대 500권까지 조회할 수 있습니다.')
  expect(screen.getByText('1,200').parentElement?.textContent).toBe('총 1,200건')
  expect(screen.queryByRole('button', { name: '더 보기' })).toBeNull()
  expect(request).toHaveBeenCalledTimes(2)
})

test('다음 페이지가 실패해도 기존 목록을 유지하고 실패한 페이지만 다시 요청한다', async () => {
  const scrollToEnd = mockScroll()
  const { user, search, request } = start()
  request
    .mockResolvedValueOnce(page([book('1')], 2, true))
    .mockRejectedValueOnce(new TypeError('offline'))
    .mockResolvedValueOnce(page([book('2')], 2))
  await search('소설')
  await scrollToEnd()
  expect((await screen.findByRole('alert')).textContent).toContain('네트워크')
  expect(screen.getByText('2', { selector: 'strong' }).parentElement?.textContent).toBe('총 2건')
  expect(screen.getByRole('heading', { name: '도서 1' })).toBeTruthy()
  expect(screen.queryByRole('button', { name: '더 보기' })).toBeNull()
  expect(request).toHaveBeenCalledTimes(2)
  await user.click(screen.getByRole('button', { name: '추가 도서 다시 불러오기' }))
  await screen.findByRole('heading', { name: '도서 2' })
  expect(
    request.mock.calls.map(([url]) => new URL(String(url), location.href).searchParams.get('page')),
  ).toEqual(['1', '2', '2'])
})

test('잘못된 응답을 받으면 목록 대신 읽기 오류를 안내한다', async () => {
  const { search, request } = start()
  request.mockResolvedValueOnce(Response.json({ books: [null], total: 1, hasNext: false }))
  await search('오류')
  expect((await screen.findByRole('alert')).textContent).toContain('읽을 수 없습니다')
})

test('저장 공간이 부족해도 현재 탭에서 찜하고 저장 실패를 확인할 수 있다', async () => {
  const { search, user, request } = start()
  request.mockResolvedValueOnce(page([book('1')]))
  await search('책')
  const button = await screen.findByRole('button', { name: '도서 1 찜하기' })
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
    throw new Error('quota')
  })
  await user.click(button)
  expect(button.getAttribute('aria-pressed')).toBe('true')
  expect(screen.getByRole('status').textContent).toContain('찜 목록을 저장할 수 없어')
})

test('검색 기록을 Esc로 닫으면 입력한 글자와 포커스가 유지된다', async () => {
  const { search, input, user, request } = start()
  request.mockResolvedValueOnce(page([]))
  await search('검색 기록')
  await user.clear(input)
  await user.type(input, '작성 중')
  expect(screen.getByRole('list', { name: '검색 기록' })).toBeTruthy()
  await user.keyboard('{Escape}')
  expect(document.activeElement).toBe(input)
  expect((input as HTMLInputElement).value).toBe('작성 중')
  expect(screen.queryByRole('list', { name: '검색 기록' })).toBeNull()
  expect(request).toHaveBeenCalledTimes(1)
})

test('검색 기록을 클릭하면 이전 검색 결과가 다시 표시된다', async () => {
  const { search, input, user, request } = start()
  request.mockResolvedValueOnce(page([book('1')])).mockResolvedValueOnce(page([book('2')]))
  await search('이전 검색')
  await screen.findByRole('heading', { name: '도서 1' })
  await search('최근 검색')
  await screen.findByRole('heading', { name: '도서 2' })
  await user.click(input)
  await user.click(screen.getByRole('button', { name: '이전 검색' }))

  await screen.findByRole('heading', { name: '도서 1' })
  expect((input as HTMLInputElement).value).toBe('이전 검색')
  expect(screen.queryByRole('list', { name: '검색 기록' })).toBeNull()
  expect(request).toHaveBeenCalledTimes(2)
})

test('새 검색은 이전 요청을 취소하고 로딩이 끝나면 새 목록만 보인다', async () => {
  const { search, request } = start()
  request
    .mockImplementationOnce(
      (_url, options) =>
        new Promise((_resolve, reject) => {
          options?.signal?.addEventListener('abort', () => reject(options.signal?.reason))
        }),
    )
    .mockResolvedValueOnce(page([book('새 결과')]))
  await search('먼저')
  expect(screen.getByRole('status').getAttribute('aria-label')).toContain('검색하고')
  await search('나중')
  await screen.findByRole('heading', { name: '도서 새 결과' })
  expect(request.mock.calls[0][1]?.signal?.aborted).toBe(true)
  expect(screen.queryByRole('alert')).toBeNull()
})

test('같은 조건을 다시 제출하면 상세를 닫고 기존 행과 캐시를 재사용한다', async () => {
  const { user, search, request } = start()
  request.mockResolvedValueOnce(page([book('1')]))
  await search('책')
  const row = (await screen.findByRole('heading', { name: '도서 1' })).closest('li')
  await user.click(screen.getByRole('button', { name: '상세보기' }))
  expect(screen.getByText('소개 1')).toBeTruthy()
  await search('책')
  expect(screen.queryByText('소개 1')).toBeNull()
  expect(screen.getByRole('heading', { name: '도서 1' }).closest('li')).toBe(row)
  expect(request).toHaveBeenCalledTimes(1)
})

test('같은 검색을 갱신하다 실패해도 기존 도서를 보여 주고 첫 페이지부터 재시도한다', async () => {
  const { request, search, user } = start()
  request
    .mockResolvedValueOnce(page([book('1')], 2, true))
    .mockResolvedValueOnce(page([book('2')], 2))
    .mockRejectedValueOnce(new TypeError('offline'))
    .mockResolvedValueOnce(page([book('갱신')]))
  await search('책')
  await user.click(await screen.findByRole('button', { name: '더 보기' }))
  await screen.findByRole('heading', { name: '도서 2' })
  vi.spyOn(Date, 'now').mockReturnValue(Date.now() + 61_000)
  await search('책')
  expect((await screen.findByRole('alert')).textContent).toContain('저장된 결과')
  expect(screen.getByRole('heading', { name: '도서 1' })).toBeTruthy()
  expect(screen.queryByRole('button', { name: '더 보기' })).toBeNull()
  await user.click(screen.getByRole('button', { name: '다시 시도' }))
  await screen.findByRole('heading', { name: '도서 갱신' })
  expect(
    request.mock.calls.map(([url]) => new URL(String(url), location.href).searchParams.get('page')),
  ).toEqual(['1', '2', '1', '1'])
})

test('오프라인에서는 로딩 대신 연결을 안내하고 복구 후 마지막 검색만 실행한다', async () => {
  const { request, search } = start()
  request.mockResolvedValueOnce(page([book('1')]))
  onlineManager.setOnline(false)
  await search('소설')
  await search('과학')
  await screen.findByText(/오프라인 상태/)
  expect(screen.queryByText('검색 중…')).toBeNull()
  expect(screen.queryByLabelText('도서를 검색하고 있습니다.')).toBeNull()
  expect(request).not.toHaveBeenCalled()

  onlineManager.setOnline(true)
  await screen.findByRole('heading', { name: '도서 1' })
  expect(screen.queryByText(/오프라인 상태/)).toBeNull()
  expect(request).toHaveBeenCalledTimes(1)
  expect(new URL(String(request.mock.calls[0][0]), location.href).searchParams.get('query')).toBe(
    '과학',
  )
})

test('다음 페이지가 연결을 기다릴 때 기존 목록을 유지하고 복구 후 한 번만 불러온다', async () => {
  const scrollToEnd = mockScroll()
  const { request, search } = start()
  request
    .mockResolvedValueOnce(page([book('1')], 2, true))
    .mockResolvedValueOnce(page([book('2')], 2))
  await search('소설')
  await screen.findByRole('heading', { name: '도서 1' })
  onlineManager.setOnline(false)
  await scrollToEnd()
  await screen.findByText(/오프라인 상태/)
  expect(screen.getByRole('heading', { name: '도서 1' })).toBeTruthy()
  expect(screen.queryByRole('button', { name: '더 보기' })).toBeNull()
  expect(request).toHaveBeenCalledTimes(1)

  onlineManager.setOnline(true)
  await screen.findByRole('heading', { name: '도서 2' })
  expect(screen.queryByText(/오프라인 상태/)).toBeNull()
  expect(request).toHaveBeenCalledTimes(2)
  expect(String(request.mock.calls[1][0])).toContain('page=2')
})

test('찜 화면에서 연결이 복구되어도 만료된 검색 결과를 다시 요청하지 않는다', async () => {
  const { request, search, user } = start()
  request
    .mockResolvedValueOnce(page([book('1')], 2, true))
    .mockResolvedValueOnce(page([book('2')], 2))
  await search('소설')
  await user.click(await screen.findByRole('button', { name: '더 보기' }))
  await screen.findByRole('heading', { name: '도서 2' })
  await user.click(screen.getByRole('link', { name: '내가 찜한 책' }))
  await screen.findByRole('heading', { name: '내가 찜한 책' })
  vi.spyOn(Date, 'now').mockReturnValue(Date.now() + 61_000)

  await act(async () => {
    onlineManager.setOnline(false)
    onlineManager.setOnline(true)
  })
  await user.click(screen.getByRole('link', { name: '도서 검색' }))
  await screen.findByRole('heading', { name: '도서 2' })
  expect(request).toHaveBeenCalledTimes(2)
})

test('다른 검색을 거쳐 만료된 캐시로 돌아오면 첫 페이지만 갱신한다', async () => {
  const { request, search, user } = start()
  request
    .mockResolvedValueOnce(page([book('1')], 2, true))
    .mockResolvedValueOnce(page([book('2')], 2))
    .mockResolvedValueOnce(page([]))
    .mockResolvedValueOnce(page([book('갱신')], 2, true))
  await search('소설')
  await user.click(await screen.findByRole('button', { name: '더 보기' }))
  await screen.findByRole('heading', { name: '도서 2' })
  await search('없음')
  await screen.findByText('검색된 결과가 없습니다.')
  vi.spyOn(Date, 'now').mockReturnValue(Date.now() + 61_000)
  await search('소설')
  await screen.findByRole('heading', { name: '도서 갱신' })
  expect(
    request.mock.calls.map(([url]) => new URL(String(url), location.href).searchParams.get('page')),
  ).toEqual(['1', '2', '1', '1'])
})

test('최근 기록은 8개만 유지하고 같은 검색어는 맨 앞으로 이동한다', async () => {
  const { request, search, user, input } = start()
  request.mockImplementation(async () => page([]))
  for (const query of ['1', '2', '3', '4', '5', '6', '7', '8', '9', '5']) await search(query)
  await user.click(input)
  const history = screen.getByRole('list', { name: '검색 기록' })
  expect(
    within(history)
      .getAllByRole('listitem')
      .map((item) => item.textContent),
  ).toEqual(['5', '9', '8', '7', '6', '4', '3', '2'])
})

async function searchAuthor(user: ReturnType<typeof userEvent.setup>, query: string) {
  await user.click(screen.getByRole('button', { name: '상세검색' }))
  await user.click(screen.getByRole('button', { name: /^검색 조건 / }))
  await user.click(screen.getByRole('button', { name: '저자명' }))
  const input = screen.getByLabelText('상세 검색어')
  await user.clear(input)
  await user.type(input, query + '{Enter}')
}

test('검색 조건을 선택하면 목록이 닫히고 입력창을 눌러도 선택한 조건이 유지된다', async () => {
  const { user, request } = start()
  await user.click(screen.getByRole('button', { name: '상세검색' }))
  const select = screen.getByRole('button', { name: '검색 조건 제목' })
  await user.click(select)
  await user.click(screen.getByRole('button', { name: '저자명' }))
  expect(select.textContent).toBe('저자명')
  expect(select.getAttribute('aria-expanded')).toBe('false')
  expect(document.activeElement).toBe(select)

  await user.click(select)
  expect(screen.getByRole('button', { name: '저자명', pressed: true })).toBeTruthy()
  await user.click(screen.getByLabelText('상세 검색어'))
  expect(screen.queryByRole('list', { name: '검색 조건' })).toBeNull()
  expect(select.textContent).toBe('저자명')
  expect(request).not.toHaveBeenCalled()
})

test('저자명은 첫 응답의 전체 권수를 유지하고 한 번에 10권씩 이어서 표시한다', async () => {
  const { user, request } = start()
  const matches = Array.from({ length: 14 }, (_, i) => ({
    ...book(String(i)),
    authors: ['무라카미 하루키'],
  }))
  request
    .mockResolvedValueOnce(page(matches.slice(0, 10), 14, true))
    .mockResolvedValueOnce(page(matches.slice(10), 14))
  await searchAuthor(user, '무라카미 하루키')
  await screen.findByRole('heading', { name: '도서 0' })
  expect(request).toHaveBeenCalledTimes(1)
  expect(screen.getByText('14').parentElement?.textContent).toBe('총 14건')
  expect(screen.getAllByRole('listitem')).toHaveLength(10)
  await user.click(screen.getByRole('button', { name: '더 보기' }))
  await screen.findByRole('heading', { name: '도서 13' })
  expect(screen.getByText('14').parentElement?.textContent).toBe('총 14건')
  expect(screen.getAllByRole('listitem')).toHaveLength(14)
  expect(
    request.mock.calls.map(([url]) =>
      Object.fromEntries(new URL(String(url), location.href).searchParams),
    ),
  ).toEqual([
    { target: 'person', query: '무라카미 하루키', page: '1' },
    { target: 'person', query: '무라카미 하루키', page: '2' },
  ])
})

test('저자명도 입력한 검색어별로 캐시를 구분하고 같은 조건은 재사용한다', async () => {
  const { user, request } = start()
  request.mockResolvedValueOnce(page([book('1')])).mockResolvedValueOnce(page([book('2')]))
  await searchAuthor(user, 'A   Writer')
  await screen.findByRole('heading', { name: '도서 1' })
  await searchAuthor(user, 'a writer')
  await screen.findByRole('heading', { name: '도서 2' })
  await searchAuthor(user, 'A   Writer')
  await screen.findByRole('heading', { name: '도서 1' })
  expect(request).toHaveBeenCalledTimes(2)
})

test('빈 상세 검색과 빈 일반 검색은 결과와 조건만 지우고 기록과 찜은 보존한다', async () => {
  const { request, user, input, search } = start()
  request.mockResolvedValueOnce(page([book('1')])).mockResolvedValueOnce(page([book('2')]))
  await searchAuthor(user, '김작가')
  await user.click(await screen.findByRole('button', { name: '도서 1 찜하기' }))
  await user.click(screen.getByRole('button', { name: '상세검색' }))
  await user.clear(screen.getByLabelText('상세 검색어'))
  await user.type(screen.getByLabelText('상세 검색어'), '   {Enter}')
  expect(screen.getByText('검색된 결과가 없습니다.')).toBeTruthy()
  expect(screen.getByText('0')).toBeTruthy()
  expect(screen.getByRole('button', { name: '상세검색' }).dataset.applied).toBe('false')
  await user.click(screen.getByRole('button', { name: '상세검색' }))
  expect(screen.getByRole('button', { name: /^검색 조건 / }).textContent).toBe('제목')
  expect((screen.getByLabelText('상세 검색어') as HTMLInputElement).value).toBe('')
  await user.keyboard('{Escape}')
  await search('테스트')
  await screen.findByRole('heading', { name: '도서 2' })
  await user.clear(input)
  await user.click(screen.getByRole('button', { name: '검색하기' }))
  expect(screen.getByText('0')).toBeTruthy()
  await user.click(input)
  expect(screen.getByRole('button', { name: '저자명 · 김작가' })).toBeTruthy()
  expect(screen.getAllByRole('listitem')).toHaveLength(2)
  await user.click(screen.getByRole('link', { name: '내가 찜한 책' }))
  await screen.findByRole('heading', { name: '도서 1' })
  expect(request).toHaveBeenCalledTimes(2)
})

test('로딩 중 검색을 초기화하면 진행 중인 요청을 취소한다', async () => {
  const { user, input, request, search } = start()
  request.mockImplementationOnce(
    (_url, options) =>
      new Promise((_resolve, reject) => {
        options?.signal?.addEventListener('abort', () => reject(options.signal?.reason))
      }),
  )
  await search('긴 검색')
  await user.clear(input)
  await user.keyboard('{Enter}')
  expect(request.mock.calls[0][1]?.signal?.aborted).toBe(true)
  expect(request).toHaveBeenCalledTimes(1)
  expect(screen.getByText('검색된 결과가 없습니다.')).toBeTruthy()
})

test('같은 단어의 일반 검색 결과가 있어도 저자 검색이 0건이면 빈 목록을 표시한다', async () => {
  const { user, request, search } = start()
  request
    .mockResolvedValueOnce(page([{ ...book('1'), authors: ['무라카미 하루키'] }]))
    .mockResolvedValueOnce(page([]))
  await search('무라카미')
  await screen.findByText('무라카미 하루키')
  await searchAuthor(user, '무라카미')
  await screen.findByText('검색된 결과가 없습니다.')
  expect(screen.getByText('저자명 · 무라카미')).toBeTruthy()
  expect(screen.getByText('0').parentElement?.textContent).toBe('총 0건')
  expect(screen.queryByText('무라카미 하루키')).toBeNull()
  expect(request).toHaveBeenCalledTimes(2)
  expect(String(request.mock.calls[1][0])).toContain('target=person')
})

test('맨 위로 이동은 500px부터 표시하고 동작 줄이기 환경에서는 즉시 이동한다', async () => {
  const scrollTo = vi.fn()
  vi.stubGlobal('scrollTo', scrollTo)
  vi.stubGlobal('matchMedia', () => ({ matches: true }))
  const { user } = start()
  expect(screen.queryByRole('button', { name: '맨 위로 이동' })).toBeNull()
  vi.stubGlobal('scrollY', 500)
  act(() => {
    window.dispatchEvent(new Event('scroll'))
  })
  await user.click(screen.getByRole('button', { name: '맨 위로 이동' }))
  expect(scrollTo).toHaveBeenCalledWith({ top: 0, behavior: 'instant' })
  expect(document.activeElement).toBe(screen.getByRole('link', { name: '도서 검색' }))
  vi.stubGlobal('scrollY', 0)
  act(() => {
    window.dispatchEvent(new Event('scroll'))
  })
  expect(screen.queryByRole('button', { name: '맨 위로 이동' })).toBeNull()
})

function renderVirtualList() {
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  )
  vi.stubGlobal('scrollTo', vi.fn())
  vi.stubGlobal('scrollY', 0)
  vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockImplementation(() =>
    window.innerWidth <= 530 ? 125 : 100,
  )
  const books = Array.from({ length: 500 }, (_, i) => book(String(i + 1)))
  return render(<BookList books={books} total={500} />, {
    wrapper: FavoritesProvider,
  })
}

test('500권을 받은 목록도 스크롤 위치에 가까운 행만 렌더링한다', () => {
  const { container } = renderVirtualList()
  expect(screen.getByRole('heading', { name: '도서 1' })).toBeTruthy()
  expect(container.querySelectorAll('li').length).toBeLessThanOrEqual(20)
  vi.stubGlobal('scrollY', 25_000)
  act(() => {
    window.dispatchEvent(new Event('scroll'))
  })
  const row = screen.getByRole('heading', { name: '도서 251' }).closest('li')
  expect(row?.getAttribute('aria-posinset')).toBe('251')
  expect(row?.getAttribute('aria-setsize')).toBe('500')
  expect(screen.queryByRole('heading', { name: '도서 1' })).toBeNull()
  expect(container.querySelectorAll('li').length).toBeLessThanOrEqual(20)
  expect(container.querySelector('ul')?.style.height).toBe('50000px')
})

test('모바일에서 화면 너비가 바뀌어도 읽던 도서와 행 안의 위치를 유지한다', () => {
  vi.stubGlobal('innerWidth', 420)
  vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(388)
  vi.spyOn(document.documentElement, 'scrollHeight', 'get').mockReturnValue(62_800)
  vi.spyOn(HTMLUListElement.prototype, 'getBoundingClientRect').mockImplementation(
    () => new DOMRect(0, 300 - window.scrollY, 388, 62_500),
  )
  renderVirtualList()
  vi.stubGlobal('scrollY', 300 + 28 * 125 + 32)
  act(() => {
    window.dispatchEvent(new Event('scroll'))
  })
  vi.mocked(window.scrollTo).mockClear()
  vi.stubGlobal('innerWidth', 410)
  act(() => {
    window.dispatchEvent(new Event('resize'))
  })
  expect(window.scrollTo).not.toHaveBeenCalled()
  vi.stubGlobal('innerWidth', 768)
  act(() => {
    window.dispatchEvent(new Event('resize'))
  })
  expect(window.scrollTo).toHaveBeenCalledWith({ top: 300 + 28 * 100 + 32, behavior: 'instant' })
})
