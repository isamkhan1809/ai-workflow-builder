import { useState } from 'react'
import { Play, Trash2, Zap, Github, Settings } from 'lucide-react'
import WorkflowCanvas from './components/WorkflowCanvas'
import NodePanel from './components/NodePanel'
import ExecutionLog from './components/ExecutionLog'
import useWorkflowStore from './store/workflowStore'

export default function App() {
  const isRunning = useWorkflowStore((s) => s.isRunning)
  const runWorkflow = useWorkflowStore((s) => s.runWorkflow)
  const clearWorkflow = useWorkflowStore((s) => s.clearWorkflow)
  const nodes = useWorkflowStore((s) => s.nodes)
  const workflowInputs = useWorkflowStore((s) => s.workflowInputs)
  const setWorkflowInputs = useWorkflowStore((s) => s.setWorkflowInputs)

  const [showInputs, setShowInputs] = useState(false)
  const [logHeight] = useState(200)

  const handleRun = () => {
    if (!isRunning && nodes.length > 0) {
      runWorkflow()
    }
  }

  return (
    <div className="h-screen flex flex-col bg-[#0f0f1a] text-slate-200">
      {/* Top Bar */}
      <header className="h-12 flex items-center px-4 gap-4 border-b border-[#2a2a4a] bg-[#1a1a2e] flex-shrink-0 z-20">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 bg-gradient-to-br from-purple-600 to-indigo-600 rounded-lg flex items-center justify-center">
            <Zap size={14} className="text-white" />
          </div>
          <span className="font-bold text-sm text-slate-100">AI Workflow Builder</span>
          <span className="text-[10px] text-slate-600 border border-[#2a2a4a] px-1.5 py-0.5 rounded">v1.0</span>
        </div>

        <div className="ml-auto flex items-center gap-2">
          {/* Workflow Input */}
          <div className="relative">
            <button
              onClick={() => setShowInputs(!showInputs)}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs text-slate-400 hover:text-slate-200 border border-[#2a2a4a] hover:border-indigo-500/50 rounded-lg transition-all"
            >
              <Settings size={12} />
              Inputs
            </button>
            {showInputs && (
              <div className="absolute top-full right-0 mt-2 w-72 bg-[#1a1a2e] border border-[#2a2a4a] rounded-xl shadow-2xl p-4 z-50">
                <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-3">Workflow Inputs</p>
                <div>
                  <label className="text-[11px] text-slate-500 mb-1 block">input</label>
                  <textarea
                    value={workflowInputs.input || ''}
                    onChange={(e) => setWorkflowInputs({ ...workflowInputs, input: e.target.value })}
                    placeholder="Enter the initial input for your workflow..."
                    className="w-full bg-[#0f0f1a] border border-[#2a2a4a] text-slate-200 text-xs rounded-lg px-3 py-2 resize-none focus:outline-none focus:border-indigo-500"
                    rows={3}
                  />
                </div>
                <p className="text-[9px] text-slate-600 mt-2">
                  Use <code className="text-indigo-400">{'{{input}}'}</code> in prompts to reference this value.
                </p>
              </div>
            )}
          </div>

          <button
            onClick={clearWorkflow}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs text-slate-400 hover:text-red-400 border border-[#2a2a4a] hover:border-red-500/50 rounded-lg transition-all"
          >
            <Trash2 size={12} />
            Clear
          </button>

          <button
            onClick={handleRun}
            disabled={isRunning || nodes.length === 0}
            className={`flex items-center gap-1.5 px-4 py-1.5 text-xs font-bold rounded-lg transition-all ${
              isRunning || nodes.length === 0
                ? 'bg-slate-700 text-slate-500 cursor-not-allowed'
                : 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg shadow-indigo-500/20'
            }`}
          >
            {isRunning ? (
              <>
                <span className="w-2 h-2 bg-yellow-400 rounded-full animate-pulse" />
                Running...
              </>
            ) : (
              <>
                <Play size={12} />
                Run Workflow
              </>
            )}
          </button>

          <a
            href="https://github.com/isamkhan1809/ai-workflow-builder"
            target="_blank"
            rel="noopener noreferrer"
            className="p-1.5 text-slate-500 hover:text-slate-300 transition-colors"
          >
            <Github size={16} />
          </a>
        </div>
      </header>

      {/* Main area */}
      <div className="flex flex-1 overflow-hidden">
        <NodePanel />
        <div className="flex-1 flex flex-col overflow-hidden">
          <WorkflowCanvas />
          <ExecutionLog height={logHeight} />
        </div>
      </div>
    </div>
  )
}
