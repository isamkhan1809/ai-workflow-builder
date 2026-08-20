from pydantic import BaseModel, Field
from typing import Any, Dict, List, Optional
from enum import Enum


class NodeType(str, Enum):
    LLM = "llm"
    SEARCH = "search"
    CLASSIFIER = "classifier"
    CODE = "code"
    ROUTER = "router"
    OUTPUT = "output"


class NodePosition(BaseModel):
    x: float = 0
    y: float = 0


class WorkflowNode(BaseModel):
    id: str
    type: NodeType
    position: NodePosition = Field(default_factory=NodePosition)
    data: Dict[str, Any] = Field(default_factory=dict)


class WorkflowEdge(BaseModel):
    id: str
    source: str
    target: str
    sourceHandle: Optional[str] = None
    targetHandle: Optional[str] = None


class Workflow(BaseModel):
    nodes: List[WorkflowNode]
    edges: List[WorkflowEdge]
    inputs: Dict[str, Any] = Field(default_factory=dict)


class NodeExecutionStatus(str, Enum):
    PENDING = "pending"
    RUNNING = "running"
    SUCCESS = "success"
    ERROR = "error"
    SKIPPED = "skipped"


class NodeResult(BaseModel):
    node_id: str
    node_type: str
    status: NodeExecutionStatus
    output: Optional[Any] = None
    error: Optional[str] = None
    duration_ms: Optional[float] = None


class ExecutionResult(BaseModel):
    success: bool
    node_results: List[NodeResult] = Field(default_factory=list)
    final_output: Optional[Any] = None
    error: Optional[str] = None
    total_duration_ms: Optional[float] = None


class ValidationResult(BaseModel):
    valid: bool
    errors: List[str] = Field(default_factory=list)
    warnings: List[str] = Field(default_factory=list)


class NodeTypeInfo(BaseModel):
    type: str
    label: str
    description: str
    color: str
    inputs: List[str]
    outputs: List[str]
    config_fields: List[Dict[str, Any]]
