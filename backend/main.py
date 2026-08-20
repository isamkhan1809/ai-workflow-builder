import os
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from dotenv import load_dotenv

load_dotenv()

from models import (
    Workflow, ExecutionResult, ValidationResult, NodeTypeInfo, NodeType
)
from executor import execute_workflow, topological_sort

app = FastAPI(
    title="AI Workflow Builder API",
    description="Visual drag-and-drop AI workflow execution engine",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


NODE_TYPE_REGISTRY = [
    NodeTypeInfo(
        type="llm",
        label="LLM",
        description="Call GPT-4o-mini with a prompt template",
        color="#9333ea",
        inputs=["input"],
        outputs=["output"],
        config_fields=[
            {"name": "prompt", "type": "textarea", "label": "Prompt Template", "default": "Answer this: {{input}}"},
            {"name": "system_message", "type": "text", "label": "System Message", "default": "You are a helpful AI."},
            {"name": "model", "type": "select", "label": "Model", "options": ["gpt-4o-mini", "gpt-4o"], "default": "gpt-4o-mini"},
            {"name": "temperature", "type": "number", "label": "Temperature", "default": 0.7, "min": 0, "max": 2},
            {"name": "max_tokens", "type": "number", "label": "Max Tokens", "default": 1000},
        ],
    ),
    NodeTypeInfo(
        type="search",
        label="Web Search",
        description="Search DuckDuckGo and return top results",
        color="#2563eb",
        inputs=["input"],
        outputs=["output"],
        config_fields=[
            {"name": "query", "type": "text", "label": "Query Template", "default": "{{input}}"},
            {"name": "num_results", "type": "number", "label": "Number of Results", "default": 3, "min": 1, "max": 10},
        ],
    ),
    NodeTypeInfo(
        type="classifier",
        label="Classifier",
        description="Zero-shot text classification with configurable labels",
        color="#d97706",
        inputs=["input"],
        outputs=["label", "confidence", "reasoning"],
        config_fields=[
            {"name": "labels", "type": "tags", "label": "Labels", "default": ["positive", "negative", "neutral"]},
            {"name": "task_description", "type": "text", "label": "Task Description", "default": "Classify the sentiment of the following text."},
        ],
    ),
    NodeTypeInfo(
        type="code",
        label="Code",
        description="Execute safe Python code with access to inputs",
        color="#059669",
        inputs=["input"],
        outputs=["output"],
        config_fields=[
            {"name": "code", "type": "code", "label": "Python Code", "default": "# inputs dict is available\noutput = inputs.get('input', '').upper()"},
            {"name": "timeout_ms", "type": "number", "label": "Timeout (ms)", "default": 5000},
        ],
    ),
    NodeTypeInfo(
        type="router",
        label="Router",
        description="Route to branch A or B based on a condition",
        color="#dc2626",
        inputs=["input"],
        outputs=["a", "b"],
        config_fields=[
            {"name": "condition", "type": "text", "label": "Condition", "default": "contains:yes"},
            {"name": "branch_a_label", "type": "text", "label": "Branch A Label", "default": "True Branch"},
            {"name": "branch_b_label", "type": "text", "label": "Branch B Label", "default": "False Branch"},
        ],
    ),
    NodeTypeInfo(
        type="output",
        label="Output",
        description="Collect and display the final workflow output",
        color="#0891b2",
        inputs=["input"],
        outputs=[],
        config_fields=[
            {"name": "label", "type": "text", "label": "Output Label", "default": "Result"},
            {"name": "format", "type": "select", "label": "Format", "options": ["auto", "text", "json", "markdown"], "default": "auto"},
        ],
    ),
]


@app.get("/health")
async def health():
    return {"status": "ok", "service": "ai-workflow-builder"}


@app.get("/node-types", response_model=list[NodeTypeInfo])
async def get_node_types():
    """Return all available node types with their configuration schemas."""
    return NODE_TYPE_REGISTRY


@app.post("/workflow/validate", response_model=ValidationResult)
async def validate_workflow(workflow: Workflow):
    """Validate workflow structure without executing it."""
    errors = []
    warnings = []

    if not workflow.nodes:
        errors.append("Workflow must have at least one node.")
        return ValidationResult(valid=False, errors=errors)

    # Check for output node
    output_nodes = [n for n in workflow.nodes if n.type == NodeType.OUTPUT]
    if not output_nodes:
        warnings.append("Workflow has no Output node — results may not be collected properly.")

    # Check for cycle
    try:
        topological_sort(workflow.nodes, workflow.edges)
    except ValueError as e:
        errors.append(str(e))
        return ValidationResult(valid=False, errors=errors)

    # Check disconnected nodes (warn only)
    connected = set()
    for edge in workflow.edges:
        connected.add(edge.source)
        connected.add(edge.target)
    for node in workflow.nodes:
        if node.id not in connected and len(workflow.nodes) > 1:
            warnings.append(f"Node '{node.id}' ({node.type}) is not connected to any other node.")

    # Validate node configs
    for node in workflow.nodes:
        if node.type == NodeType.LLM and not node.data.get("prompt"):
            warnings.append(f"LLM node '{node.id}' has no prompt template configured.")
        if node.type == NodeType.CODE and not node.data.get("code"):
            warnings.append(f"Code node '{node.id}' has no code configured.")
        if node.type == NodeType.CLASSIFIER:
            labels = node.data.get("labels", [])
            if not labels or len(labels) < 2:
                errors.append(f"Classifier node '{node.id}' must have at least 2 labels.")

    return ValidationResult(valid=len(errors) == 0, errors=errors, warnings=warnings)


@app.post("/workflow/run")
async def run_workflow(workflow: Workflow):
    """
    Execute a workflow and stream execution status via Server-Sent Events.
    Each event is JSON with fields: event type, node_id, status, output/error.
    """
    validation = await validate_workflow(workflow)
    if not validation.valid:
        raise HTTPException(status_code=400, detail={"errors": validation.errors})

    async def event_stream():
        async for event in execute_workflow(workflow):
            yield event

    return StreamingResponse(
        event_stream(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "X-Accel-Buffering": "no",
        },
    )
