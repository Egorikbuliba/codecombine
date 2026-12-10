import type { AppEdge, AppNode, Board } from '../types'
import { orderedBlocks, shortText } from './layout'

export function buildAiText(board: Board, nodes: AppNode[], edges: AppEdge[]): string {
  const blocks = orderedBlocks(nodes).filter((node) => !node.data.excludeFromExport)
  const numbers = new Map<string, number>()
  blocks.forEach((node, index) => numbers.set(node.id, index + 1))

  const groups = nodes
    .filter((node) => node.type === 'group')
    .slice()
    .sort((a, b) => a.position.y - b.position.y || a.position.x - b.position.x)

  const lines: string[] = []
  lines.push(`ДАШБОРД: ${board.name}`)
  lines.push(`ОБНОВЛЕНО: ${new Date(board.updatedAt).toLocaleString('ru-RU')}`)
  lines.push('')

  const used = new Set<string>()

  for (const group of groups) {
    const children = blocks.filter((node) => node.parentId === group.id)
    if (children.length === 0) continue
    lines.push(`ГРУППА: ${String(group.data.title || 'Без названия')}`)
    for (const node of children) {
      used.add(node.id)
      lines.push(`${numbers.get(node.id)}. ${String(node.data.title || 'Без названия')}`)
      const text = String(node.data.text || '').trim()
      if (text) {
        lines.push(text.split(/\r?\n/).map((line) => `   ${line}`).join('\n'))
      }
      lines.push('')
    }
  }

  const loose = blocks.filter((node) => !used.has(node.id))
  if (loose.length > 0) {
    if (groups.some((group) => blocks.some((node) => node.parentId === group.id))) {
      lines.push('БЕЗ ГРУППЫ')
    }
    for (const node of loose) {
      lines.push(`${numbers.get(node.id)}. ${String(node.data.title || 'Без названия')}`)
      const text = String(node.data.text || '').trim()
      if (text) {
        lines.push(text.split(/\r?\n/).map((line) => `   ${line}`).join('\n'))
      }
      lines.push('')
    }
  }

  lines.push('СВЯЗИ')
  const validEdges = edges.filter(
    (edge) => numbers.has(edge.source) && numbers.has(edge.target),
  )
  if (validEdges.length === 0) {
    lines.push('Нет связей.')
  } else {
    for (const edge of validEdges) {
      const label = String(edge.data?.label || '').trim()
      lines.push(
        `${numbers.get(edge.source)} -> ${numbers.get(edge.target)}${label ? `: ${label}` : ''}`,
      )
    }
  }

  if (blocks.length === 0) {
    lines.push('Пока нет блоков.')
  }

  return `${lines.join('\n').trim()}\n`
}

function mermaidLabel(node: AppNode): string {
  const title = String(node.data.title || 'Без названия').replace(/"/g, "'")
  const text = shortText(String(node.data.text || ''), 90).replace(/"/g, "'")
  return text ? `${title}<br/><span>${text}</span>` : title
}

export function buildMermaid(nodes: AppNode[], edges: AppEdge[]): string {
  const blocks = orderedBlocks(nodes).filter((node) => !node.data.excludeFromExport)
  const numbers = new Map<string, string>()
  blocks.forEach((node, index) => numbers.set(node.id, `b${index + 1}`))

  const lines: string[] = ['flowchart TD']

  for (const group of nodes.filter((node) => node.type === 'group')) {
    const children = blocks.filter((node) => node.parentId === group.id)
    if (children.length === 0) continue
    const groupId = `g${numbers.get(children[0].id)?.replace('b', '')}`
    lines.push(`  subgraph ${groupId}["${String(group.data.title || 'Группа').replace(/"/g, "'")}"]`)
    for (const child of children) {
      lines.push(`    ${numbers.get(child.id)}["${mermaidLabel(child)}"]`)
    }
    lines.push('  end')
  }

  for (const node of blocks) {
    if (node.parentId) continue
    const id = numbers.get(node.id)
    if (!id) continue
    const label = mermaidLabel(node)
    const shape = node.data.shape
    if (shape === 'circle') {
      lines.push(`  ${id}(("${label}"))`)
    } else if (shape === 'diamond') {
      lines.push(`  ${id}{"${label}"}`)
    } else {
      lines.push(`  ${id}["${label}"]`)
    }
  }

  for (const edge of edges) {
    const source = numbers.get(edge.source)
    const target = numbers.get(edge.target)
    if (!source || !target) continue
    const label = String(edge.data?.label || '').trim().replace(/"/g, "'")
    lines.push(`  ${source} ${label ? `-->|${label}|` : '-->'} ${target}`)
  }

  return `${lines.join('\n')}\n`
}

export function buildJson(board: Board, nodes: AppNode[], edges: AppEdge[]): string {
  return `${JSON.stringify(
    {
      ...board,
      nodes: nodes.map((node) => ({ ...node, selected: false })),
      edges: edges.map((edge) => ({ ...edge, selected: false })),
      updatedAt: Date.now(),
    },
    null,
    2,
  )}\n`
}

export async function copyText(text: string): Promise<void> {
  await navigator.clipboard.writeText(text)
}

export function downloadText(filename: string, text: string): void {
  const blob = new Blob([text], { type: 'text/plain;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}

export function safeFilename(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-zа-я0-9]+/gi, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60) || 'dashboard'
}
