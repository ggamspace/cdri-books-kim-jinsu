import { cleanup, render } from '@testing-library/react'
import { expect, test, vi } from 'vitest'
import { BookList } from '../src/components/book/BookList/BookList'

function median(values: number[]) {
  return Number(values.sort((a, b) => a - b)[Math.floor(values.length / 2)].toFixed(2))
}

test.skipIf(!global.gc)(
  '같은 도서 500권의 전체 목록과 가상 목록을 비교한다',
  () => {
    const books = Array.from({ length: 500 }, (_, index) => ({
      id: String(index),
      title: '검증 도서 ' + index,
      authors: ['검증 작가'],
      contents: '책 소개',
      thumbnail: '',
      url: '',
      price: 16000,
      salePrice: 13300,
    }))
    vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(100)
    vi.stubGlobal('scrollTo', vi.fn())
    const observer = class {
      observe() {}
      unobserve() {}
      disconnect() {}
    }
    const modes = ['전체', '가상화'] as const
    const samples = modes.map((mode) => ({
      mode,
      times: [] as number[],
      heaps: [] as number[],
      rows: 0,
    }))
    try {
      for (let i = 0; i < 6; i++) {
        for (const sample of samples) {
          vi.stubGlobal('ResizeObserver', sample.mode === '전체' ? undefined : observer)
          global.gc!()
          const before = process.memoryUsage().heapUsed
          const start = performance.now()
          const view = render(
            <BookList
              books={books}
              total={books.length}
              favorites={new Set()}
              onToggle={() => {}}
            />,
          )
          const duration = performance.now() - start
          global.gc!()
          const memory = (process.memoryUsage().heapUsed - before) / (1024 * 1024)
          sample.rows = view.container.querySelectorAll('li').length
          if (i > 0) {
            sample.times.push(duration)
            sample.heaps.push(memory)
          }
          cleanup()
        }
      }
      for (const { mode, times, heaps, rows } of samples) {
        console.log(
          `${mode} · ${rows}행 · 초기 렌더링 ${median(times)}ms · 추가 힙 ${median(heaps)}MiB`,
        )
      }
      expect(samples[0].rows).toBe(500)
      expect(samples[1].rows).toBeLessThanOrEqual(20)
    } finally {
      cleanup()
      vi.restoreAllMocks()
      vi.unstubAllGlobals()
    }
  },
  20000,
)
