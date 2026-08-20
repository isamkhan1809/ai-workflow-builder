import { Brain, Search, Tag, Code2, GitBranch, Download, ChevronRight } from 'lucide-react'

const NODE_TYPES = [
  {
    type: 'llm',
    label: 'LLM',
    description: 'GPT-4o-mini prompt template',
    icon: Brain,
    color: 'bg-purple-600',
    textColor: 'text-purple-300',
    borderColor: 'border-purple-600/50',
    hoverBg: 'hover:bg-purple-900/20',
  },
  {
    type: 'search',
    label: 'Web Search',
    description: 'DuckDuckGo search results',
    icon: Search,
    color: 'bg-blue-600',
    textColor: 'text-blue-300',
    borderColor: 'border-blue-600/50',
    hoverBg: 'hover:bg-blue-900/20',
  },
  {
    type: 'classifier',
    label: 'Classifier',
    description: 'Zero-shot text classifier',
    icon: Tag,
    color: 'bg-amber-600',
    textColor: 'text-amber-300',
    borderColor: 'border-amber-600/50',
    hoverBg: 'hover:bg-amber-900/20',
  },
  {
    type: 'code',
    label: 'Code',
    description: 'Safe Python execution',
    icon: Code2,
    color: 'bg-emerald-600',
    textColor: 'text-emerald-300',
    borderColor: 'border-emerald-600/50',
    hoverBg: 'hover:bg-emerald-900/20',
  },
  {
    type: 'router',
    label: 'Router',
    description: 'Conditional branching',
    icon: GitBranch,
    color: 'bg-red-700',
    textColor: 'text-red-300',
    borderColor: 'border-red-600/50',
    hoverBg: 'hover:bg-red-900/20',
  },
  {
    type: 'output',
    label: 'Output',
    description: 'Collect final results',
    icon: Download,
    color: 'bg-cyan-700',
    textColor: 'text-cyan-300',
    borderColor: 'border-cyan-600/50',
    hoverBg: 'hover:bg-cyan-900/20',
  },
]

export default function NodePanel() {
  const onDragStart = (event, nodeType) => {
    event.dataTransfer.setData('application/reactflow', nodeType)
    event.dataTransfer.effectAllowed = 'move'
  }

  return (
    <aside className="w-56 bg-[#1a1a2e] border-r border-[#2a2a4a] flex flex-col h-full select-none">
      <div className="px-4 py-3 border-b border-[#2a2a4a]">
        <h2 className="text-xs font-bold text-slate-300 uppercase tracking-widest">Node Palette</h2>
        <p className="text-[10px] text-slate-500 mt-0.5">Drag nodes to canvas</p>
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-2">
        {NODE_TYPES.map((node) => {
          const Icon = node.icon
          return (
            <div
              key={node.type}
              draggable
              onDragStart={(e) => onDragStart(e, node.type)}
              className={`
                flex items-center gap-3 p-2.5 rounded-xl border cursor-grab active:cursor-grabbing
                bg-[#0f0f1a] ${node.borderColor} ${node.hoverBg}
                transition-all duration-150 group
              `}
            >
              <div className={`w-8 h-8 ${node.color} rounded-lg flex items-center justify-center flex-shrink-0`}>
                <Icon size={15} className="text-white" />
              </div>
              <div className="flex-1 min-w-0">
                <div className={`text-xs font-semibold ${node.textColor}`}>{node.label}</div>
                <div className="text-[9px] text-slate-500 truncate">{node.description}</div>
              </div>
              <ChevronRight size={12} className="text-slate-600 group-hover:text-slate-400 transition-colors" />
            </div>
          )
        })}
      </div>

      <div className="px-4 py-3 border-t border-[#2a2a4a]">
        <p className="text-[10px] text-slate-600 text-center">
          Connect nodes by dragging<br />handle to handle
        </p>
      </div>
    </aside>
  )
}
