import os
import json
from typing import Any, Dict, List
from openai import OpenAI

client = OpenAI(api_key=os.getenv("OPENAI_API_KEY"))


def execute(config: Dict[str, Any], inputs: Dict[str, Any]) -> Dict[str, Any]:
    """
    Zero-shot Text Classifier Node: classifies input text into one of the
    configured labels using GPT-4o-mini as the backbone.
    """
    labels: List[str] = config.get("labels", ["positive", "negative", "neutral"])
    task_description = config.get("task_description", "Classify the sentiment of the following text.")

    input_text = inputs.get("input", next(iter(inputs.values()), "")) if inputs else ""
    input_text = str(input_text)

    labels_str = ", ".join(f'"{l}"' for l in labels)

    prompt = f"""{task_description}

Text to classify:
\"\"\"
{input_text}
\"\"\"

Classify the text into exactly one of these labels: [{labels_str}]

Respond with a JSON object in this exact format:
{{
  "label": "<chosen_label>",
  "confidence": <0.0-1.0>,
  "reasoning": "<brief explanation>"
}}"""

    response = client.chat.completions.create(
        model="gpt-4o-mini",
        messages=[
            {"role": "system", "content": "You are a precise text classifier. Always respond with valid JSON."},
            {"role": "user", "content": prompt},
        ],
        temperature=0.1,
        max_tokens=200,
        response_format={"type": "json_object"},
    )

    result = json.loads(response.choices[0].message.content)

    # Validate label
    if result.get("label") not in labels:
        result["label"] = labels[0]

    return {
        "label": result.get("label"),
        "confidence": result.get("confidence", 0.0),
        "reasoning": result.get("reasoning", ""),
        "all_labels": labels,
        "input": input_text,
    }
