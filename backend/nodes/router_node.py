import ast
import re
from typing import Any, Dict, Tuple


def execute(config: Dict[str, Any], inputs: Dict[str, Any]) -> Dict[str, Any]:
    """
    Conditional Router Node: evaluates a condition on the input and routes
    to branch A (true) or branch B (false).

    Condition examples:
      - "contains:error"         — checks if input contains the string "error"
      - "equals:yes"             — checks if input equals "yes"
      - "length>100"             — checks if input length > 100
      - "label==positive"        — checks if input dict's 'label' field == 'positive'
      - "confidence>0.8"         — checks if input dict's 'confidence' > 0.8
    """
    condition = config.get("condition", "contains:yes")
    branch_a_label = config.get("branch_a_label", "True Branch")
    branch_b_label = config.get("branch_b_label", "False Branch")

    input_value = inputs.get("input", next(iter(inputs.values()), "")) if inputs else ""

    condition_result = _evaluate_condition(condition, input_value, inputs)

    chosen_branch = "a" if condition_result else "b"
    chosen_label = branch_a_label if condition_result else branch_b_label

    return {
        "condition": condition,
        "result": condition_result,
        "branch": chosen_branch,
        "branch_label": chosen_label,
        "input": input_value,
        "output": input_value,  # Pass input through to next node
    }


def _evaluate_condition(condition: str, input_value: Any, inputs: Dict[str, Any]) -> bool:
    """Evaluate a condition string against the input."""
    condition = condition.strip()
    input_str = str(input_value).lower()

    # contains:<substring>
    m = re.match(r"^contains:(.+)$", condition, re.IGNORECASE)
    if m:
        return m.group(1).lower() in input_str

    # equals:<value>
    m = re.match(r"^equals:(.+)$", condition, re.IGNORECASE)
    if m:
        return input_str == m.group(1).lower()

    # startswith:<prefix>
    m = re.match(r"^startswith:(.+)$", condition, re.IGNORECASE)
    if m:
        return input_str.startswith(m.group(1).lower())

    # length>N, length<N, length==N
    m = re.match(r"^length([><=!]+)(\d+)$", condition, re.IGNORECASE)
    if m:
        op, val = m.group(1), int(m.group(2))
        return _compare(len(str(input_value)), op, val)

    # field operator value (for dict inputs like classifier output)
    m = re.match(r"^(\w+)\s*([><=!]+)\s*(.+)$", condition)
    if m:
        field, op, val = m.group(1), m.group(2), m.group(3).strip()
        # Get field from inputs dict or input_value if dict
        field_value = None
        if isinstance(inputs, dict):
            field_value = inputs.get(field)
        if field_value is None and isinstance(input_value, dict):
            field_value = input_value.get(field)

        if field_value is not None:
            try:
                field_val_num = float(field_value)
                val_num = float(val)
                return _compare(field_val_num, op, val_num)
            except (ValueError, TypeError):
                return _compare(str(field_value).lower(), op, val.lower())

    # Fallback: truthy check
    return bool(input_value)


def _compare(a: Any, op: str, b: Any) -> bool:
    ops = {
        ">": lambda x, y: x > y,
        "<": lambda x, y: x < y,
        ">=": lambda x, y: x >= y,
        "<=": lambda x, y: x <= y,
        "==": lambda x, y: x == y,
        "!=": lambda x, y: x != y,
        "=": lambda x, y: x == y,
    }
    fn = ops.get(op)
    return fn(a, b) if fn else False
