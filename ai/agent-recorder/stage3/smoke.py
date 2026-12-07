"""Connectivity check: one short remote generation on an NDIF model (nnsight >= 0.8.1).

    python smoke.py                      # Qwen/Qwen3-32B
    python smoke.py Qwen/Qwen3.6-27B
"""
import sys

from run import load

model_id = sys.argv[1] if len(sys.argv) > 1 else "Qwen/Qwen3-32B"
m, tok = load(model_id)
p = tok.apply_chat_template([{"role": "user", "content": "Say hello in five words."}],
                            add_generation_prompt=True, tokenize=False, enable_thinking=False)
with m.generate(p, max_new_tokens=20, do_sample=False, remote=True) as tracer:
    out = tracer.result.save()
print(model_id, "->", repr(tok.decode(out[0], skip_special_tokens=True)[-80:]))
