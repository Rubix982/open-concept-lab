"""An OpenAI-compatible chat endpoint that answers through NDIF, for the route harness.

    cd ~/code/open-concept-lab/ai/agent-recorder/stage1
    ../stage3/.venv/bin/python ../harness/ndif_server.py --model Qwen/Qwen3-32B --port 8765 \
        --log runs/<stamp>/ndif_calls.jsonl

Stage 1 step 4 (`../CARD.md`). The harness's agent, NetArena's LiteLLM server inside the container,
is pointed at http://host.docker.internal:8765/v1 with MODEL_NAME=openai/<anything>. Each request's
single user message is turned into tokens by NetOps' own `prompt_to_ids` (chat template, thinking
off), the answer is decoded greedily on NDIF, up to --max-new tokens, and returned, as one streamed
chunk when the client streams (NetArena's does). Greedy decoding is the card's choice, so that two
twins given the same prompt write the same answer. Every call is logged with the prompt's sha256
(the key the harness's record uses), token counts and seconds, which is the turn time the card
asks for. One call at a time.

A request asking for `logprobs` and one token is answered as a judge (stage 1 step 5): the whole
message list (system and user) goes through the model's chat template, with the request's
`chat_template_kwargs` (NetOps' judge sends enable_thinking off), one forward pass is run on NDIF,
and the next token's top log-probabilities come back in the OpenAI format, which is what NetOps'
`capture_judge2.py` reads its scores from. The answer is the most likely token.
"""
from __future__ import annotations

import argparse
import hashlib
import json
import sys
import threading
import time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent / "stage1"))
import netops_rows as NR  # noqa: E402
import replay as RP  # noqa: E402   NDIF loading and retries, shared with the replay

LOCK = threading.Lock()


def make_generate(model_id: str, max_new: int):
    import torch

    m, tok = RP.load(model_id)
    C = NR.netops_common(NR.DEFAULT_NETOPS)

    def generate(user_text: str) -> tuple[str, int, int]:
        ids = C.prompt_to_ids(tok, user_text)
        inp = torch.tensor([ids])

        def call():
            with m.generate({"input_ids": inp, "attention_mask": torch.ones_like(inp)},
                            max_new_tokens=max_new, do_sample=False, remote=True) as tracer:
                out = tracer.result.save()
            return out

        out = RP.with_retry(call)
        new = out[0][len(ids):].tolist()
        return tok.decode(new, skip_special_tokens=True).strip(), len(ids), len(new)

    def score(messages: list[dict], template_kwargs: dict, top: int):
        """One forward pass; the next token's top log-probabilities, most likely first."""
        import nnsight

        ids = tok.apply_chat_template(messages, add_generation_prompt=True, tokenize=True,
                                      **template_kwargs)
        if isinstance(ids, dict) or hasattr(ids, "input_ids"):
            ids = ids["input_ids"]
        ids = [int(x) for x in torch.tensor(ids).reshape(-1).tolist()]
        inp = torch.tensor([ids])

        def call():
            with m.trace({"input_ids": inp, "attention_mask": torch.ones_like(inp)}, remote=True):
                lp = m.lm_head.output[0, -1, :].float().log_softmax(-1)
                v, i = lp.topk(top)
                out = nnsight.save([v, i])
            return out

        v, i = RP.with_retry(call)
        return [(tok.decode([int(t)]), float(x)) for x, t in zip(v.tolist(), i.tolist())], len(ids)

    generate.score = score
    return generate


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--model", default="Qwen/Qwen3-32B")
    ap.add_argument("--port", type=int, default=8765)
    ap.add_argument("--max-new", type=int, default=1024)
    ap.add_argument("--log", default="ndif_calls.jsonl")
    a = ap.parse_args()
    generate = make_generate(a.model, a.max_new)
    log = Path(a.log)
    log.parent.mkdir(parents=True, exist_ok=True)

    class Handler(BaseHTTPRequestHandler):
        def log_message(self, *args):          # quiet; calls go to the log file
            pass

        def _send(self, code: int, body: bytes, ctype: str = "application/json") -> None:
            self.send_response(code)
            self.send_header("Content-Type", ctype)
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)

        def do_GET(self):
            if self.path.rstrip("/").endswith("/models"):
                self._send(200, json.dumps({"object": "list", "data": [{"id": a.model, "object": "model"}]}).encode())
            else:
                self._send(404, b"{}")

        def do_POST(self):
            if not self.path.rstrip("/").endswith("/chat/completions"):
                self._send(404, b"{}")
                return
            req = json.loads(self.rfile.read(int(self.headers.get("Content-Length", 0))))
            users = [m for m in req.get("messages", []) if m.get("role") == "user"]
            text = users[-1]["content"] if users else ""
            if isinstance(text, list):        # content parts
                text = "".join(p.get("text", "") for p in text if isinstance(p, dict))
            t0 = time.time()
            n_tok = req.get("max_tokens") or req.get("max_completion_tokens")
            if req.get("logprobs") and n_tok == 1:
                self._judge(req, t0)
                return
            with LOCK:
                try:
                    answer, n_in, n_new = generate(text)
                    err = None
                except Exception as e:  # noqa: BLE001  the harness sees an error, the log keeps why
                    answer, n_in, n_new, err = "", 0, 0, str(e)[-500:]
            secs = time.time() - t0
            with open(log, "a") as fh:
                fh.write(json.dumps({"t": time.time(), "prompt_sha": hashlib.sha256(text.encode()).hexdigest(),
                                     "n_prompt": n_in, "n_new": n_new, "seconds": round(secs, 2),
                                     "error": err}) + "\n")
            if err:
                self._send(500, json.dumps({"error": {"message": err}}).encode())
                return
            cid, now = f"chatcmpl-{int(t0 * 1000)}", int(t0)
            if req.get("stream"):
                chunks = [
                    {"id": cid, "object": "chat.completion.chunk", "created": now, "model": a.model,
                     "choices": [{"index": 0, "delta": {"role": "assistant", "content": answer}, "finish_reason": None}]},
                    {"id": cid, "object": "chat.completion.chunk", "created": now, "model": a.model,
                     "choices": [{"index": 0, "delta": {}, "finish_reason": "stop"}]},
                ]
                body = "".join(f"data: {json.dumps(c)}\n\n" for c in chunks) + "data: [DONE]\n\n"
                self._send(200, body.encode(), "text/event-stream")
            else:
                self._send(200, json.dumps({
                    "id": cid, "object": "chat.completion", "created": now, "model": a.model,
                    "choices": [{"index": 0, "message": {"role": "assistant", "content": answer}, "finish_reason": "stop"}],
                    "usage": {"prompt_tokens": n_in, "completion_tokens": n_new, "total_tokens": n_in + n_new},
                }).encode())

        def _judge(self, req: dict, t0: float):
            msgs = [{"role": m["role"], "content": m["content"]} for m in req.get("messages", [])]
            with LOCK:
                try:
                    top, n_in = generate.score(msgs, req.get("chat_template_kwargs") or {},
                                               int(req.get("top_logprobs") or 20))
                    err = None
                except Exception as e:  # noqa: BLE001
                    top, n_in, err = [], 0, str(e)[-500:]
            secs = time.time() - t0
            with open(log, "a") as fh:
                fh.write(json.dumps({"t": time.time(), "judge": True, "n_prompt": n_in,
                                     "top1": top[0] if top else None, "seconds": round(secs, 2),
                                     "error": err}) + "\n")
            if err:
                self._send(500, json.dumps({"error": {"message": err}}).encode())
                return
            ent = lambda t, l: {"token": t, "logprob": l, "bytes": list(t.encode())}  # noqa: E731
            first = dict(ent(*top[0]), top_logprobs=[ent(t, l) for t, l in top])
            self._send(200, json.dumps({
                "id": f"chatcmpl-{int(t0 * 1000)}", "object": "chat.completion", "created": int(t0),
                "model": a.model,
                "choices": [{"index": 0, "message": {"role": "assistant", "content": top[0][0]},
                             "logprobs": {"content": [first]}, "finish_reason": "length"}],
                "usage": {"prompt_tokens": n_in, "completion_tokens": 1, "total_tokens": n_in + 1},
            }).encode())

    # Local machine only: Docker Desktop reaches it as host.docker.internal, and nobody else
    # on the network can spend NDIF calls through it.
    srv = ThreadingHTTPServer(("127.0.0.1", a.port), Handler)
    print(f"serving {a.model} through NDIF on :{a.port}", flush=True)
    srv.serve_forever()


if __name__ == "__main__":
    main()
