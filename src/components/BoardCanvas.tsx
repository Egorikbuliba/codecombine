import {
  Background,
  BackgroundVariant,
  ConnectionMode,
  Controls,
  MiniMap,
  ReactFlow,
  type Connection,
  type EdgeChange,
  type NodeChange,
  type ReactFlowInstance,
} from '@xyflow/react'
import type { AppEdge, AppNode } from '../types'
import { BlockNode } from './BlockNode'
import { FloatingEdge } from './FloatingEdge'
import { GroupNode } from './GroupNode'

const nodeTypes = {
  block: BlockNode,
  group: GroupNode,
}

const edgeTypes = {
  floating: FloatingEdge,
  smoothstep: FloatingEdge,
}

interface BoardCanvasProps {
  nodes: AppNode[]
  edges: AppEdge[]
  onNodesChange: (changes: NodeChange<AppNode>[]) => void
  onEdgesChange: (changes: EdgeChange<AppEdge>[]) => void
  onConnect: (connection: Connection) => void
  onInit: (instance: ReactFlowInstance<AppNode, AppEdge>) => void
  onNodeContextMenu: (event: React.MouseEvent, node: AppNode) => void
  onEdgeContextMenu: (event: React.MouseEvent, edge: AppEdge) => void
  onPaneContextMenu: (event: React.MouseEvent | MouseEvent) => void
  onPaneClick: () => void
  onNodeClick: (event: React.MouseEvent, node: AppNode) => void
  onEdgeClick: (event: React.MouseEvent, edge: AppEdge) => void
  onNodeDragStart: (node: AppNode) => void
  onNodeDragStop: (node: AppNode) => void
  isValidConnection: (connection: Connection | AppEdge) => boolean
  empty: boolean
  onCreateBlock: () => void
}

export function BoardCanvas({
  nodes,
  edges,
  onNodesChange,
  onEdgesChange,
  onConnect,
  onInit,
  onNodeContextMenu,
  onEdgeContextMenu,
  onPaneContextMenu,
  onPaneClick,
  onNodeClick,
  onEdgeClick,
  onNodeDragStart,
  onNodeDragStop,
  isValidConnection,
  empty,
  onCreateBlock,
}: BoardCanvasProps) {
  return (
    <div className="canvas-wrap">
      <ReactFlow<AppNode, AppEdge>
        nodes={nodes}
        edges={edges}
        nodeTypes={nodeTypes}
        edgeTypes={edgeTypes}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onConnect={onConnect}
        onInit={onInit}
        onNodeContextMenu={onNodeContextMenu}
        onEdgeContextMenu={onEdgeContextMenu}
        onPaneContextMenu={onPaneContextMenu}
        onPaneClick={onPaneClick}
        onNodeClick={onNodeClick}
        onEdgeClick={onEdgeClick}
        onNodeDragStart={(_, node) => onNodeDragStart(node)}
        onNodeDragStop={(_, node) => onNodeDragStop(node)}
        isValidConnection={isValidConnection}
        connectionMode={ConnectionMode.Loose}
        connectionLineStyle={{ stroke: '#f5f5f2', strokeWidth: 1.2, strokeDasharray: '4 4' }}
        fitView
        fitViewOptions={{ padding: 0.35, maxZoom: 1.1 }}
        minZoom={0.2}
        maxZoom={2.2}
        elementsSelectable={false}
        selectionKeyCode={null}
        deleteKeyCode={null}
        zoomOnDoubleClick={false}
        proOptions={{ hideAttribution: true }}
        defaultEdgeOptions={{
          type: 'floating',
          style: { stroke: '#686868', strokeWidth: 1.4 },
        }}
      >
        <Background
          variant={BackgroundVariant.Dots}
          gap={28}
          size={1}
          color="rgba(255, 255, 255, 0.09)"
        />
        <Controls showInteractive={false} position="bottom-left" />
        <MiniMap
          pannable
          zoomable
          position="bottom-right"
          nodeColor={(node) => (node.type === 'group' ? '#1d1d1d' : '#5c5c5c')}
          maskColor="rgba(5, 5, 5, 0.78)"
          className="flow-minimap"
        />
      </ReactFlow>

      {empty ? (
        <div className="canvas-empty">
          <span className="eyebrow">Пустая доска</span>
          <p>Правый клик по полю или первая кнопка ниже</p>
          <button type="button" className="button button-light" onClick={onCreateBlock}>
            Создать блок
          </button>
        </div>
      ) : null}
    </div>
  )
}
