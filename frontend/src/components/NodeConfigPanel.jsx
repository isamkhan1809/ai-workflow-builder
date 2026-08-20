import { useState, useEffect } from 'react'
import { X, Trash2, Save } from 'lucide-react'
import useWorkflowStore from '../store/workflowStore'

const FIELD_CONFIGS = {
  llm: [
    { key: 'prompt', label: 'Prompt Template', type: 'textarea', placeholder: 'Answer this: {{input}}' },
    { key: 'system_message', label: 'System Message', type: 'text', placeholder: 'You are a helpful AI.' },
    { key: 'model', label: 'Model', type: 'select', options: ['gpt-4o-mini', 'gpt-4o'] },
    { key: 'temperature', label: 'Temperature (0-2)', type: 'number', step: 0.1, min: 0, max: 2 },
    { key: 'max_tokens', label: 'Max Tokens', type: 'number', min: 1 },
  ],
  search: [
    { key: 'query', label: 'Query Template', type: 'text', placeholder: '{{input}}' },
    { key: 'num_results', label: 'Number of Results', type: 'number', min: 1, max: 10 },
  ],
  classifier: [
    { key: 'labels', label: 'Labels (comma-separated)', type: 'tags' },
    { key: 'task_description', label: 'Task Description', type: 'text' },
  ],
  code: [
    { key: 'code', label: 'Python Code', type: 'code', placeholder: 'output = inputs.get("input", "")' },
    { key: 'timeout_ms', label: 'Timeout (ms)', type: 'number', min: 100 },
  ],
  router: [
    { key: 'condition', label: 'Condition', type: 'text', placeholder: 'contains:yes' },
    { key: 'branch_a_label', label: 'Branch A Label', type: 'text' },
    { key: 'branch_b_label', label: 'Branch B Label', type: 'text' },
  ],
  output: [
    { key: 'label', label: 'Output Label', type: 'text' },
    { key: 'format', label: 'Format', type: 'select', options: ['auto', 'text', 'json', 'markdown'] },
  ],
}

export default function NodeConfigPanel({ node }) {
  const updateNodeData = useWorkflowStore((s) => s.updateNodeData)
  const removeNode = useWorkflowStore((s) => s.removeNode)
  const setSelectedNode = useWorkflowStore((s) => s.setSelectedNode)

  const [localData, setLocalData] = useState({ ...node.data })
  const fields = FIELD_CONFIGS[node.type] || []

  useEffect(() => {
    setLocalData({ ...node.data })
  }, [node.id])

  const handleChange = (key, value) => {
    setLocalData((prev) => ({ ...prev, [key]: value }))
  }

  const handleSave = () => {
    updateNodeData(node.id, localData)
  }

  const handleDelete = () => {
    removeNode(node.id)
  }

  const typeColors = {
    llm: 'text-purple-400 border-purple-600/50',
    search: 'text-blue-400 border-blue-600/50',
    classifier: 'text-amber-400 border-amber-600/50',
    code: 'text-emerald-400 border-emerald-600/50',
    router: 'text-red-400 border-red-600/50',
    output: 'text-cyan-400 border-cyan-600/50',
  }

  return (
    <div className={`w-72 h-full bg-[#1a1a2e] border-l border-[#2a2a4a] flex flex-col shadow-2xl`}>
      {/* Header */}
      <div className={`px-4 py-3 border-b border-[#2a2a4a] flex items-center gap-2`}>
        <span className={`text-sm font-bold uppercase tracking-wider ${typeColors[node.type]?.split(' ')[0] || 'text-slate-300'}`}>
          Configure {node.type.toUpperCase()}
        </span>
        <button
          onClick={() => setSelectedNode(null)}
          className="ml-auto p-1 hover:bg-[#2a2a4a] rounded text-slate-500 hover:text-slate-300 transition-colors"
        >
          <X size={14} />
        </button>
      </div>

      {/* Node ID */}
      <div className="px-4 py-2 border-b border-[#2a2a4a]/50">
        <span className="text-[10px] text-slate-600 font-mono">ID: {node.id}</span>
      </div>

      {/* Fields */}
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4">
        {fields.map((field) => (
          <FieldEditor
            key={field.key}
            field={field}
            value={localData[field.key]}
            onChange={(val) => handleChange(field.key, val)}
          />
        ))}

        {node.type === 'router' && (
          <div className="bg-[#0f0f1a] rounded-lg p-3 border border-[#2a2a4a]">
            <p className="text-[10px] text-slate-500 font-mono leading-relaxed">
              Condition examples:<br />
              • contains:error<br />
              • equals:yes<br />
              • length&gt;100<br />
              • label==positive<br />
              • confidence&gt;0.8
            </p>
          </div>
        )}
      </div>

      {/* Actions */}
      <div className="px-4 py-3 border-t border-[#2a2a4a] flex gap-2">
        <button
          onClick={handleSave}
          className="flex-1 flex items-center justify-center gap-1.5 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold rounded-lg transition-colors"
        >
          <Save size={12} />
          Save
        </button>
        <button
          onClick={handleDelete}
          className="p-2 bg-red-900/40 hover:bg-red-700/60 text-red-400 hover:text-red-300 rounded-lg transition-colors"
          title="Delete node"
        >
          <Trash2 size={14} />
        </button>
      </div>
    </div>
  )
}

function FieldEditor({ field, value, onChange }) {
  const baseInputClass = "w-full bg-[#0f0f1a] border border-[#2a2a4a] text-slate-200 text-xs rounded-lg px-3 py-2 focus:outline-none focus:border-indigo-500 transition-colors"

  if (field.type === 'textarea') {
    return (
      <div>
        <label className="block text-[11px] font-semibold text-slate-400 mb-1.5">{field.label}</label>
        <textarea
          value={value || ''}
          onChange={(e) => onChange(e.target.value)}
          placeholder={field.placeholder}
          className={`${baseInputClass} resize-none font-mono`}
          rows={5}
        />
      </div>
    )
  }

  if (field.type === 'code') {
    return (
      <div>
        <label className="block text-[11px] font-semibold text-slate-400 mb-1.5">{field.label}</label>
        <textarea
          value={value || ''}
          onChange={(e) => onChange(e.target.value)}
          placeholder={field.placeholder}
          className={`${baseInputClass} resize-none font-mono text-emerald-300`}
          rows={8}
          spellCheck={false}
        />
        <p className="text-[9px] text-slate-600 mt-1">Set <code className="text-emerald-400">output</code> variable. <code className="text-emerald-400">inputs</code> dict is available.</p>
      </div>
    )
  }

  if (field.type === 'select') {
    return (
      <div>
        <label className="block text-[11px] font-semibold text-slate-400 mb-1.5">{field.label}</label>
        <select
          value={value || field.options[0]}
          onChange={(e) => onChange(e.target.value)}
          className={`${baseInputClass} cursor-pointer`}
        >
          {field.options.map((opt) => (
            <option key={opt} value={opt}>{opt}</option>
          ))}
        </select>
      </div>
    )
  }

  if (field.type === 'tags') {
    const tags = Array.isArray(value) ? value : (value || '').split(',').map((s) => s.trim()).filter(Boolean)
    return (
      <div>
        <label className="block text-[11px] font-semibold text-slate-400 mb-1.5">{field.label}</label>
        <input
          type="text"
          value={tags.join(', ')}
          onChange={(e) => {
            const newTags = e.target.value.split(',').map((s) => s.trim()).filter(Boolean)
            onChange(newTags)
          }}
          placeholder="positive, negative, neutral"
          className={baseInputClass}
        />
        <div className="flex flex-wrap gap-1 mt-1.5">
          {tags.map((t) => (
            <span key={t} className="text-[9px] bg-amber-900/40 text-amber-300 px-1.5 py-0.5 rounded-full">
              {t}
            </span>
          ))}
        </div>
      </div>
    )
  }

  if (field.type === 'number') {
    return (
      <div>
        <label className="block text-[11px] font-semibold text-slate-400 mb-1.5">{field.label}</label>
        <input
          type="number"
          value={value ?? ''}
          onChange={(e) => onChange(parseFloat(e.target.value))}
          min={field.min}
          max={field.max}
          step={field.step || 1}
          className={baseInputClass}
        />
      </div>
    )
  }

  return (
    <div>
      <label className="block text-[11px] font-semibold text-slate-400 mb-1.5">{field.label}</label>
      <input
        type="text"
        value={value || ''}
        onChange={(e) => onChange(e.target.value)}
        placeholder={field.placeholder}
        className={baseInputClass}
      />
    </div>
  )
}
