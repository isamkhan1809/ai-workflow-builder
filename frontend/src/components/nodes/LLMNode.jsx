import { Handle, Position } from '@xyflow/react'
import { Brain } from 'lucide-react'
import useWorkflowStore from '../../store/workflowStore'

export default function LLMNode({ id, data, selected }) {
  const nodeStatuses = useWorkflowStore((s) => s.nodeStatuses)
  const status = nodeStatuses[id]

  const statusColor = {
    running: 'border-yellow-400 shadow-yellow-400/30',
    success: 'border-green-400 shadow-green-400/30',
    error: 'border-red-400 shadow-red-400/30',
    skipped: 'border-gray-500 shadow-gray-500/20',
  }[status?.status] || (selected ? 'border-purple-400 shadow-purple-400/30' : 'border-purple-600/50')

  return (
    <div className={`relative bg-[#1a0a2e] border-2 rounded-xl p-3 min-w-[180px] max-w-[220px] shadow-lg transition-all ${statusColor}`}>
      <Handle type="target" position={Position.Left} className="!left-[-6px]" />

      <div className="flex items-center gap-2 mb-2">
        <div className="w-7 h-7 bg-purple-600 rounded-lg flex items-center justify-center">
          <Brain size={14} className="text-white" />
        </div>
        <div>
          <div className="text-xs font-bold text-purple-300 uppercase tracking-wider">LLM</div>
          <div className="text-[10px] text-purple-400/70">{data.model || 'gpt-4o-mini'}</div>
        </div>
        {status?.status === 'running' && (
          <div className="ml-auto w-2 h-2 bg-yellow-400 rounded-full animate-pulse" />
        )}
        {status?.status === 'success' && (
          <div className="ml-auto w-2 h-2 bg-green-400 rounded-full" />
        )}
        {status?.status === 'error' && (
          <div className="ml-auto w-2 h-2 bg-red-400 rounded-full" />
        )}
      </div>

      <div className="bg-black/30 rounded-lg p-2">
        <p className="text-[10px] text-purple-200/80 font-mono leading-relaxed truncate" title={data.prompt}>
          {data.prompt?.slice(0, 60) || 'No prompt set'}
          {data.prompt?.length > 60 ? '...' : ''}
        </p>
      </div>

      {status?.output && (
        <div className="mt-2 bg-purple-900/20 rounded-lg p-2">
          <p className="text-[9px] text-purple-200/60 truncate">{String(status.output).slice(0, 80)}</p>
        </div>
      )}

      <Handle type="source" position={Position.Right} className="!right-[-6px]" />
    </div>
  )
}
