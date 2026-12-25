export function documentFor(
  index,
  { title = `검증 도서 ${index}`, price = 16000, salePrice = 13300 } = {},
) {
  return {
    isbn: `978000000${String(index).padStart(4, '0')}`,
    title,
    authors: ['검증 작가'],
    contents: '브라우저에서 아코디언과 찜 스냅샷을 확인하는 테스트 문장입니다.',
    thumbnail: '',
    url: 'https://search.daum.net/',
    price,
    sale_price: salePrice,
  }
}

export function result(documents, total = documents.length, isEnd = true) {
  return Response.json({ documents, meta: { total_count: total, is_end: isEnd } })
}

export async function fixtureFetch(url) {
  const query = url.searchParams.get('query')
  const page = Number(url.searchParams.get('page'))
  if (query === '실패' || (query === '다음실패' && page > 1))
    return new Response(null, { status: 500 })
  if (query === '대량검증') {
    const size = Number(url.searchParams.get('size'))
    const first = (page - 1) * size + 1
    const documents = Array.from({ length: size }, (_, i) => documentFor(first + i))
    return result(documents, 500, page * size >= 500)
  }
  if (query === '없음') return result([])
  if (query === '바뀐 가격') return result([documentFor(1, { salePrice: 9000 })])
  if (query === '검증' || query === '다음실패') {
    await new Promise((resolve) => setTimeout(resolve, 360))
    const first = Array.from({ length: 10 }, (_, index) => documentFor(index + 1))
    return page === 1
      ? result(first, 12, false)
      : result([documentFor(10), documentFor(11), documentFor(12)], 12)
  }
  const target = url.searchParams.get('target')
  return result([documentFor(80, { title: `${target ?? '일반'} · ${query}` })])
}
