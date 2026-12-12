import type { ReactNode } from 'react'
import { FONT_STACKS, type FontFamily } from '../types'

const LINK_PATTERN = /\[([^\]\n]+)\]\((https?:\/\/[^\s)]+|mailto:[^\s)]+)\)/g
const URL_SOURCE = '(^|[\\s(])((?:https?:\\/\\/|www\\.)[^\\s<)]+)'

const TOKEN_SOURCE =
  '\\[([^\\]\\n]+)\\]\\((https?:\\/\\/[^\\s)]+|mailto:[^\\s)]+)\\)|\\*\\*([\\s\\S]+?)\\*\\*|__([\\s\\S]+?)__|\\*([^*\\n]+?)\\*|\\{(c|f|s):([^}\\n]+)\\}([\\s\\S]*?)\\{\\/\\6\\}'

const HEX_COLOR = /^#[0-9a-f]{3,8}$/i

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

function renderInline(value: string, prefix: string): ReactNode[] {
  const nodes: ReactNode[] = []
  let cursor = 0
  let index = 0
  let match: RegExpExecArray | null
  // A fresh regex per call: nested rendering must not rewind the outer scan,
  // otherwise nested markers loop forever and blow up memory.
  const pattern = new RegExp(TOKEN_SOURCE, 'g')

  while ((match = pattern.exec(value)) !== null) {
    const start = match.index
    const whole = match[0]
    if (start > cursor) {
      nodes.push(...renderPlain(value.slice(cursor, start), `${prefix}-t${index}`))
    }
    index += 1
    const key = `${prefix}-i${index}`

    if (match[1] !== undefined && match[2] !== undefined) {
      const href = safeHref(match[2])
      nodes.push(href ? linkNode(match[1], href, key) : match[1])
    } else if (match[3] !== undefined) {
      nodes.push(<strong key={key}>{renderInline(match[3], `${key}-b`)}</strong>)
    } else if (match[4] !== undefined) {
      nodes.push(<u key={key}>{renderInline(match[4], `${key}-u`)}</u>)
    } else if (match[5] !== undefined) {
      nodes.push(<em key={key}>{renderInline(match[5], `${key}-e`)}</em>)
    } else if (match[6] !== undefined && match[7] !== undefined && match[8] !== undefined) {
      const inner = renderInline(match[8], `${key}-s`)
      const tag = match[6]
      const raw = match[7].trim()
      if (tag === 'c' && HEX_COLOR.test(raw)) {
        nodes.push(
          <span key={key} style={{ color: raw }}>
            {inner}
          </span>,
        )
      } else if (tag === 'f' && raw in FONT_STACKS) {
        nodes.push(
          <span key={key} style={{ fontFamily: FONT_STACKS[raw as FontFamily] }}>
            {inner}
          </span>,
        )
      } else if (tag === 's' && Number.isFinite(Number(raw))) {
        const size = Math.min(72, Math.max(9, Number(raw)))
        nodes.push(
          <span key={key} style={{ fontSize: `${size}px` }}>
            {inner}
          </span>,
        )
      } else {
        nodes.push(...inner)
      }
    }

    cursor = start + whole.length
  }

  if (cursor < value.length) {
    nodes.push(...renderPlain(value.slice(cursor), `${prefix}-t${index + 1}`))
  }

  return nodes.length > 0 ? nodes : [value]
}

function renderPlain(value: string, keyPrefix: string): ReactNode[] {
  const nodes: ReactNode[] = []
  let cursor = 0
  let match: RegExpExecArray | null
  const pattern = new RegExp(URL_SOURCE, 'g')

  while ((match = pattern.exec(value)) !== null) {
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

export function renderRichText(text: string): ReactNode[] {
  return renderInline(text, 'r')
}

// Maps a caret offset in the rendered plain text back to the source string
// with inline markers. Used to place the caret where the user clicked without
// selecting the whole block.
export function plainOffsetToRaw(raw: string, offset: number): number {
  let plain = 0
  let index = 0

  while (index < raw.length) {
    if (plain >= offset) return index
    if (raw.startsWith('**', index)) {
      index += 2
      continue
    }
    if (raw.startsWith('__', index)) {
      index += 2
      continue
    }
    if (raw[index] === '*') {
      index += 1
      continue
    }

    const rest = raw.slice(index)
    const tag = /^\{(?:c|f|s):[^}\n]*\}|\{\/[cfs]\}/.exec(rest)
    if (tag) {
      index += tag[0].length
      continue
    }

    const link = /^\[([^\]\n]*)\]\((https?:\/\/[^\s)]+|mailto:[^\s)]+)\)/.exec(rest)
    if (link) {
      const label = link[1]
      if (offset <= plain + label.length) {
        return index + 1 + Math.max(0, offset - plain)
      }
      plain += label.length
      index += link[0].length
      continue
    }

    plain += 1
    index += 1
  }

  return raw.length
}

export { LINK_PATTERN }
