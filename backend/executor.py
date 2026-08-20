import time
import json
from typing import Any, AsyncGenerator, Dict, List, Set
from collections import defaultdict, deque

from models import (
    Workflow, WorkflowNode, WorkflowEdge,
    ExecutionResult, NodeResult, NodeExecutionStatus, NodeType
)
from nodes import llm_node, search_node, classifier_node, code_node, router_node, output_node


def topological_sort(nodes: List[WorkflowNode], edges: List[WorkflowEdge]) -> List[str]:
    """Kahn's algorithm for topological sort of workflow nodes."""
    node_ids = {n.id for n in nodes}
    in_degree: Dict[str, int] = defaultdict(int)
    adjacency: Dict[str, List[str]] = defaultdict(list)

    for edge in edges:
        if edge.source in node_ids and edge.target in node_ids:
            adjacency[edge.source].append(edge.target)
            in_degree[edge.target] += 1

    # Initialize queue with nodes that have no incoming edges
    queue = deque(nid for nid in node_ids if in_degree[nid] == 0)
    sorted_order = []

    while queue:
        node_id = queue.popleft()
        sorted_order.append(node_id)
        for neighbor in adjacency[node_id]:
            in_degree[neighbor] -= 1
            if in_degree[neighbor] == 0:
                queue.append(neighbor)

    if len(sorted_order) != len(node_ids):
        raise ValueError("Workflow contains a cycle — cannot execute.")

    return sorted_order


def get_node_inputs(
    node_id: str,
    edges: List[WorkflowEdge],
    node_outputs: Dict[str, Any],
    workflow_inputs: Dict[str, Any],
) -> Dict[str, Any]:
    """Gather all inputs for a node from upstream node outputs and workflow inputs."""
    inputs = {}

    # Find all edges targeting this node
    incoming = [e for e in edges if e.target == node_id]

    if not incoming:
        # Root node — use workflow inputs
        return dict(workflow_inputs)

    for edge in incoming:
        source_output = node_outputs.get(edge.source)
        if source_output is not None:
            # Use targetHandle as key if available, otherwise "input"
            key = edge.targetHandle or "input"
            if isinstance(source_output, dict):
                # If source output is a dict, merge it in or use specific key
                if edge.sourceHandle and edge.sourceHandle in source_output:
                    inputs[key] = source_output[edge.sourceHandle]
                else:
                    inputs.update(source_output)
                    inputs[key] = source_output.get("output", source_output)
            else:
                inputs[key] = source_output

    return inputs


def execute_node(node: WorkflowNode, inputs: Dict[str, Any]) -> Any:
    """Dispatch to the appropriate node executor."""
    config = node.data or {}

    dispatch = {
        NodeType.LLM: llm_node.execute,
        NodeType.SEARCH: search_node.execute,
        NodeType.CLASSIFIER: classifier_node.execute,
        NodeType.CODE: code_node.execute,
        NodeType.ROUTER: router_node.execute,
        NodeType.OUTPUT: output_node.execute,
    }

    handler = dispatch.get(node.type)
    if not handler:
        raise ValueError(f"Unknown node type: {node.type}")

    return handler(config, inputs)


async def execute_workflow(workflow: Workflow) -> AsyncGenerator[str, None]:
    """
    Execute a workflow and stream SSE events for each node's status.
    Yields Server-Sent Events as strings.
    """
    start_time = time.time()

    def sse(event: str, data: dict) -> str:
        return f"event: {event}\ndata: {json.dumps(data)}\n\n"

    try:
        sorted_ids = topological_sort(workflow.nodes, workflow.edges)
    except ValueError as e:
        yield sse("error", {"error": str(e)})
        return

    node_map = {n.id: n for n in workflow.nodes}
    node_outputs: Dict[str, Any] = {}
    node_results: List[NodeResult] = []
    skipped: Set[str] = set()

    yield sse("start", {"node_count": len(sorted_ids), "order": sorted_ids})

    final_output = None

    for node_id in sorted_ids:
        node = node_map[node_id]

        if node_id in skipped:
            result = NodeResult(
                node_id=node_id,
                node_type=node.type.value,
                status=NodeExecutionStatus.SKIPPED,
            )
            node_results.append(result)
            yield sse("node_skipped", {"node_id": node_id, "node_type": node.type.value})
            continue

        yield sse("node_start", {"node_id": node_id, "node_type": node.type.value})

        node_start = time.time()
        try:
            inputs = get_node_inputs(node_id, workflow.edges, node_outputs, workflow.inputs)
            output = execute_node(node, inputs)
            duration_ms = (time.time() - node_start) * 1000

            node_outputs[node_id] = output
            final_output = output

            result = NodeResult(
                node_id=node_id,
                node_type=node.type.value,
                status=NodeExecutionStatus.SUCCESS,
                output=output,
                duration_ms=round(duration_ms, 2),
            )
            node_results.append(result)

            yield sse("node_complete", {
                "node_id": node_id,
                "node_type": node.type.value,
                "output": output if not isinstance(output, bytes) else str(output),
                "duration_ms": round(duration_ms, 2),
            })

            # Handle router branching: skip the non-chosen branch
            if node.type == NodeType.ROUTER and isinstance(output, dict):
                chosen_branch = output.get("branch", "a")
                # Find outgoing edges from this router
                for edge in workflow.edges:
                    if edge.source == node_id:
                        # Edges with sourceHandle "b" go to false branch
                        handle = (edge.sourceHandle or "a").lower()
                        if handle != chosen_branch:
                            # Mark all nodes reachable from this edge as skipped
                            _mark_skipped(edge.target, workflow.edges, node_map, skipped, node_outputs)

        except Exception as e:
            duration_ms = (time.time() - node_start) * 1000
            error_msg = str(e)
            result = NodeResult(
                node_id=node_id,
                node_type=node.type.value,
                status=NodeExecutionStatus.ERROR,
                error=error_msg,
                duration_ms=round(duration_ms, 2),
            )
            node_results.append(result)
            yield sse("node_error", {
                "node_id": node_id,
                "node_type": node.type.value,
                "error": error_msg,
                "duration_ms": round(duration_ms, 2),
            })
            # Stop execution on error
            break

    total_duration_ms = round((time.time() - start_time) * 1000, 2)

    # Extract clean final output
    if isinstance(final_output, dict) and "output" in final_output:
        clean_output = final_output["output"]
    else:
        clean_output = final_output

    success = all(r.status in (NodeExecutionStatus.SUCCESS, NodeExecutionStatus.SKIPPED) for r in node_results)

    yield sse("complete", {
        "success": success,
        "final_output": clean_output,
        "total_duration_ms": total_duration_ms,
        "node_results": [r.model_dump() for r in node_results],
    })


def _mark_skipped(
    node_id: str,
    edges: List[WorkflowEdge],
    node_map: Dict[str, WorkflowNode],
    skipped: Set[str],
    node_outputs: Dict[str, Any],
) -> None:
    """Recursively mark a node and all its dependents as skipped (if not already executed)."""
    if node_id in skipped or node_id in node_outputs:
        return
    skipped.add(node_id)
    for edge in edges:
        if edge.source == node_id:
            _mark_skipped(edge.target, edges, node_map, skipped, node_outputs)
