import { useCallback, useRef, useState } from 'react'
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  BackgroundVariant,
  Panel,
} from '@xyflow/react'
import '@xyflow/react/dist/style.css'

import useWorkflowStore from '../store/workflowStore'
import LLMNode from './nodes/LLMNode'
import SearchNode from './nodes/SearchNode'
import ClassifierNode from './nodes/ClassifierNode'
import RouterNode from './nodes/RouterNode'
import OutputNode from './nodes/OutputNode'
import NodeConfigPanel from './NodeConfigPanel'

const nodeTypes = {
  llm: LLMNode,
  search: SearchNode,
  classifier: ClassifierNode,
  router: RouterNode,
  output: OutputNode,
}

export default function WorkflowCanvas() {
  const nodes = useWorkflowStore((s) => s.nodes)
  const edges = useWorkflowStore((s) => s.edges)
  const onNodesChange = useWorkflowStore((s) => s.onNodesChange)
  const onEdgesChange = useWorkflowStore((s) => s.onEdgesChange)
  const onConnect = useWorkflowStore((s) => s.onConnect)
  const addNode = useWorkflowStore((s) => s.addNode)
  const setSelectedNode = useWorkflowStore((s) => s.setSelectedNode)
  const selectedNode = useWorkflowStore((s) => s.selectedNode)

  const reactFlowWrapper = useRef(null)
  const [reactFlowInstance, setReactFlowInstance] = useState(null)

  const onDragOver = useCallback((event) => {
    event.preventDefault()
    event.dataTransfer.dropEffect = 'move'
  }, [])

  const onDrop = useCallback(
    (event) => {
      event.preventDefault()
      const type = event.dataTransfer.getData('application/reactflow')
      if (!type || !reactFlowInstance) return

      const bounds = reactFlowWrapper.current.getBoundingClientRect()
      const position = reactFlowInstance.screenToFlowPosition({
        x: event.clientX - bounds.left,
        y: event.clientY - bounds.top,
      })

      addNode(type, position)
    },
    [reactFlowInstance, addNode]
  )

  const onNodeClick = useCallback(
    (_, node) => {
      setSelectedNode(node)
    },
    [setSelectedNode]
  )

  const onPaneClick = useCallback(() => {
    setSelectedNode(null)
  }, [setSelectedNode])

  return (
    <div className="flex-1 relative" ref={reactFlowWrapper}>
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onConnect={onConnect}
        nodeTypes={nodeTypes}
        onInit={setReactFlowInstance}
        onDrop={onDrop}
        onDragOver={onDragOver}
        onNodeClick={onNodeClick}
        onPaneClick={onPaneClick}
        fitView
        deleteKeyCode="Delete"
        multiSelectionKeyCode="Shift"
        defaultEdgeOptions={{
          animated: true,
          style: { stroke: '#6366f1', strokeWidth: 2 },
        }}
      >
        <Background
          variant={BackgroundVariant.Dots}
          gap={20}
          size={1}
          color="#2a2a4a"
        />
        <Controls className="!bottom-4 !left-4" />
        <MiniMap
          className="!bottom-4 !right-4"
          nodeColor={(n) => {
            const colors = {
              llm: '#9333ea',
              search: '#2563eb',
              classifier: '#d97706',
              code: '#059669',
              router: '#dc2626',
              output: '#0891b2',
            }
            return colors[n.type] || '#6366f1'
          }}
          maskColor="rgba(0,0,0,0.7)"
        />

        {nodes.length === 0 && (
          <Panel position="top-center">
            <div className="mt-20 text-center pointer-events-none">
              <div className="text-4xl mb-3">⬡</div>
              <p className="text-slate-500 text-sm">Drag nodes from the panel to get started</p>
              <p className="text-slate-600 text-xs mt-1">Connect them to build your AI pipeline</p>
            </div>
          </Panel>
        )}
      </ReactFlow>

      {/* Node config panel */}
      {selectedNode && (
        <div className="absolute top-0 right-0 h-full z-10">
          <NodeConfigPanel node={selectedNode} />
        </div>
      )}
    </div>
  )
}

