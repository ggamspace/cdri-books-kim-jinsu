export function safeLink(value: string) {
  return /^https?:\/\//i.test(value) ? value : undefined
}
