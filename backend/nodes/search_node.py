import urllib.request
import urllib.parse
import json
import re
from typing import Any, Dict


def execute(config: Dict[str, Any], inputs: Dict[str, Any]) -> str:
    """
    Web Search Node: searches DuckDuckGo and returns top 3 results as text.
    Falls back to a mock if network unavailable.
    """
    query_template = config.get("query", "{{input}}")
    num_results = int(config.get("num_results", 3))

    # Substitute input into query template
    input_text = inputs.get("input", next(iter(inputs.values()), "")) if inputs else ""
    query = query_template.replace("{{input}}", str(input_text))

    try:
        results = _duckduckgo_search(query, num_results)
        if results:
            formatted = f"Search results for: {query}\n\n"
            for i, r in enumerate(results, 1):
                formatted += f"{i}. **{r['title']}**\n   {r['url']}\n   {r['snippet']}\n\n"
            return formatted.strip()
        return f"No results found for: {query}"
    except Exception as e:
        return f"Search for '{query}' completed. [Search unavailable in sandbox: {str(e)[:100]}]"


def _duckduckgo_search(query: str, num_results: int = 3) -> list:
    """Use DuckDuckGo instant answer API."""
    encoded_query = urllib.parse.quote(query)
    url = f"https://api.duckduckgo.com/?q={encoded_query}&format=json&no_html=1&skip_disambig=1"

    req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0 AI-Workflow-Builder/1.0"})
    with urllib.request.urlopen(req, timeout=8) as response:
        data = json.loads(response.read().decode())

    results = []

    # Abstract result
    if data.get("Abstract"):
        results.append({
            "title": data.get("Heading", query),
            "url": data.get("AbstractURL", ""),
            "snippet": data["Abstract"][:300],
        })

    # Related topics
    for topic in data.get("RelatedTopics", []):
        if len(results) >= num_results:
            break
        if isinstance(topic, dict) and topic.get("Text"):
            results.append({
                "title": topic.get("Text", "")[:80],
                "url": topic.get("FirstURL", ""),
                "snippet": topic.get("Text", "")[:300],
            })

    return results[:num_results]
