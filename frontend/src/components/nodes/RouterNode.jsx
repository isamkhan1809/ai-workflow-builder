import { Handle, Position } from '@xyflow/react'
import { GitBranch } from 'lucide-react'
import useWorkflowStore from '../../store/workflowStore'

export default function RouterNode({ id, data, selected }) {
  const nodeStatuses = useWorkflowStore((s) => s.nodeStatuses)
  const status = nodeStatuses[id]

  const statusColor = {
    running: 'border-yellow-400 shadow-yellow-400/30',
    success: 'border-green-400 shadow-green-400/30',
    error: 'border-red-400 shadow-red-400/30',
    skipped: 'border-gray-500',
  }[status?.status] || (selected ? 'border-red-400 shadow-red-400/30' : 'border-red-600/50')

  return (
    <div className={`relative bg-[#1a0808] border-2 rounded-xl p-3 min-w-[180px] max-w-[220px] shadow-lg transition-all ${statusColor}`}>
      <Handle type="target" position={Position.Left} className="!left-[-6px]" />

      <div className="flex items-center gap-2 mb-2">
        <div className="w-7 h-7 bg-red-700 rounded-lg flex items-center justify-center">
          <GitBranch size={14} className="text-white" />
        </div>
        <div>
          <div className="text-xs font-bold text-red-300 uppercase tracking-wider">Router</div>
          <div className="text-[10px] text-red-400/70">Conditional</div>
        </div>
        {status?.status === 'running' && <div className="ml-auto w-2 h-2 bg-yellow-400 rounded-full animate-pulse" />}
        {status?.status === 'success' && <div className="ml-auto w-2 h-2 bg-green-400 rounded-full" />}
      </div>

      <div className="bg-black/30 rounded-lg p-2 font-mono">
        <p className="text-[10px] text-red-200/80 truncate">if: {data.condition || 'contains:yes'}</p>
      </div>

      <div className="mt-2 grid grid-cols-2 gap-1 text-[9px]">
        <div className="bg-green-900/30 rounded px-1.5 py-1 text-green-400 border border-green-800/50">
          A: {data.branch_a_label || 'True'}
        </div>
        <div className="bg-red-900/30 rounded px-1.5 py-1 text-red-400 border border-red-800/50">
          B: {data.branch_b_label || 'False'}
        </div>
      </div>

      {status?.output && (
        <div className="mt-2 bg-red-900/20 rounded p-1.5">
          <p className="text-[9px] text-red-200/70">→ Branch {status.output?.branch?.toUpperCase()}: {status.output?.branch_label}</p>
        </div>
      )}

      {/* Two outputs: handle "a" (top-right) and "b" (bottom-right) */}
      <Handle type="source" position={Position.Right} id="a" style={{ top: '30%' }} className="!right-[-6px]" />
      <Handle type="source" position={Position.Right} id="b" style={{ top: '70%' }} className="!right-[-6px]" />
    </div>
  )
}
