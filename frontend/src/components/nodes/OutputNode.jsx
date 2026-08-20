import { Handle, Position } from '@xyflow/react'
import { Download } from 'lucide-react'
import useWorkflowStore from '../../store/workflowStore'

export default function OutputNode({ id, data, selected }) {
  const nodeStatuses = useWorkflowStore((s) => s.nodeStatuses)
  const status = nodeStatuses[id]

  const statusColor = {
    running: 'border-yellow-400 shadow-yellow-400/30',
    success: 'border-cyan-400 shadow-cyan-400/30',
    error: 'border-red-400 shadow-red-400/30',
    skipped: 'border-gray-500',
  }[status?.status] || (selected ? 'border-cyan-400 shadow-cyan-400/30' : 'border-cyan-600/50')

  const outputText = status?.output
    ? (typeof status.output === 'object' ? JSON.stringify(status.output, null, 2) : String(status.output))
    : null

  return (
    <div className={`relative bg-[#001a1a] border-2 rounded-xl p-3 min-w-[200px] max-w-[260px] shadow-lg transition-all ${statusColor}`}>
      <Handle type="target" position={Position.Left} className="!left-[-6px]" />

      <div className="flex items-center gap-2 mb-2">
        <div className="w-7 h-7 bg-cyan-700 rounded-lg flex items-center justify-center">
          <Download size={14} className="text-white" />
        </div>
        <div>
          <div className="text-xs font-bold text-cyan-300 uppercase tracking-wider">Output</div>
          <div className="text-[10px] text-cyan-400/70">{data.label || 'Result'}</div>
        </div>
        {status?.status === 'running' && <div className="ml-auto w-2 h-2 bg-yellow-400 rounded-full animate-pulse" />}
        {status?.status === 'success' && <div className="ml-auto w-2 h-2 bg-cyan-400 rounded-full" />}
      </div>

      {outputText ? (
        <div className="bg-black/40 rounded-lg p-2 max-h-[120px] overflow-y-auto">
          <pre className="text-[9px] text-cyan-200/80 font-mono whitespace-pre-wrap break-words">
            {outputText.slice(0, 400)}{outputText.length > 400 ? '...' : ''}
          </pre>
        </div>
      ) : (
        <div className="bg-black/20 rounded-lg p-2 border border-dashed border-cyan-800/50">
          <p className="text-[10px] text-cyan-400/40 text-center">Awaiting output...</p>
        </div>
      )}
    </div>
  )
}
