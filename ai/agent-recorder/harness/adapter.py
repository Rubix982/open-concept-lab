"""Agent endpoint for the NetOps route harness.

NetArena's LiteLLM A2A server (a2a_llm/litellm_a2a_server.py), plus the record the NetOps
replay joins against: <ATTRIB_STORE_DIR>/queries/<sha256(prompt)>.json with the prompt and the
answer. NetOps' own serving adapter, which also captured attribution, was not released; this
is where activation capture will hook in.
"""
import argparse
import hashlib
import json
import os
import re
import sys
from pathlib import Path

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from litellm_a2a_server import LitellmAgent, LitellmAgentExecutor  # noqa: E402

import uvicorn  # noqa: E402
from a2a.server.apps import A2AStarletteApplication  # noqa: E402
from a2a.server.request_handlers import DefaultRequestHandler  # noqa: E402
from a2a.server.tasks import InMemoryTaskStore  # noqa: E402
from a2a.types import AgentCapabilities, AgentCard, AgentSkill  # noqa: E402


_FENCE = re.compile(r"```(?:json)?\s*(.*?)```", re.S)
_OBJECT = re.compile(r"\{[^{}]*\}", re.S)


def extract_action(raw: str) -> str:
    """The harness parses the answer with json.loads, so it needs bare JSON. NetOps' archived
    answers are bare JSON objects; local models often wrap theirs in a ```json fence or add
    text around it. Return the last JSON object that names a machine, re-serialised, or the
    raw text unchanged (the harness then logs the turn as unparsed, as it would have)."""
    candidates = [raw.strip()] + [b.strip() for b in _FENCE.findall(raw)] + _OBJECT.findall(raw)
    for c in reversed(candidates):
        try:
            obj = json.loads(c)
        except ValueError:
            continue
        if isinstance(obj, dict) and "machine" in obj:
            return json.dumps(obj)
    return raw


class RecordingAgent(LitellmAgent):
    def __init__(self, store: str, **kw):
        super().__init__(**kw)
        self.queries = Path(store) / "queries"
        self.queries.mkdir(parents=True, exist_ok=True)

    async def invoke(self, input_text: str) -> str:
        raw = await super().invoke(input_text) or ""
        answer = extract_action(raw)
        sha = hashlib.sha256(input_text.encode("utf-8")).hexdigest()
        record = {"prompt_sha": sha, "prompt": input_text, "answer": answer, "raw_answer": raw,
                  "model": self.model_name}
        (self.queries / f"{sha}.json").write_text(json.dumps(record))
        return answer


def main() -> None:
    p = argparse.ArgumentParser()
    p.add_argument("--model-name", default=os.environ.get("MODEL_NAME"))
    p.add_argument("--api-base-url", default=os.environ.get("API_BASE"))
    p.add_argument("--store", default=os.environ.get("ATTRIB_STORE_DIR", "/opt/route/output/attrib_store"))
    p.add_argument("--host", default="127.0.0.1")
    p.add_argument("--port", type=int, default=8000)
    a = p.parse_args()

    card = AgentCard(
        name="Recording LLM agent",
        description="NetArena's LiteLLM A2A server, recording each prompt and answer.",
        url=f"http://{a.host}:{a.port}/",
        version="1.0.0",
        default_input_modes=["text"],
        default_output_modes=["text"],
        capabilities=AgentCapabilities(streaming=True),
        skills=[AgentSkill(id="litellm_agent", name="LiteLLM Agent",
                           description="Calls an LLM through LiteLLM.", tags=["llm"])],
    )
    agent = RecordingAgent(a.store, model_name=a.model_name, api_base_url=a.api_base_url)
    handler = DefaultRequestHandler(agent_executor=LitellmAgentExecutor(agent),
                                    task_store=InMemoryTaskStore())
    uvicorn.run(A2AStarletteApplication(agent_card=card, http_handler=handler).build(),
                host=a.host, port=a.port, log_level="warning")


if __name__ == "__main__":
    main()
