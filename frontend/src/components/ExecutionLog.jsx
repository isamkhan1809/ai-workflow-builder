import { useRef, useEffect } from 'react'
import { Terminal, ChevronDown, Trash2 } from 'lucide-react'
import useWorkflowStore from '../store/workflowStore'

const LOG_COLORS = {
  info: 'text-slate-400',
  running: 'text-yellow-400',
  success: 'text-green-400',
  error: 'text-red-400',
}

const LOG_PREFIXES = {
  info: '  ◦',
  running: '  ▶',
  success: '  ✓',
  error: '  ✗',
}

export default function ExecutionLog({ height = 200 }) {
  const executionLog = useWorkflowStore((s) => s.executionLog)
  const isRunning = useWorkflowStore((s) => s.isRunning)
  const finalOutput = useWorkflowStore((s) => s.finalOutput)
  const stopExecution = useWorkflowStore((s) => s.stopExecution)
  const bottomRef = useRef(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [executionLog])

  const handleClear = () => {
    useWorkflowStore.setState({ executionLog: [], finalOutput: null, nodeStatuses: {} })
  }

  return (
    <div className="bg-[#0a0a15] border-t border-[#2a2a4a] flex flex-col" style={{ height }}>
      {/* Header */}
      <div className="flex items-center gap-2 px-4 py-2 border-b border-[#2a2a4a] flex-shrink-0">
        <Terminal size={13} className="text-slate-500" />
        <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Execution Log</span>
        {isRunning && (
          <span className="ml-2 flex items-center gap-1 text-[10px] text-yellow-400">
            <span className="w-1.5 h-1.5 bg-yellow-400 rounded-full animate-pulse" />
            Running...
          </span>
        )}
        <div className="ml-auto flex items-center gap-2">
          <span className="text-[10px] text-slate-600">{executionLog.length} events</span>
          <button
            onClick={handleClear}
            className="p-1 hover:bg-[#2a2a4a] rounded transition-colors text-slate-600 hover:text-slate-400"
            title="Clear log"
          >
            <Trash2 size={11} />
          </button>
        </div>
      </div>

      {/* Log entries */}
      <div className="flex-1 overflow-y-auto px-4 py-2 font-mono text-[11px] space-y-0.5">
        {executionLog.length === 0 ? (
          <p className="text-slate-600 text-center py-4">Build a workflow and click Run to see execution logs here.</p>
        ) : (
          executionLog.map((entry, i) => (
            <div key={i} className="flex items-start gap-2 leading-relaxed">
              <span className="text-slate-600 text-[9px] mt-0.5 flex-shrink-0">
                {new Date(entry.time).toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' })}
              </span>
              <span className={`flex-shrink-0 ${LOG_COLORS[entry.type]}`}>
                {LOG_PREFIXES[entry.type]}
              </span>
              <span className={LOG_COLORS[entry.type]}>{entry.message}</span>
            </div>
          ))
        )}
        <div ref={bottomRef} />
      </div>

      {/* Final output preview */}
      {finalOutput && !isRunning && (
        <div className="border-t border-[#2a2a4a] px-4 py-2 bg-[#0f1a0f] flex-shrink-0">
          <div className="flex items-center gap-2 mb-1">
            <ChevronDown size={11} className="text-green-500" />
            <span className="text-[10px] font-bold text-green-400 uppercase tracking-wider">Final Output</span>
          </div>
          <pre className="text-[10px] text-green-300/80 font-mono whitespace-pre-wrap break-words max-h-20 overflow-y-auto">
            {typeof finalOutput === 'object' ? JSON.stringify(finalOutput, null, 2) : String(finalOutput)}
          </pre>
        </div>
      )}
    </div>
  )
}
