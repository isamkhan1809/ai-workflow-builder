import { create } from 'zustand'
import { addEdge, applyNodeChanges, applyEdgeChanges } from '@xyflow/react'

let nodeIdCounter = 1
const genId = () => `node_${nodeIdCounter++}`

const useWorkflowStore = create((set, get) => ({
  // Canvas state
  nodes: [],
  edges: [],

  // Execution state
  isRunning: false,
  executionLog: [],
  finalOutput: null,
  nodeStatuses: {}, // nodeId -> { status, output, error, duration_ms }

  // Workflow inputs
  workflowInputs: { input: '' },

  // Node being configured
  selectedNode: null,

  // --- Node/Edge Operations ---
  onNodesChange: (changes) =>
    set({ nodes: applyNodeChanges(changes, get().nodes) }),

  onEdgesChange: (changes) =>
    set({ edges: applyEdgeChanges(changes, get().edges) }),

  onConnect: (connection) =>
    set({ edges: addEdge({ ...connection, animated: true }, get().edges) }),

  addNode: (type, position, data = {}) => {
    const defaults = {
      llm: { prompt: 'Answer this: {{input}}', system_message: 'You are a helpful AI.', model: 'gpt-4o-mini', temperature: 0.7, max_tokens: 1000 },
      search: { query: '{{input}}', num_results: 3 },
      classifier: { labels: ['positive', 'negative', 'neutral'], task_description: 'Classify the sentiment.' },
      code: { code: '# inputs dict is available\noutput = inputs.get("input", "").upper()', timeout_ms: 5000 },
      router: { condition: 'contains:yes', branch_a_label: 'True Branch', branch_b_label: 'False Branch' },
      output: { label: 'Result', format: 'auto' },
    }

    const newNode = {
      id: genId(),
      type,
      position,
      data: { ...defaults[type], ...data, label: type.toUpperCase() },
    }
    set({ nodes: [...get().nodes, newNode] })
    return newNode.id
  },

  updateNodeData: (nodeId, newData) => {
    set({
      nodes: get().nodes.map((n) =>
        n.id === nodeId ? { ...n, data: { ...n.data, ...newData } } : n
      ),
    })
  },

  removeNode: (nodeId) => {
    set({
      nodes: get().nodes.filter((n) => n.id !== nodeId),
      edges: get().edges.filter((e) => e.source !== nodeId && e.target !== nodeId),
      selectedNode: get().selectedNode?.id === nodeId ? null : get().selectedNode,
    })
  },

  setSelectedNode: (node) => set({ selectedNode: node }),

  setWorkflowInputs: (inputs) => set({ workflowInputs: inputs }),

  clearWorkflow: () =>
    set({
      nodes: [],
      edges: [],
      executionLog: [],
      finalOutput: null,
      nodeStatuses: {},
      selectedNode: null,
    }),

  // --- Execution ---
  startExecution: () =>
    set({ isRunning: true, executionLog: [], finalOutput: null, nodeStatuses: {} }),

  appendLog: (entry) =>
    set({ executionLog: [...get().executionLog, entry] }),

  setNodeStatus: (nodeId, status) =>
    set({ nodeStatuses: { ...get().nodeStatuses, [nodeId]: status } }),

  setFinalOutput: (output) => set({ finalOutput: output }),

  stopExecution: () => set({ isRunning: false }),

  // Run workflow via SSE
  runWorkflow: async () => {
    const { nodes, edges, workflowInputs } = get()
    if (!nodes.length) return

    get().startExecution()
    get().appendLog({ type: 'info', message: 'Starting workflow execution...', time: new Date().toISOString() })

    const workflow = {
      nodes: nodes.map((n) => ({
        id: n.id,
        type: n.type,
        position: n.position,
        data: n.data,
      })),
      edges: edges.map((e) => ({
        id: e.id,
        source: e.source,
        target: e.target,
        sourceHandle: e.sourceHandle,
        targetHandle: e.targetHandle,
      })),
      inputs: workflowInputs,
    }

    try {
      const response = await fetch('/api/workflow/run', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(workflow),
      })

      if (!response.ok) {
        const err = await response.json()
        get().appendLog({ type: 'error', message: `Validation failed: ${JSON.stringify(err.detail)}`, time: new Date().toISOString() })
        get().stopExecution()
        return
      }

      const reader = response.body.getReader()
      const decoder = new TextDecoder()
      let buffer = ''

      while (true) {
        const { done, value } = await reader.read()
        if (done) break

        buffer += decoder.decode(value, { stream: true })
        const lines = buffer.split('\n')
        buffer = lines.pop()

        let eventType = null
        let dataStr = null

        for (const line of lines) {
          if (line.startsWith('event: ')) {
            eventType = line.slice(7).trim()
          } else if (line.startsWith('data: ')) {
            dataStr = line.slice(6).trim()
          } else if (line === '' && eventType && dataStr) {
            try {
              const data = JSON.parse(dataStr)
              handleSSEEvent(eventType, data, get)
            } catch (e) { /* ignore parse errors */ }
            eventType = null
            dataStr = null
          }
        }
      }
    } catch (err) {
      get().appendLog({ type: 'error', message: `Network error: ${err.message}`, time: new Date().toISOString() })
    } finally {
      get().stopExecution()
    }
  },
}))

function handleSSEEvent(eventType, data, get) {
  const time = new Date().toISOString()

  switch (eventType) {
    case 'start':
      get().appendLog({ type: 'info', message: `Executing ${data.node_count} nodes in order: ${data.order?.join(' → ')}`, time })
      break

    case 'node_start':
      get().setNodeStatus(data.node_id, { status: 'running' })
      get().appendLog({ type: 'running', message: `Running ${data.node_type} node: ${data.node_id}`, time, nodeId: data.node_id })
      break

    case 'node_complete':
      get().setNodeStatus(data.node_id, { status: 'success', output: data.output, duration_ms: data.duration_ms })
      get().appendLog({
        type: 'success',
        message: `✓ ${data.node_type} node completed in ${data.duration_ms}ms`,
        output: data.output,
        time,
        nodeId: data.node_id,
      })
      break

    case 'node_error':
      get().setNodeStatus(data.node_id, { status: 'error', error: data.error, duration_ms: data.duration_ms })
      get().appendLog({ type: 'error', message: `✗ ${data.node_type} node failed: ${data.error}`, time, nodeId: data.node_id })
      break

    case 'node_skipped':
      get().setNodeStatus(data.node_id, { status: 'skipped' })
      get().appendLog({ type: 'info', message: `⊘ ${data.node_type} node skipped (router condition)`, time, nodeId: data.node_id })
      break

    case 'complete':
      get().setFinalOutput(data.final_output)
      get().appendLog({
        type: data.success ? 'success' : 'error',
        message: data.success
          ? `Workflow completed successfully in ${data.total_duration_ms}ms`
          : `Workflow completed with errors in ${data.total_duration_ms}ms`,
        time,
      })
      break

    case 'error':
      get().appendLog({ type: 'error', message: `Fatal error: ${data.error}`, time })
      break
  }
}

export default useWorkflowStore
