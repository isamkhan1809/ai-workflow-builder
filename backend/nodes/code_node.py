import ast
import sys
import io
import time
import threading
from typing import Any, Dict


# Restricted builtins — no file I/O, no subprocess, no imports of dangerous modules
SAFE_BUILTINS = {
    "abs": abs, "all": all, "any": any, "bin": bin, "bool": bool,
    "bytes": bytes, "callable": callable, "chr": chr, "dict": dict,
    "divmod": divmod, "enumerate": enumerate, "filter": filter,
    "float": float, "format": format, "frozenset": frozenset,
    "getattr": getattr, "hasattr": hasattr, "hash": hash, "hex": hex,
    "int": int, "isinstance": isinstance, "issubclass": issubclass,
    "iter": iter, "len": len, "list": list, "map": map, "max": max,
    "min": min, "next": next, "oct": oct, "ord": ord, "pow": pow,
    "print": print, "range": range, "repr": repr, "reversed": reversed,
    "round": round, "set": set, "slice": slice, "sorted": sorted,
    "str": str, "sum": sum, "tuple": tuple, "type": type, "zip": zip,
    "True": True, "False": False, "None": None,
}

FORBIDDEN_NODES = {ast.Import, ast.ImportFrom}
FORBIDDEN_CALLS = {"eval", "exec", "compile", "open", "__import__", "breakpoint"}


def _check_ast(code: str) -> None:
    """Parse and validate AST for forbidden constructs."""
    tree = ast.parse(code)
    for node in ast.walk(tree):
        if type(node) in FORBIDDEN_NODES:
            raise PermissionError("Import statements are not allowed in code nodes.")
        if isinstance(node, ast.Call):
            func = node.func
            name = None
            if isinstance(func, ast.Name):
                name = func.id
            elif isinstance(func, ast.Attribute):
                name = func.attr
            if name in FORBIDDEN_CALLS:
                raise PermissionError(f"Call to '{name}' is not allowed.")


def execute(config: Dict[str, Any], inputs: Dict[str, Any]) -> Any:
    """
    Safe Python Code Execution Node.
    Runs user-provided Python code in a restricted environment with a timeout.
    The code receives an 'inputs' dict and should set a variable named 'output'.
    """
    code = config.get("code", "output = inputs.get('input', '')")
    timeout_ms = int(config.get("timeout_ms", 5000))
    timeout_s = timeout_ms / 1000.0

    # Validate AST
    _check_ast(code)

    # Capture stdout
    stdout_capture = io.StringIO()
    result_container = {"output": None, "error": None}

    def run_code():
        try:
            local_vars = {"inputs": inputs, "output": None}
            safe_globals = {"__builtins__": SAFE_BUILTINS}

            old_stdout = sys.stdout
            sys.stdout = stdout_capture
            try:
                exec(compile(code, "<workflow_code>", "exec"), safe_globals, local_vars)
            finally:
                sys.stdout = old_stdout

            result_container["output"] = local_vars.get("output")
        except Exception as e:
            result_container["error"] = str(e)

    thread = threading.Thread(target=run_code, daemon=True)
    thread.start()
    thread.join(timeout=timeout_s)

    if thread.is_alive():
        raise TimeoutError(f"Code execution exceeded {timeout_ms}ms timeout.")

    if result_container["error"]:
        raise RuntimeError(f"Code execution error: {result_container['error']}")

    stdout_output = stdout_capture.getvalue()

    output = result_container["output"]
    if output is None and stdout_output:
        output = stdout_output.strip()

    return output if output is not None else ""
