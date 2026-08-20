import os
import re
from typing import Any, Dict
from openai import OpenAI

client = OpenAI(api_key=os.getenv("OPENAI_API_KEY"))


def execute(config: Dict[str, Any], inputs: Dict[str, Any]) -> str:
    """
    LLM Node: takes a prompt template with {{variable}} placeholders,
    substitutes input variables, and calls GPT-4o-mini.
    """
    prompt_template = config.get("prompt", "You are a helpful assistant. {{input}}")
    model = config.get("model", "gpt-4o-mini")
    system_message = config.get("system_message", "You are a helpful AI assistant.")
    temperature = float(config.get("temperature", 0.7))
    max_tokens = int(config.get("max_tokens", 1000))

    # Merge node config variables with runtime inputs
    variables = {**config.get("variables", {}), **inputs}

    # Also inject the generic "input" key from upstream output
    if "input" not in variables and inputs:
        first_val = next(iter(inputs.values()), "")
        variables["input"] = str(first_val)

    # Substitute {{variable}} placeholders
    def replace_var(match):
        var_name = match.group(1).strip()
        return str(variables.get(var_name, match.group(0)))

    prompt = re.sub(r"\{\{(\w+)\}\}", replace_var, prompt_template)

    response = client.chat.completions.create(
        model=model,
        messages=[
            {"role": "system", "content": system_message},
            {"role": "user", "content": prompt},
        ],
        temperature=temperature,
        max_tokens=max_tokens,
    )

    return response.choices[0].message.content.strip()
