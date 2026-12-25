const number = new Intl.NumberFormat('ko-KR')

export function formatCount(value: number) {
  return number.format(value)
}

export function formatPrice(value: number | null) {
  return value === null ? '가격 정보 없음' : `${number.format(value)}원`
}
