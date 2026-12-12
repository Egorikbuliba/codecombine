import {
  MarkerType,
  applyEdgeChanges,
  applyNodeChanges,
  type Connection,
  type EdgeChange,
  type NodeChange,
  type ReactFlowInstance,
} from '@xyflow/react'
import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react'
import type {
  AppEdge,
  AppNode,
  Board,
  CanvasAppearance,
  EdgeData,
  NodeData,
  Shape,
  Snapshot,
  Stroke,
} from '../types'
import { DEFAULT_APPEARANCE, EDGE_COLORS, SHAPE_SIZES } from '../types'
import { absolutePosition, adoptIntoGroup, boundsOf, findFreeSpot, fitGroups, resolveCollisions } from '../lib/layout'
import { uid } from '../lib/storage'
import { useSound } from '../lib/sound'
import { BoardCanvas } from './BoardCanvas'
import { BoardContext, type BoardContextValue, type TextField } from './BoardContext'
import { ContextMenu, type MenuItem } from './ContextMenu'
import type { BrushSettings } from './DrawLayer'
import { ExportDialog } from './ExportDialog'
import { FloatingToolbar } from './FloatingToolbar'
import { Inspector } from './Inspector'
import { TextFormatMenu, type TextFormatAction } from './TextFormatMenu'
import {
  ArrowLeftIcon,
  DownloadIcon,
  GroupIcon,
  MenuIcon,
  PlusIcon,
  RedoIcon,
  UndoIcon,
} from './Icons'

type MenuState =
  | { kind: 'pane'; x: number; y: number; flowX: number; flowY: number }
  | { kind: 'node'; x: number; y: number; id: string }
  | { kind: 'edge'; x: number; y: number; id: string }

type TextMenuState = {
  x: number
  y: number
  nodeId: string
  field: TextField
  start: number
  end: number
  text: string
}

interface BoardViewProps {
  board: Board
  onChange: (board: Board) => void
  onBack: () => void
  onToggleSidebar: () => void
}

function cloneNodes(nodes: AppNode[]): AppNode[] {
  return nodes.map((node) => ({
    ...node,
    position: { ...node.position },
    data: { ...node.data },
    style: node.style ? { ...node.style } : undefined,
  }))
}

function cloneEdges(edges: AppEdge[]): AppEdge[] {
  return edges.map((edge) => ({
    ...edge,
    data: edge.data ? { ...edge.data } : undefined,
    style: edge.style ? { ...edge.style } : undefined,
  }))
}

function cleanNodes(nodes: AppNode[]): AppNode[] {
  return cloneNodes(nodes).map((node) => ({ ...node, selected: false }))
}

function cleanEdges(edges: AppEdge[]): AppEdge[] {
  return cloneEdges(edges).map((edge) => ({ ...edge, selected: false }))
}

export function BoardView({ board, onChange, onBack, onToggleSidebar }: BoardViewProps) {
  const [nodes, setNodes] = useState<AppNode[]>(board.nodes)
  const [edges, setEdges] = useState<AppEdge[]>(board.edges)
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null)
  const [selectedEdgeId, setSelectedEdgeId] = useState<string | null>(null)
  const [editingNodeId, setEditingNodeId] = useState<string | null>(null)
  const [connectFrom, setConnectFrom] = useState<string | null>(null)
  const [connectTool, setConnectTool] = useState(false)
  const [menu, setMenu] = useState<MenuState | null>(null)
  const [textMenu, setTextMenu] = useState<TextMenuState | null>(null)
  const [exportOpen, setExportOpen] = useState(false)
  const [appearance, setAppearance] = useState<CanvasAppearance>(
    () => board.appearance ?? DEFAULT_APPEARANCE,
  )
  const [strokes, setStrokes] = useState<Stroke[]>(() => board.strokes ?? [])
  const [drawActive, setDrawActive] = useState(false)
  const [headingMode, setHeadingMode] = useState(false)
  const [brush, setBrush] = useState<BrushSettings>({
    kind: 'pen',
    color: '#f5f5f2',
    width: 3,
    opacity: 1,
    blur: 0,
  })
  const { play } = useSound()

  const nodesRef = useRef(nodes)
  const edgesRef = useRef(edges)
  const boardRef = useRef(board)
  const flowRef = useRef<ReactFlowInstance<AppNode, AppEdge> | null>(null)
  const firstSave = useRef(true)
  const lastTextRecord = useRef(0)
  const historyRef = useRef<{ past: Snapshot[]; future: Snapshot[] }>({ past: [], future: [] })
  const draggedNodeRef = useRef<string | null>(null)
  const resizingRef = useRef(false)
  const [, bumpHistory] = useReducer((value: number) => value + 1, 0)

  nodesRef.current = nodes
  edgesRef.current = edges
  boardRef.current = board

  const record = useCallback(() => {
    const history = historyRef.current
    history.past.push({
      nodes: cleanNodes(nodesRef.current),
      edges: cleanEdges(edgesRef.current),
    })
    if (history.past.length > 80) history.past.shift()
    history.future = []
    bumpHistory()
  }, [])

  const recordText = useCallback(() => {
    if (Date.now() - lastTextRecord.current > 800) {
      record()
      lastTextRecord.current = Date.now()
    }
  }, [record])

  const recordRef = useRef(record)
  recordRef.current = record

  const undo = useCallback(() => {
    const history = historyRef.current
    const previous = history.past.pop()
    if (!previous) return
    history.future.push({
      nodes: cleanNodes(nodesRef.current),
      edges: cleanEdges(edgesRef.current),
    })
    setNodes(previous.nodes)
    setEdges(previous.edges)
    setSelectedNodeId(null)
    setSelectedEdgeId(null)
    setEditingNodeId(null)
    bumpHistory()
  }, [])

  const redo = useCallback(() => {
    const history = historyRef.current
    const next = history.future.pop()
    if (!next) return
    history.past.push({
      nodes: cleanNodes(nodesRef.current),
      edges: cleanEdges(edgesRef.current),
    })
    setNodes(next.nodes)
    setEdges(next.edges)
    setSelectedNodeId(null)
    setSelectedEdgeId(null)
    setEditingNodeId(null)
    bumpHistory()
  }, [])

  const saveNow = useCallback(() => {
    onChange({
      ...boardRef.current,
      nodes: cleanNodes(nodesRef.current),
      edges: cleanEdges(edgesRef.current),
      appearance,
      strokes,
      updatedAt: Date.now(),
    })
  }, [onChange, appearance, strokes])

  const saveRef = useRef(saveNow)
  saveRef.current = saveNow

  useEffect(() => {
    if (firstSave.current) {
      firstSave.current = false
      return
    }
    const timer = window.setTimeout(saveNow, 260)
    return () => window.clearTimeout(timer)
  }, [nodes, edges, appearance, strokes, saveNow])

  useEffect(() => {
    return () => {
      saveRef.current()
    }
  }, [])

  useEffect(() => {
    const previous = document.title
    document.title = `${board.name} · CodeCombine`
    return () => {
      document.title = previous
    }
  }, [board.name])

  const handleNameChange = (name: string) => {
    onChange({
      ...boardRef.current,
      name,
      nodes: cleanNodes(nodesRef.current),
      edges: cleanEdges(edgesRef.current),
      appearance,
      strokes,
      updatedAt: Date.now(),
    })
  }

  const handleBack = () => {
    saveNow()
    onBack()
  }

  const centerFlowPosition = useCallback(() => {
    const rect = document.querySelector('.canvas-wrap')?.getBoundingClientRect()
    if (flowRef.current && rect) {
      return flowRef.current.screenToFlowPosition({
        x: rect.left + rect.width / 2,
        y: rect.top + rect.height / 2,
      })
    }
    return { x: 0, y: 0 }
  }, [])

  const addBlockAt = useCallback(
    (position?: { x: number; y: number }, shape: Shape = 'rectangle') => {
      record()
      const size = SHAPE_SIZES[shape] ?? SHAPE_SIZES.rectangle
      const center = position ?? centerFlowPosition()
      const spot = findFreeSpot(
        nodesRef.current,
        { x: center.x - size.width / 2, y: center.y - size.height / 2 },
        size,
      )
      const node: AppNode = {
        id: uid(),
        type: 'block',
        position: spot,
        data: {
          title: shape === 'circle' ? 'Круг' : 'Новый блок',
          text: '',
          shape,
          tone: 'dark',
          fontSize: 14,
          fontFamily: 'sans',
          highlighted: false,
          bold: false,
          kind: 'block',
        },
        style: { width: size.width, height: size.height },
        zIndex: 1,
      }
      setNodes((previous) => {
        const withNode = [
          ...previous.map((item) => (item.selected ? { ...item, selected: false } : item)),
          node,
        ]
        const adopted = adoptIntoGroup(withNode, node.id)
        return fitGroups(resolveCollisions(adopted, 18, undefined, node.id))
      })
      setEdges((previous) => previous.map((edge) => ({ ...edge, selected: false })))
      setSelectedNodeId(node.id)
      setSelectedEdgeId(null)
      setEditingNodeId(node.id)
      setMenu(null)
      play('create')
    },
    [centerFlowPosition, record, play],
  )

  const addHeadingAt = useCallback(
    (position?: { x: number; y: number }) => {
      record()
      const size = { width: 360, height: 110 }
      const center = position ?? centerFlowPosition()
      const spot = findFreeSpot(
        nodesRef.current,
        { x: center.x - size.width / 2, y: center.y - size.height / 2 },
        size,
      )
      const lightCanvas = appearance.theme === 'light-grid' || appearance.theme === 'paper'
      const node: AppNode = {
        id: uid(),
        type: 'block',
        position: spot,
        data: {
          title: 'Заголовок',
          text: '',
          shape: 'rectangle',
          tone: lightCanvas ? 'light' : 'outline',
          fontSize: 26,
          fontFamily: 'grotesk',
          highlighted: false,
          bold: true,
          kind: 'heading',
          background: 'transparent',
          borderColor: 'transparent',
        },
        style: { width: size.width, height: size.height },
        zIndex: 1,
      }
      setNodes((previous) => {
        const withNode = [
          ...previous.map((item) => (item.selected ? { ...item, selected: false } : item)),
          node,
        ]
        const adopted = adoptIntoGroup(withNode, node.id)
        return fitGroups(resolveCollisions(adopted, 18, undefined, node.id))
      })
      setEdges((previous) => previous.map((edge) => ({ ...edge, selected: false })))
      setSelectedNodeId(node.id)
      setSelectedEdgeId(null)
      setEditingNodeId(node.id)
      setMenu(null)
      setHeadingMode(false)
      play('create')
    },
    [appearance.theme, centerFlowPosition, record, play],
  )

  const addConnection = useCallback(
    (source: string, target: string) => {
      if (source === target) return
      const sourceNode = nodesRef.current.find((node) => node.id === source)
      const targetNode = nodesRef.current.find((node) => node.id === target)
      if (!sourceNode || !targetNode) return
      if (sourceNode.type === 'group' || targetNode.type === 'group') return
      if (edgesRef.current.some((edge) => edge.source === source && edge.target === target)) return

      record()
      const color = EDGE_COLORS[2]
      const edge: AppEdge = {
        id: uid(),
        source,
        target,
        type: 'floating',
        data: { color, label: '' },
        style: { stroke: color, strokeWidth: 1.4 },
        markerEnd: { type: MarkerType.ArrowClosed, color, width: 18, height: 18 },
      }
      setEdges((previous) => [...previous, edge])
      setSelectedEdgeId(edge.id)
      setSelectedNodeId(null)
      setConnectFrom(null)
      play('toggle')
    },
    [record, play],
  )

  const startConnect = useCallback((id: string) => {
    setConnectFrom(id)
    setSelectedNodeId(null)
    setSelectedEdgeId(null)
    setMenu(null)
  }, [])

  const updateNodeData = useCallback(
    (id: string, patch: Partial<NodeData>) => {
      if (patch.title !== undefined || patch.text !== undefined) {
        recordText()
      } else {
        record()
      }
      setNodes((previous) => {
        let override: { id: string; width: number; height: number } | undefined
        const updated = previous.map((node) => {
          if (node.id !== id) return node
          let next: AppNode = { ...node, data: { ...node.data, ...patch } }
          if (patch.shape) {
            const shape = patch.shape as Shape
            let width = 240
            let height = 140
            if (shape === 'square') {
              width = 180
              height = 180
            } else if (shape === 'circle') {
              width = 200
              height = 200
            } else if (shape === 'diamond') {
              width = 200
              height = 200
            } else if (shape === 'triangle') {
              width = 220
              height = 190
            }
            next = { ...next, width, height, style: { ...next.style, width, height } }
            override = { id, width, height }
          }
          return next
        })
        return override ? fitGroups(resolveCollisions(updated, 18, override)) : updated
      })
    },
    [record, recordText],
  )

  const openTextMenu = useCallback(
    (event: React.MouseEvent, id: string, field: TextField, start: number, end: number, text: string) => {
      event.preventDefault()
      event.stopPropagation()
      setMenu(null)
      setSelectedNodeId(id)
      setSelectedEdgeId(null)
      setNodes((previous) =>
        previous.map((item) => ({ ...item, selected: item.id === id })),
      )
      setTextMenu({ x: event.clientX, y: event.clientY, nodeId: id, field, start, end, text })
    },
    [],
  )

  const applyTextFormat = useCallback(
    (action: TextFormatAction, value?: string) => {
      const state = textMenu
      if (!state) return
      const node = nodesRef.current.find((item) => item.id === state.nodeId)
      if (!node) return
      const raw = String(state.field === 'title' ? node.data.title ?? '' : node.data.text ?? '')
      let start = Math.min(state.start, raw.length)
      let end = Math.min(state.end, raw.length)
      if (end <= start || raw.slice(start, end) !== state.text) {
        const found = state.text ? raw.indexOf(state.text) : -1
        if (found < 0) return
        start = found
        end = found + state.text.length
      }
      if (end <= start) return

      let open = ''
      let close = ''
      if (action === 'bold') {
        open = '**'
        close = '**'
      } else if (action === 'italic') {
        open = '*'
        close = '*'
      } else if (action === 'underline') {
        open = '__'
        close = '__'
      } else if (action === 'color' && value) {
        open = `{c:${value}}`
        close = '{/c}'
      } else if (action === 'font' && value) {
        open = `{f:${value}}`
        close = '{/f}'
      } else if (action === 'size' && value) {
        open = `{s:${value}}`
        close = '{/s}'
      }

      let next: string
      let nextStart: number
      let nextEnd: number

      if (action === 'link' && value) {
        const label = state.text
        const inserted = `[${label}](${value})`
        next = `${raw.slice(0, start)}${inserted}${raw.slice(end)}`
        nextStart = start
        nextEnd = start + inserted.length
      } else if (open) {
        const wrappedBefore = raw.slice(Math.max(0, start - open.length), start) === open
        const wrappedAfter = raw.slice(end, end + close.length) === close
        if (wrappedBefore && wrappedAfter) {
          next = `${raw.slice(0, start - open.length)}${raw.slice(start, end)}${raw.slice(end + close.length)}`
          nextStart = start - open.length
          nextEnd = nextStart + (end - start)
        } else {
          next = `${raw.slice(0, start)}${open}${raw.slice(start, end)}${close}${raw.slice(end)}`
          nextStart = start + open.length
          nextEnd = nextStart + (end - start)
        }
      } else {
        return
      }

      updateNodeData(state.nodeId, state.field === 'title' ? { title: next } : { text: next })
      setEditingNodeId(state.nodeId)
      setTextMenu(null)
      window.requestAnimationFrame(() => {
        const element = document.querySelector<HTMLInputElement | HTMLTextAreaElement>(
          `[data-editor-node="${state.nodeId}"][data-editor-field="${state.field}"]`,
        )
        if (!element) return
        element.focus({ preventScroll: true })
        element.setSelectionRange(nextStart, nextEnd)
      })
    },
    [textMenu, updateNodeData],
  )

  const updateEdge = useCallback(
    (id: string, patch: Partial<EdgeData>) => {
      record()
      setEdges((previous) =>
        previous.map((edge) => {
          if (edge.id !== id) return edge
          const color = patch.color ?? edge.data?.color ?? EDGE_COLORS[2]
          const label = patch.label !== undefined ? patch.label : edge.data?.label
          return {
            ...edge,
            label: label || undefined,
            data: { ...edge.data, ...patch, color },
            style: { ...edge.style, stroke: color, strokeWidth: 1.4 },
            markerEnd: { type: MarkerType.ArrowClosed, color, width: 18, height: 18 },
          }
        }),
      )
    },
    [record],
  )

  const deleteNode = useCallback(
    (id: string) => {
      const node = nodesRef.current.find((item) => item.id === id)
      if (!node) return
      record()
      if (node.type === 'group') {
        setNodes((previous) =>
          previous
            .filter((item) => item.id !== id)
            .map((item) =>
              item.parentId === id
                ? {
                    ...item,
                    parentId: undefined,
                    extent: undefined,
                    position: {
                      x: node.position.x + item.position.x,
                      y: node.position.y + item.position.y,
                    },
                  }
                : item,
            ),
        )
      } else {
        setNodes((previous) => previous.filter((item) => item.id !== id))
        setEdges((previous) => previous.filter((edge) => edge.source !== id && edge.target !== id))
      }
      setSelectedNodeId(null)
      setSelectedEdgeId(null)
      setEditingNodeId(null)
      play('delete')
    },
    [record, play],
  )

  const deleteEdge = useCallback(
    (id: string) => {
      record()
      setEdges((previous) => previous.filter((edge) => edge.id !== id))
      setSelectedEdgeId(null)
      play('delete')
    },
    [record, play],
  )

  const duplicateNode = useCallback(
    (id: string) => {
      const node = nodesRef.current.find((item) => item.id === id)
      if (!node || node.type === 'group') return
      record()
      const copy: AppNode = {
        ...node,
        id: uid(),
        position: { x: node.position.x + 36, y: node.position.y + 36 },
        selected: true,
        data: {
          ...node.data,
          title: `${String(node.data.title || 'Блок')} копия`,
        },
      }
      setNodes((previous) => [
        ...previous.map((item) => (item.selected ? { ...item, selected: false } : item)),
        copy,
      ])
      setEdges((previous) => previous.map((edge) => ({ ...edge, selected: false })))
      setSelectedNodeId(copy.id)
      setSelectedEdgeId(null)
      play('create')
    },
    [record, play],
  )

  const groupSelected = useCallback(() => {
    const selected = nodesRef.current.filter(
      (node) => node.selected && node.type !== 'group' && !node.parentId,
    )
    if (selected.length < 2) return
    record()
    const bounds = boundsOf(selected)
    const padding = 30
    const top = 48
    const position = { x: bounds.x - padding, y: bounds.y - top }
    const width = bounds.width + padding * 2
    const height = bounds.height + top + padding
    const groupId = uid()
    const group: AppNode = {
      id: groupId,
      type: 'group',
      position,
      data: { title: 'Группа', text: '' },
      style: { width, height },
      zIndex: 0,
      selected: false,
    }
    const ids = new Set(selected.map((node) => node.id))
    const updated = nodesRef.current.map((node) => {
      if (!ids.has(node.id)) return node
      const absolute = absolutePosition(node, nodesRef.current)
      return {
        ...node,
        parentId: groupId,
        extent: 'parent' as const,
        position: { x: absolute.x - position.x, y: absolute.y - position.y },
        zIndex: 1,
        selected: false,
      }
    })
    setNodes([group, ...updated])
    setSelectedNodeId(groupId)
    setSelectedEdgeId(null)
  }, [record])

  const ungroup = useCallback(
    (groupId: string) => {
      const group = nodesRef.current.find((node) => node.id === groupId)
      if (!group) return
      record()
      setNodes(
        nodesRef.current
          .filter((node) => node.id !== groupId)
          .map((node) =>
            node.parentId === groupId
              ? {
                  ...node,
                  parentId: undefined,
                  extent: undefined,
                  position: {
                    x: group.position.x + node.position.x,
                    y: group.position.y + node.position.y,
                  },
                  zIndex: 1,
                }
              : node,
          ),
      )
      setSelectedNodeId(null)
      setSelectedEdgeId(null)
    },
    [record],
  )

  const handleNodesChange = useCallback((changes: NodeChange<AppNode>[]) => {
    const resizeStarted = changes.some(
      (change) => change.type === 'dimensions' && change.resizing === true,
    )
    if (resizeStarted && !resizingRef.current) {
      resizingRef.current = true
      recordRef.current()
    }
    setNodes((previous) => {
      const next = applyNodeChanges(changes, previous)
      const resizeFinished = changes.some(
        (change) => change.type === 'dimensions' && change.resizing === false,
      )
      if (resizeFinished) resizingRef.current = false
      return resizeFinished ? fitGroups(resolveCollisions(next)) : next
    })
  }, [])

  const handleEdgesChange = useCallback((changes: EdgeChange<AppEdge>[]) => {
    setEdges((previous) => applyEdgeChanges(changes, previous))
  }, [])

  const handleNodeDragStart = useCallback(
    (node: AppNode) => {
      record()
      draggedNodeRef.current = node.id
      setMenu(null)
      setNodes((previous) =>
        previous.map((item) => {
          if (item.id === node.id) return { ...item, selected: true }
          return node.selected ? item : { ...item, selected: false }
        }),
      )
      setEdges((previous) => previous.map((edge) => ({ ...edge, selected: false })))
      setSelectedNodeId(node.id)
      setSelectedEdgeId(null)
    },
    [record],
  )

  const handleNodeDragStop = useCallback(() => {
    const anchor = draggedNodeRef.current ?? undefined
    draggedNodeRef.current = null
    setNodes((previous) => {
      const adopted = anchor ? adoptIntoGroup(previous, anchor) : previous
      return fitGroups(resolveCollisions(adopted, 18, undefined, anchor))
    })
  }, [])

  const handleNodeContextMenu = useCallback((event: React.MouseEvent, node: AppNode) => {
    event.preventDefault()
    event.stopPropagation()
    setSelectedNodeId(node.id)
    setSelectedEdgeId(null)
    setNodes((previous) =>
      previous.map((item) => ({ ...item, selected: item.id === node.id })),
    )
    setEdges((previous) => previous.map((edge) => ({ ...edge, selected: false })))
    setMenu({ kind: 'node', x: event.clientX, y: event.clientY, id: node.id })
  }, [])

  const handleEdgeContextMenu = useCallback((event: React.MouseEvent, edge: AppEdge) => {
    event.preventDefault()
    event.stopPropagation()
    setSelectedEdgeId(edge.id)
    setSelectedNodeId(null)
    setEdges((previous) =>
      previous.map((item) => ({ ...item, selected: item.id === edge.id })),
    )
    setNodes((previous) => previous.map((item) => ({ ...item, selected: false })))
    setMenu({ kind: 'edge', x: event.clientX, y: event.clientY, id: edge.id })
  }, [])

  const handlePaneContextMenu = useCallback((event: React.MouseEvent | MouseEvent) => {
    event.preventDefault()
    const point =
      flowRef.current?.screenToFlowPosition({ x: event.clientX, y: event.clientY }) ?? {
        x: 0,
        y: 0,
      }
    setMenu({ kind: 'pane', x: event.clientX, y: event.clientY, flowX: point.x, flowY: point.y })
  }, [])

  const handlePaneClick = useCallback(
    (event: React.MouseEvent) => {
      if (headingMode) {
        const point = flowRef.current?.screenToFlowPosition({
          x: event.clientX,
          y: event.clientY,
        }) ?? { x: 0, y: 0 }
        addHeadingAt(point)
        return
      }
      if (drawActive) return
      if (connectTool) {
        setConnectFrom(null)
        setTextMenu(null)
        return
      }
      setMenu(null)
      setTextMenu(null)
      setConnectFrom(null)
      setSelectedNodeId(null)
      setSelectedEdgeId(null)
      setNodes((previous) =>
        previous.some((item) => item.selected)
          ? previous.map((item) => ({ ...item, selected: false }))
          : previous,
      )
      setEdges((previous) =>
        previous.some((edge) => edge.selected)
          ? previous.map((edge) => ({ ...edge, selected: false }))
          : previous,
      )
    },
    [addHeadingAt, connectTool, drawActive, headingMode],
  )

  const handleNodeClick = useCallback(
    (event: React.MouseEvent, node: AppNode) => {
      if (connectTool) {
        if (node.type === 'group') return
        setMenu(null)
        setTextMenu(null)
        if (!connectFrom) {
          startConnect(node.id)
          return
        }
        if (connectFrom === node.id) {
          setConnectFrom(null)
          return
        }
        addConnection(connectFrom, node.id)
        return
      }
      if (connectFrom) {
        if (node.id !== connectFrom) addConnection(connectFrom, node.id)
        setConnectFrom(null)
        return
      }
      const additive = event.shiftKey || event.metaKey || event.ctrlKey
      if (additive && node.type !== 'group') {
        const nextSelected = !node.selected
        setNodes((previous) =>
          previous.map((item) =>
            item.id === node.id ? { ...item, selected: nextSelected } : item,
          ),
        )
        setSelectedNodeId(nextSelected ? node.id : null)
        setSelectedEdgeId(null)
        setEdges((previous) => previous.map((edge) => ({ ...edge, selected: false })))
        setMenu(null)
        return
      }
      if (selectedNodeId === node.id && node.type !== 'group') {
        setEditingNodeId(node.id)
        return
      }
      setNodes((previous) =>
        previous.map((item) => ({ ...item, selected: item.id === node.id })),
      )
      setEdges((previous) => previous.map((edge) => ({ ...edge, selected: false })))
      setSelectedNodeId(node.id)
      setSelectedEdgeId(null)
      setMenu(null)
    },
    [addConnection, connectFrom, connectTool, selectedNodeId, startConnect],
  )

  const handleEdgeClick = useCallback((event: React.MouseEvent, edge: AppEdge) => {
    setEdges((previous) =>
      previous.map((item) => ({ ...item, selected: item.id === edge.id })),
    )
    setNodes((previous) => previous.map((item) => ({ ...item, selected: false })))
    setSelectedEdgeId(edge.id)
    setSelectedNodeId(null)
    setMenu(null)
  }, [])

  const isValidConnection = useCallback((connection: Connection | AppEdge) => {
    if (!connection.source || !connection.target || connection.source === connection.target) {
      return false
    }
    const source = nodesRef.current.find((node) => node.id === connection.source)
    const target = nodesRef.current.find((node) => node.id === connection.target)
    return Boolean(source && target && source.type !== 'group' && target.type !== 'group')
  }, [])

  const updateAppearance = useCallback((patch: Partial<CanvasAppearance>) => {
    setAppearance((previous) => ({ ...previous, ...patch }))
  }, [])

  const commitStroke = useCallback((stroke: Stroke) => {
    setStrokes((previous) => [...previous, stroke])
  }, [])

  const clearStrokes = useCallback(() => {
    setStrokes([])
    play('delete')
  }, [play])

  const toggleDraw = useCallback(() => {
    setDrawActive((previous) => {
      const next = !previous
      if (next) {
        setHeadingMode(false)
        setConnectTool(false)
        setConnectFrom(null)
        setMenu(null)
        setTextMenu(null)
        setSelectedNodeId(null)
        setEditingNodeId(null)
      }
      return next
    })
  }, [])

  const toggleHeading = useCallback(() => {
    setHeadingMode((previous) => {
      const next = !previous
      if (next) {
        setDrawActive(false)
        setConnectTool(false)
        setConnectFrom(null)
        setMenu(null)
        setTextMenu(null)
        setSelectedNodeId(null)
        setEditingNodeId(null)
      }
      return next
    })
  }, [])

  const toggleConnectTool = useCallback(() => {
    setConnectTool((previous) => {
      const next = !previous
      if (next) {
        setDrawActive(false)
        setHeadingMode(false)
        setMenu(null)
        setTextMenu(null)
        setSelectedNodeId(null)
        setSelectedEdgeId(null)
        setEditingNodeId(null)
      } else {
        setConnectFrom(null)
      }
      return next
    })
  }, [])

  const exportBoard = useMemo(
    () => ({ ...board, nodes, edges, appearance, strokes }),
    [appearance, board, edges, nodes, strokes],
  )

  const selectedNode = nodes.find((node) => node.id === selectedNodeId) ?? null
  const selectedEdge = edges.find((edge) => edge.id === selectedEdgeId) ?? null
  const selectedBlocks = nodes.filter(
    (node) => node.selected && node.type !== 'group' && !node.parentId,
  )
  const canUndo = historyRef.current.past.length > 0
  const canRedo = historyRef.current.future.length > 0

  const contextValue: BoardContextValue = useMemo(
    () => ({
      updateNodeData,
      editingNodeId,
      setEditingNodeId,
      connectFrom,
      startConnect,
      branchConnect: addConnection,
      openNodeMenu: (event, id) => {
        const node = nodesRef.current.find((item) => item.id === id)
        if (node) handleNodeContextMenu(event, node)
      },
      openEdgeMenu: (event, id) => {
        const edge = edgesRef.current.find((item) => item.id === id)
        if (edge) handleEdgeContextMenu(event, edge)
      },
      openTextMenu,
    }),
    [
      updateNodeData,
      editingNodeId,
      connectFrom,
      startConnect,
      addConnection,
      handleNodeContextMenu,
      handleEdgeContextMenu,
      openTextMenu,
    ],
  )

  const menuItems: MenuItem[] = useMemo(() => {
    if (!menu) return []
    if (menu.kind === 'pane') {
      const items: MenuItem[] = [
        {
          label: 'Новый блок',
          hint: 'ПКМ',
          onClick: () => addBlockAt({ x: menu.flowX, y: menu.flowY }),
        },
        {
          label: 'Заголовок',
          onClick: () => addHeadingAt({ x: menu.flowX, y: menu.flowY }),
        },
      ]
      if (selectedBlocks.length >= 2) {
        items.push({ label: 'Объединить в группу', onClick: groupSelected })
      }
      items.push({
        label: 'Сбросить вид',
        onClick: () => flowRef.current?.fitView({ padding: 0.35, maxZoom: 1.1 }),
      })
      return items
    }
    if (menu.kind === 'edge') {
      return [
        { label: 'Настройки связи', onClick: () => setSelectedEdgeId(menu.id) },
        {
          label: 'Удалить связь',
          danger: true,
          onClick: () => deleteEdge(menu.id),
        },
      ]
    }
    const node = nodes.find((item) => item.id === menu.id)
    if (!node) return []
    if (node.type === 'group') {
      return [
        { label: 'Настройки группы', onClick: () => setSelectedNodeId(node.id) },
        { label: 'Разгруппировать', onClick: () => ungroup(node.id) },
        { label: 'Удалить группу', danger: true, onClick: () => deleteNode(node.id) },
      ]
    }
    return [
      {
        label: 'Редактировать',
        onClick: () => {
          setSelectedNodeId(node.id)
          setEditingNodeId(node.id)
        },
      },
      { label: 'Настройки', onClick: () => setSelectedNodeId(node.id) },
      {
        label: 'Связать',
        onClick: () => {
          startConnect(node.id)
        },
      },
      { label: 'Дублировать', onClick: () => duplicateNode(node.id) },
      {
        label: Boolean(node.data.excludeFromExport) ? 'Вернуть в экспорт' : 'Исключить из экспорта',
        onClick: () =>
          updateNodeData(node.id, { excludeFromExport: !Boolean(node.data.excludeFromExport) }),
      },
      { label: 'Удалить', danger: true, onClick: () => deleteNode(node.id) },
    ]
  }, [
    menu,
    selectedBlocks.length,
    addBlockAt,
    addHeadingAt,
    groupSelected,
    deleteEdge,
    deleteNode,
    ungroup,
    startConnect,
    duplicateNode,
    updateNodeData,
    nodes,
  ])

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement
      if (target instanceof HTMLElement && target.closest('input, textarea, select, [contenteditable="true"]')) {
        if (event.key === 'Escape') target.blur()
        return
      }
      const pressed = typeof event.key === 'string' ? event.key.toLowerCase() : ''
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'z') {
        event.preventDefault()
        if (event.shiftKey) redo()
        else undo()
        return
      }
      if ((event.ctrlKey || event.metaKey) && pressed === 'y') {
        event.preventDefault()
        redo()
        return
      }
      if (!event.ctrlKey && !event.metaKey && pressed === 'd') {
        event.preventDefault()
        toggleDraw()
        return
      }
      if (!event.ctrlKey && !event.metaKey && pressed === 't') {
        event.preventDefault()
        toggleHeading()
        return
      }
      if (
        !event.ctrlKey &&
        !event.metaKey &&
        (event.code === 'KeyC' ||
          event.code === 'KeyL' ||
          pressed === 'c' ||
          pressed === 'l' ||
          pressed === 'с' ||
          pressed === 'л')
      ) {
        event.preventDefault()
        toggleConnectTool()
        return
      }
      if ((event.key === 'Delete' || event.key === 'Backspace') && !drawActive && !headingMode) {
        if (selectedNodeId) {
          event.preventDefault()
          deleteNode(selectedNodeId)
        } else if (selectedEdgeId) {
          event.preventDefault()
          deleteEdge(selectedEdgeId)
        }
      }
      if (event.key === 'Escape') {
        setDrawActive(false)
        setHeadingMode(false)
        setConnectTool(false)
        setConnectFrom(null)
        setMenu(null)
        setTextMenu(null)
        setSelectedNodeId(null)
        setSelectedEdgeId(null)
        setEditingNodeId(null)
        setNodes((previous) =>
          previous.some((item) => item.selected)
            ? previous.map((item) => ({ ...item, selected: false }))
            : previous,
        )
        setEdges((previous) =>
          previous.some((edge) => edge.selected)
            ? previous.map((edge) => ({ ...edge, selected: false }))
            : previous,
        )
      }
      if (event.key === 'Enter' && selectedNodeId && !drawActive && !headingMode) {
        const node = nodesRef.current.find((item) => item.id === selectedNodeId)
        if (node && node.type !== 'group') setEditingNodeId(selectedNodeId)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [
    selectedNodeId,
    selectedEdgeId,
    undo,
    redo,
    deleteNode,
    deleteEdge,
    drawActive,
    headingMode,
    toggleDraw,
    toggleHeading,
    toggleConnectTool,
  ])

  return (
    <div className="board-view">
      <header className="board-topbar">
        <div className="board-topbar-left">
          <button
            type="button"
            className="icon-button mobile-only"
            onClick={onToggleSidebar}
            aria-label="Открыть меню"
          >
            <MenuIcon size={18} />
          </button>
          <button type="button" className="icon-button" onClick={handleBack} aria-label="К списку дашбордов">
            <ArrowLeftIcon size={17} />
          </button>
          <input
            className="board-title-input"
            value={board.name}
            onChange={(event) => handleNameChange(event.target.value)}
            aria-label="Название дашборда"
          />
        </div>

        <div className="board-topbar-right">
          <span className="save-state">
            <span className="status-dot" aria-hidden="true" />
            Сохранено
          </span>
          <div className="toolbar-group">
            <button
              type="button"
              className="icon-button"
              onClick={undo}
              disabled={!canUndo}
              title="Отменить"
              aria-label="Отменить"
            >
              <UndoIcon size={16} />
            </button>
            <button
              type="button"
              className="icon-button"
              onClick={redo}
              disabled={!canRedo}
              title="Повторить"
              aria-label="Повторить"
            >
              <RedoIcon size={16} />
            </button>
          </div>
          <button type="button" className="button button-ghost topbar-button" onClick={() => addBlockAt()}>
            <PlusIcon size={15} />
            <span>Блок</span>
          </button>
          <button
            type="button"
            className="button button-ghost topbar-button"
            onClick={groupSelected}
            disabled={selectedBlocks.length < 2}
            title="Shift+клик по блокам, потом нажми"
          >
            <GroupIcon size={15} />
            <span>Группа</span>
          </button>
          <button type="button" className="button button-light" onClick={() => setExportOpen(true)}>
            <DownloadIcon size={15} />
            <span>Экспорт</span>
          </button>
        </div>
      </header>

      <div className="board-main">
        <BoardContext.Provider value={contextValue}>
          <BoardCanvas
            nodes={nodes}
            edges={edges}
            appearance={appearance}
            strokes={strokes}
            drawActive={drawActive}
            brush={brush}
            headingMode={headingMode}
            onStroke={commitStroke}
            onDrawStart={() => play('draw')}
            onNodesChange={handleNodesChange}
            onEdgesChange={handleEdgesChange}
            onConnect={(connection: Connection) => {
              if (connection.source && connection.target) {
                addConnection(connection.source, connection.target)
              }
            }}
            onInit={(instance) => {
              flowRef.current = instance
            }}
            onNodeContextMenu={handleNodeContextMenu}
            onEdgeContextMenu={handleEdgeContextMenu}
            onPaneContextMenu={handlePaneContextMenu}
            onPaneClick={handlePaneClick}
            onNodeClick={handleNodeClick}
            onEdgeClick={handleEdgeClick}
            onNodeDragStart={handleNodeDragStart}
            onNodeDragStop={handleNodeDragStop}
            isValidConnection={isValidConnection}
            empty={nodes.filter((node) => node.type !== 'group').length === 0}
            onCreateBlock={() => addBlockAt()}
          />
        </BoardContext.Provider>

        <Inspector
          node={selectedNode}
          edge={selectedEdge}
          onUpdateNode={updateNodeData}
          onDeleteNode={deleteNode}
          onDuplicateNode={duplicateNode}
          onUngroup={ungroup}
          onUpdateEdge={updateEdge}
          onDeleteEdge={deleteEdge}
          onClose={() => {
            setSelectedNodeId(null)
            setSelectedEdgeId(null)
          }}
        />
      </div>

      {connectFrom ? (
        <div className="connect-banner">
          <span className="status-dot" aria-hidden="true" />
          Выбери второй блок
          <button type="button" onClick={() => setConnectFrom(null)}>
            Esc
          </button>
        </div>
      ) : connectTool ? (
        <div className="connect-banner mode-banner">
          <span className="status-dot" aria-hidden="true" />
          Связь: клик по первому, затем по второму блоку
          <button type="button" onClick={() => setConnectTool(false)}>
            Esc
          </button>
        </div>
      ) : null}

      {headingMode ? (
        <div className="connect-banner mode-banner">
          <span className="status-dot" aria-hidden="true" />
          Клик по полю, чтобы поставить заголовок
          <button type="button" onClick={() => setHeadingMode(false)}>
            Esc
          </button>
        </div>
      ) : null}

      <FloatingToolbar
        onAddBlock={(shape) => addBlockAt(undefined, shape)}
        onToggleHeading={toggleHeading}
        headingMode={headingMode}
        connectTool={connectTool}
        onToggleConnect={toggleConnectTool}
        drawActive={drawActive}
        onToggleDraw={toggleDraw}
        brush={brush}
        onBrushChange={(patch) => setBrush((previous) => ({ ...previous, ...patch }))}
        appearance={appearance}
        onAppearanceChange={updateAppearance}
        onClearStrokes={clearStrokes}
        strokesCount={strokes.length}
      />

      {menu ? <ContextMenu x={menu.x} y={menu.y} items={menuItems} onClose={() => setMenu(null)} /> : null}

      {textMenu ? (
        <TextFormatMenu
          x={textMenu.x}
          y={textMenu.y}
          field={textMenu.field}
          onApply={applyTextFormat}
          onClose={() => setTextMenu(null)}
        />
      ) : null}

      {exportOpen ? (
        <ExportDialog board={exportBoard} nodes={nodes} edges={edges} onClose={() => setExportOpen(false)} />
      ) : null}
    </div>
  )
}
