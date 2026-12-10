import {
  Background,
  BackgroundVariant,
  ConnectionMode,
  Controls,
  MiniMap,
  ReactFlow,
  ReactFlowProvider,
  type Connection,
  type EdgeChange,
  type NodeChange,
  type ReactFlowInstance,
} from '@xyflow/react'
import type { AppEdge, AppNode, CanvasAppearance, Stroke } from '../types'
import { BlockNode } from './BlockNode'
import { DrawLayer, type BrushSettings } from './DrawLayer'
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
  appearance: CanvasAppearance
  strokes: Stroke[]
  drawActive: boolean
  brush: BrushSettings
  headingMode: boolean
  onStroke: (stroke: Stroke) => void
  onDrawStart: () => void
  onNodesChange: (changes: NodeChange<AppNode>[]) => void
  onEdgesChange: (changes: EdgeChange<AppEdge>[]) => void
  onConnect: (connection: Connection) => void
  onInit: (instance: ReactFlowInstance<AppNode, AppEdge>) => void
  onNodeContextMenu: (event: React.MouseEvent, node: AppNode) => void
  onEdgeContextMenu: (event: React.MouseEvent, edge: AppEdge) => void
  onPaneContextMenu: (event: React.MouseEvent | MouseEvent) => void
  onPaneClick: (event: React.MouseEvent) => void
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
  appearance,
  strokes,
  drawActive,
  brush,
  headingMode,
  onStroke,
  onDrawStart,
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
  const isLight = appearance.theme === 'light-grid' || appearance.theme === 'paper'
  const showGrid = !appearance.customBackground && appearance.theme !== 'paper'
  const variant =
    appearance.theme === 'graphite' ? BackgroundVariant.Dots : BackgroundVariant.Lines
  const gridColor = isLight ? 'rgba(26, 32, 44, 0.16)' : 'rgba(255, 255, 255, 0.075)'
  const gridGap = appearance.theme === 'light-grid' ? 24 : appearance.theme === 'dark-grid' ? 34 : 28
  const className = [
    'canvas-wrap',
    `theme-${appearance.theme}`,
    appearance.customBackground ? 'has-custom-bg' : '',
    drawActive ? 'is-drawing' : '',
    headingMode ? 'is-heading-mode' : '',
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <div
      className={className}
      style={
        appearance.customBackground
          ? { backgroundImage: `url(${appearance.customBackground})` }
          : undefined
      }
    >
      <ReactFlowProvider>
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
          connectionLineStyle={{ stroke: isLight ? '#3c3c46' : '#f5f5f2', strokeWidth: 1.2, strokeDasharray: '4 4' }}
          fitView
          fitViewOptions={{ padding: 0.35, maxZoom: 1.1 }}
          minZoom={0.2}
          maxZoom={2.2}
          elementsSelectable={false}
          selectionKeyCode={null}
          deleteKeyCode={null}
          zoomOnDoubleClick={false}
          panOnDrag={!drawActive}
          zoomOnScroll={!drawActive}
          nodesDraggable={!drawActive}
          nodesConnectable={!drawActive}
          proOptions={{ hideAttribution: true }}
          defaultEdgeOptions={{
            type: 'floating',
            style: { stroke: '#686868', strokeWidth: 1.4 },
          }}
        >
          {showGrid ? (
            <Background variant={variant} gap={gridGap} size={1} color={gridColor} />
          ) : null}
          <Controls showInteractive={false} position="bottom-left" />
          <MiniMap
            pannable
            zoomable
            position="bottom-right"
            nodeColor={(node) =>
              node.type === 'group'
                ? isLight
                  ? '#d4d4ce'
                  : '#1d1d1d'
                : isLight
                  ? '#8c8c86'
                  : '#5c5c5c'
            }
            maskColor={isLight ? 'rgba(240, 240, 235, 0.82)' : 'rgba(5, 5, 5, 0.78)'}
            className={`flow-minimap ${isLight ? 'is-light' : ''}`}
          />
        </ReactFlow>

        <DrawLayer
          active={drawActive}
          strokes={strokes}
          brush={brush}
          onCommit={onStroke}
          onDrawStart={onDrawStart}
        />
      </ReactFlowProvider>

      {empty && !drawActive && !headingMode ? (
        <div className="canvas-empty">
          <span className="eyebrow">Пустая доска</span>
          <p>Правый клик по полю, нижняя панель или кнопка ниже</p>
          <button type="button" className="button button-light" onClick={onCreateBlock}>
            Создать блок
          </button>
        </div>
      ) : null}
    </div>
  )
}
