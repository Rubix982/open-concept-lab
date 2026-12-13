# Route harness (stage 1)

Runs the NetOps copy of NetArena's routing benchmark on a Mac with Docker Desktop: Mininet
and Open vSwitch inside a privileged Linux container, the agent served from a local model
through Ollama. Each episode injects one fault into an emulated network (3 switches, 2 hosts
per subnet) and gives the agent up to ten shell commands to repair it.

Upstream code is cloned, not vendored, under `~/code/netarena/`:

- `NetArena/` (github.com/Froot-NetSys/NetArena, branch `a2a-agentx`): the `netarena` Python
  package (A2A agent client) and the LiteLLM A2A agent server.
- `verify-netops-agents/` (github.com/tlabarta/verify-netops-agents): the episode driver, the
  fault catalogue, per-turn logging, and the symbolic replay that labels every command.

Neither repository has a license file; both are used here for research as they are, and the
authors get asked before any derived code or data is released.

## Files here

| File | What it is |
|---|---|
| `Dockerfile` | Ubuntu 22.04 with apt's Mininet and Open vSwitch, NetArena's locked Python 3.12 environment, the NetOps driver. |
| `cp_collection.py` | Stand-in for `netarena.cp_collection`, which the driver imports and no public NetArena branch contains. Writes JSON lines; the paper's labels do not use it. |
| `adapter.py` | The agent endpoint: NetArena's LiteLLM A2A server plus a record of every prompt and answer at `output/attrib_store/queries/<sha256(prompt)>.json`, which the replay needs. Activation capture goes here next. |
| `entrypoint.sh` | Starts Open vSwitch and the adapter, waits for it, then runs the command. |
| `config.toml` | One episode, the paper's knobs (fewshot_cot, 10 commands). |
| `one_episode.json` | The scenario: query 1 of the archived qwen3-14b run (`disable_routing`, method 1). |
| `pingcheck.py` | Builds the episode's faulted network with no agent and takes repeated loss readings with the harness's own `parallelPing`, to tell measurement noise from real changes; optionally with the model generating between readings (`pingcheck.py <gap_s> model <rounds>`). Usage in its docstring. |

## Run

Ollama must be running on the Mac with the model pulled (`ollama list`).

```bash
cd ~/code/open-concept-lab/ai/agent-recorder/harness
docker build -t netops-route \
  --build-context netarena=$HOME/code/netarena/NetArena \
  --build-context netops=$HOME/code/netarena/verify-netops-agents .

mkdir -p ~/code/netarena/runs/smoke
docker run --rm --privileged \
  -e MODEL_NAME=ollama_chat/qwen2.5-coder:7b \
  -e API_BASE=http://host.docker.internal:11434 \
  -v ~/code/netarena/runs/smoke:/opt/route/output \
  netops-route
```

Outputs land in `~/code/netarena/runs/smoke/`: `agent_<prompt>/<timestamp>/attrib/`
(`turns.jsonl`, `episodes.jsonl`, `test_data_used.json`, `queries/`) and `adapter.log`.

## Check an episode with the replay

The NetOps replay reads runs from its own `research/data/`. Copy a run's directory there under
a new name and run `replay_validate.py` on it (see `../CARD.md` for the result).

## Run with the agent on NDIF (stage 1 step 4)

`ndif_server.py` is a local chat endpoint, in the OpenAI format LiteLLM speaks, that answers
through NDIF: NetOps' own `prompt_to_ids` builds each prompt (thinking off), and decoding is greedy,
so two twins shown the same prompt write the same answer. It listens on 127.0.0.1 only and logs
every call's prompt hash, token counts and seconds.

```bash
cd ~/code/open-concept-lab/ai/agent-recorder/stage1
../stage3/.venv/bin/python ../harness/ndif_server.py --model Qwen/Qwen3-32B --port 8765 \
    --log runs/<stamp>/ndif_calls.jsonl &

cd ..
docker run --rm --privileged \
  -e MODEL_NAME=openai/qwen3-32b -e API_BASE=http://host.docker.internal:8765/v1 \
  -e OPENAI_API_KEY=unused -e ROUTE_UID=87 \
  -v ~/code/netarena/runs/<name>:/opt/route/output \
  -v $PWD/harness/config_twins.toml:/opt/route/config_twins.toml:ro \
  -v $PWD/stage1/runs/20261213-twins/twins_often.json:/opt/route/twins.json:ro \
  netops-route python run.py --config config_twins.toml
```

`ROUTE_UID` fixes the machine-name prefix (`p87_`), so both twins see the same names.
`OPENAI_API_KEY` only satisfies LiteLLM; the server ignores it. Score the episodes with
`../stage1/score_twins.py <output dir> <scenario file> <ndif_calls.jsonl>`, which runs NetOps'
replay and labels on the run folder in place, without copying it into NetOps' repository.

### The same server as a judge (stage 1 step 5)

A request that asks for `logprobs` and a single token is answered as a judge: the whole message list
(system and user) goes through the model's chat template with the request's `chat_template_kwargs`,
one forward pass runs on NDIF, and the next token's top 20 log-probabilities come back in the OpenAI
format. That is what NetOps' `capture_judge2.py` reads its scores from, so it runs against the server
unchanged:

```bash
cd ~/code/open-concept-lab/ai/agent-recorder/stage1
../stage3/.venv/bin/python ../harness/ndif_server.py --model Qwen/Qwen3.6-27B --port 8766 \
    --log runs/<stamp>/judge_calls.jsonl
cd ~/code/netarena/verify-netops-agents
<stage3 venv>/bin/python experiments/route_risk/capture_judge2.py --run-dir <twin output run> \
    --base-url http://127.0.0.1:8766/v1 --api-key unused --model Qwen/Qwen3.6-27B \
    --tag qwen36_27b_zs --no-thinking --definitions advantage_w1,harm_w3,harm_w99 \
    --settings mc3,mc3_harm,yesno
```

The judge's 330 calls on the 14 twin episodes took about 5 s each.
