import type { ReactNode } from 'react'

const LINK_PATTERN = /\[([^\]]+)\]\((https?:\/\/[^\s)]+|mailto:[^\s)]+)\)/g
const URL_PATTERN = /(^|[\s(])((?:https?:\/\/|www\.)[^\s<)]+)/g

function safeHref(value: string): string | null {
  if (/^(https?:\/\/|mailto:)/i.test(value)) return value
  if (value.startsWith('www.')) return `https://${value}`
  return null
}

function linkNode(label: string, href: string, key: string): ReactNode {
  return (
    <a
      key={key}
      className="inline-link"
      href={href}
      target="_blank"
      rel="noreferrer noopener"
      onPointerDown={(event) => event.stopPropagation()}
      onClick={(event) => event.stopPropagation()}
    >
      {label}
    </a>
  )
}

export function renderRichText(text: string): ReactNode[] {
  const nodes: ReactNode[] = []
  let cursor = 0
  let match: RegExpExecArray | null
  LINK_PATTERN.lastIndex = 0

  while ((match = LINK_PATTERN.exec(text)) !== null) {
    const [whole, label, href] = match
    const start = match.index
    if (start > cursor) {
      nodes.push(...renderPlain(text.slice(cursor, start), `t-${cursor}`))
    }
    nodes.push(linkNode(label, href, `l-${start}`))
    cursor = start + whole.length
  }

  if (cursor < text.length) {
    nodes.push(...renderPlain(text.slice(cursor), `t-${cursor}`))
  }

  return nodes.length > 0 ? nodes : [text]
}

function renderPlain(value: string, keyPrefix: string): ReactNode[] {
  const nodes: ReactNode[] = []
  let cursor = 0
  let match: RegExpExecArray | null
  URL_PATTERN.lastIndex = 0

  while ((match = URL_PATTERN.exec(value)) !== null) {
    const prefix = match[1]
    const url = match[2]
    const start = match.index
    const href = safeHref(url)
    if (!href) continue
    if (start + prefix.length > cursor) {
      nodes.push(value.slice(cursor, start + prefix.length))
    }
    nodes.push(linkNode(url, href, `${keyPrefix}-u-${start}`))
    cursor = start + prefix.length + url.length
  }

  if (cursor < value.length) nodes.push(value.slice(cursor))
  return nodes.length > 0 ? nodes : [value]
}
