import { Handle, Position } from '@xyflow/react'
import { Tag } from 'lucide-react'
import useWorkflowStore from '../../store/workflowStore'

export default function ClassifierNode({ id, data, selected }) {
  const nodeStatuses = useWorkflowStore((s) => s.nodeStatuses)
  const status = nodeStatuses[id]
  const labels = data.labels || ['positive', 'negative', 'neutral']

  const statusColor = {
    running: 'border-yellow-400 shadow-yellow-400/30',
    success: 'border-green-400 shadow-green-400/30',
    error: 'border-red-400 shadow-red-400/30',
    skipped: 'border-gray-500',
  }[status?.status] || (selected ? 'border-amber-400 shadow-amber-400/30' : 'border-amber-600/50')

  return (
    <div className={`relative bg-[#1a1200] border-2 rounded-xl p-3 min-w-[180px] max-w-[220px] shadow-lg transition-all ${statusColor}`}>
      <Handle type="target" position={Position.Left} className="!left-[-6px]" />

      <div className="flex items-center gap-2 mb-2">
        <div className="w-7 h-7 bg-amber-600 rounded-lg flex items-center justify-center">
          <Tag size={14} className="text-white" />
        </div>
        <div>
          <div className="text-xs font-bold text-amber-300 uppercase tracking-wider">Classifier</div>
          <div className="text-[10px] text-amber-400/70">{labels.length} labels</div>
        </div>
        {status?.status === 'running' && <div className="ml-auto w-2 h-2 bg-yellow-400 rounded-full animate-pulse" />}
        {status?.status === 'success' && <div className="ml-auto w-2 h-2 bg-green-400 rounded-full" />}
        {status?.status === 'error' && <div className="ml-auto w-2 h-2 bg-red-400 rounded-full" />}
      </div>

      <div className="flex flex-wrap gap-1">
        {labels.slice(0, 4).map((l) => (
          <span key={l} className="text-[9px] bg-amber-900/40 text-amber-300 px-1.5 py-0.5 rounded-full border border-amber-700/50">
            {l}
          </span>
        ))}
        {labels.length > 4 && <span className="text-[9px] text-amber-400/60">+{labels.length - 4}</span>}
      </div>

      {status?.output && (
        <div className="mt-2 bg-amber-900/20 rounded-lg p-2">
          <p className="text-[9px] text-amber-200/80 font-mono">
            → {status.output?.label} ({Math.round((status.output?.confidence || 0) * 100)}%)
          </p>
        </div>
      )}

      <Handle type="source" position={Position.Right} className="!right-[-6px]" />
    </div>
  )
}
