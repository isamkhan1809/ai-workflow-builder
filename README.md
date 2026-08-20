<p align="center">
  <img src="https://capsule-render.vercel.app/api?type=waving&height=220&text=AI%20Workflow%20Builder&fontAlign=50&fontAlignY=40&color=timeGradient&customColorList=6,8,12,14,20&fontColor=ffffff&fontSize=36&animation=fadeIn" width="100%" />
</p>

<p align="center">
  <img src="https://readme-typing-svg.demolab.com?font=JetBrains+Mono&weight=600&size=22&pause=1000&color=9333EA&center=true&vCenter=true&multiline=true&repeat=true&width=700&height=120&lines=Drag-and-Drop+AI+Pipeline+Builder;Connect+LLM+%7C+Search+%7C+Classifier+%7C+Code+%7C+Router;Visual+Workflow+Canvas+Powered+by+ReactFlow;Run+End-to-End+AI+Pipelines+in+Seconds" alt="Typing SVG" />
</p>

<p align="center">
  <img src="https://img.shields.io/badge/FastAPI-0.115-009688?style=for-the-badge&logo=fastapi&logoColor=white" />
  <img src="https://img.shields.io/badge/React-18-61DAFB?style=for-the-badge&logo=react&logoColor=black" />
  <img src="https://img.shields.io/badge/ReactFlow-12-FF0072?style=for-the-badge&logo=react&logoColor=white" />
  <img src="https://img.shields.io/badge/OpenAI-GPT--4o--mini-412991?style=for-the-badge&logo=openai&logoColor=white" />
  <img src="https://img.shields.io/badge/Zustand-5-brown?style=for-the-badge" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-3-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white" />
  <img src="https://img.shields.io/badge/Python-3.11-3776AB?style=for-the-badge&logo=python&logoColor=white" />
</p>

---

## Overview

**AI Workflow Builder** is a visual drag-and-drop canvas for composing and running end-to-end AI pipelines. Connect LLM nodes, web search, zero-shot classifiers, safe Python code execution, conditional routers, and output collectors into working automations — no code required.

Each node is fully configurable through a sidebar panel. Outputs wire directly into connected node inputs. Execution streams live via Server-Sent Events, showing step-by-step logs in real time.

---

## Architecture

```
┌──────────────────────────────────────────────────┐
│                   Browser                        │
│  NodePanel ──► ReactFlow Canvas ──► Config Panel │
│                      │                           │
│              ExecutionLog (SSE)                  │
└──────────────────────┬───────────────────────────┘
                       │ HTTP + SSE
┌──────────────────────▼───────────────────────────┐
│              FastAPI Backend                     │
│                                                  │
│  POST /workflow/run  ──►  Executor               │
│       │                   (topological sort)     │
│       ▼                        │                 │
│  POST /workflow/validate   ┌───▼──────────────┐  │
│  GET  /node-types          │  Node Dispatch   │  │
│  GET  /health              │  llm / search /  │  │
│                            │  classifier /    │  │
│                            │  code / router / │  │
│                            │  output          │  │
│                            └──────────────────┘  │
│                                                  │
└──────────────────────────────────────────────────┘
```

**Execution Engine:**
1. Topological sort (Kahn's algorithm) determines node execution order
2. Each node receives outputs from upstream nodes as inputs
3. Router nodes conditionally skip downstream branches
4. All results stream back to the UI via SSE

---

## API

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/health` | Health check |
| `GET` | `/node-types` | All node type definitions + config schemas |
| `POST` | `/workflow/validate` | Validate workflow structure (cycle detection, config checks) |
| `POST` | `/workflow/run` | Execute workflow, stream SSE events |

### SSE Event Types

| Event | Payload |
|-------|---------|
| `start` | `{ node_count, order }` |
| `node_start` | `{ node_id, node_type }` |
| `node_complete` | `{ node_id, node_type, output, duration_ms }` |
| `node_error` | `{ node_id, node_type, error, duration_ms }` |
| `node_skipped` | `{ node_id, node_type }` (router branches) |
| `complete` | `{ success, final_output, total_duration_ms, node_results }` |

---

## Node Types

| Node | Color | Description |
|------|-------|-------------|
| **LLM** | Purple | GPT-4o-mini with `{{variable}}` prompt templates |
| **Web Search** | Blue | DuckDuckGo search, returns top N results as text |
| **Classifier** | Amber | Zero-shot classification with configurable labels |
| **Code** | Green | Safe Python execution (restricted `exec`, timeout, no imports) |
| **Router** | Red | Conditional branching: evaluates condition, routes A or B |
| **Output** | Cyan | Final result collector with auto/text/json/markdown format |

---

## Quick Start

### Backend
```bash
cd backend
python -m venv venv && source venv/bin/activate
pip install -r requirements.txt

cp ../.env.example ../.env
# Edit .env and add your OPENAI_API_KEY

uvicorn main:app --reload --port 8000
```

### Frontend
```bash
cd frontend
npm install
npm run dev
# Open http://localhost:5173
```

### Example Workflow: Sentiment Pipeline

1. Drag **LLM** node → set prompt: `"Analyze the sentiment of: {{input}}"`
2. Drag **Classifier** node → labels: `positive, negative, neutral`
3. Drag **Router** node → condition: `label==positive`
4. Drag two **Output** nodes (one for each branch)
5. Connect: LLM → Classifier → Router → Output A (handle a) / Output B (handle b)
6. Set workflow input, click **Run Workflow**

---

## Project Structure

```
ai-workflow-builder/
├── backend/
│   ├── main.py              # FastAPI app + node type registry
│   ├── executor.py          # Topological sort + SSE execution engine
│   ├── models.py            # Pydantic models
│   ├── requirements.txt
│   └── nodes/
│       ├── llm_node.py      # GPT-4o-mini with template substitution
│       ├── search_node.py   # DuckDuckGo search
│       ├── classifier_node.py # Zero-shot classifier
│       ├── code_node.py     # Safe Python exec with AST validation
│       ├── router_node.py   # Conditional branching
│       └── output_node.py   # Output collector + formatter
└── frontend/
    ├── src/
    │   ├── App.jsx          # Root layout + toolbar
    │   ├── store/
    │   │   └── workflowStore.js  # Zustand store + SSE handling
    │   └── components/
    │       ├── WorkflowCanvas.jsx # ReactFlow canvas + drag-drop
    │       ├── NodePanel.jsx      # Draggable node palette
    │       ├── NodeConfigPanel.jsx # Sidebar config editor
    │       ├── ExecutionLog.jsx   # Live execution log
    │       └── nodes/
    │           ├── LLMNode.jsx
    │           ├── SearchNode.jsx
    │           ├── ClassifierNode.jsx
    │           ├── RouterNode.jsx
    │           └── OutputNode.jsx
    ├── package.json
    ├── vite.config.js
    └── tailwind.config.js
```

---

## Configuration

| Variable | Description | Default |
|----------|-------------|---------|
| `OPENAI_API_KEY` | OpenAI API key (required) | — |

**Router Condition Syntax:**
- `contains:<text>` — input contains substring
- `equals:<value>` — input equals value (case-insensitive)
- `startswith:<prefix>` — input starts with prefix
- `length><N>` — input length comparison
- `<field>==<value>` — dict field comparison (e.g., `label==positive`, `confidence>0.8`)

<p align="center">
  <img src="https://capsule-render.vercel.app/api?type=waving&height=120&section=footer&color=timeGradient&customColorList=6,8,12,14,20&animation=fadeIn" width="100%" />
</p>
