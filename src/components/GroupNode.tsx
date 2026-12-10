import { NodeResizer, type NodeProps } from '@xyflow/react'
import type { AppNode } from '../types'
import { useBoardContext } from './BoardContext'

export function GroupNode({ id, data, selected }: NodeProps<AppNode>) {
  const { openNodeMenu } = useBoardContext()
  return (
    <div
      className={`group-node ${selected ? 'is-selected' : ''}`}
      onContextMenu={(event) => openNodeMenu(event, id)}
    >
      <NodeResizer
        minWidth={240}
        minHeight={180}
        isVisible={selected}
        lineClassName="node-resize-line"
        handleClassName="node-resize-handle"
      />
      <div className="group-label">{String(data.title || 'Группа')}</div>
    </div>
  )
}
