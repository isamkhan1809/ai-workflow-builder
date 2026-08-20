from typing import Any, Dict


def execute(config: Dict[str, Any], inputs: Dict[str, Any]) -> Dict[str, Any]:
    """
    Output Collector Node: final node in a workflow.
    Collects all inputs and formats them for display.
    """
    label = config.get("label", "Workflow Output")
    format_type = config.get("format", "auto")  # auto, text, json, markdown

    # Gather all inputs
    if len(inputs) == 1:
        raw_output = next(iter(inputs.values()))
    else:
        raw_output = inputs

    # Format the output
    formatted = _format_output(raw_output, format_type)

    return {
        "label": label,
        "output": formatted,
        "raw": raw_output,
        "format": format_type,
    }


def _format_output(value: Any, format_type: str) -> str:
    """Format the output value based on the requested format."""
    import json

    if format_type == "json":
        if isinstance(value, (dict, list)):
            return json.dumps(value, indent=2, ensure_ascii=False)
        return json.dumps({"output": str(value)}, indent=2)

    if format_type == "text":
        if isinstance(value, dict):
            lines = []
            for k, v in value.items():
                lines.append(f"{k}: {v}")
            return "\n".join(lines)
        return str(value)

    if format_type == "markdown":
        if isinstance(value, dict):
            lines = ["## Output\n"]
            for k, v in value.items():
                lines.append(f"**{k}:** {v}\n")
            return "\n".join(lines)
        return f"## Output\n\n{value}"

    # Auto: detect and format intelligently
    if isinstance(value, dict):
        try:
            return json.dumps(value, indent=2, ensure_ascii=False)
        except Exception:
            return str(value)
    return str(value)
