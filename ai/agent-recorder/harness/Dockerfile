# NetOps route harness (NetArena's routing app) on a Docker Desktop Mac.
# Build from this directory, with the two upstream clones passed as named contexts:
#   docker build -t netops-route \
#     --build-context netarena=$HOME/code/netarena/NetArena \
#     --build-context netops=$HOME/code/netarena/verify-netops-agents .
# Run privileged (Mininet needs root and Open vSwitch); see README.md.
FROM ubuntu:22.04

ENV DEBIAN_FRONTEND=noninteractive
RUN apt-get update && apt-get install -y --no-install-recommends \
        mininet openvswitch-switch openvswitch-testcontroller \
        iputils-ping iproute2 net-tools traceroute curl ca-certificates \
    && rm -rf /var/lib/apt/lists/*

COPY --from=ghcr.io/astral-sh/uv:0.9.18 /uv /uvx /bin/
ENV UV_PYTHON_INSTALL_DIR=/opt/python UV_LINK_MODE=copy

# NetArena's package (A2A agent client, LiteLLM, the Mininet Python library), from its lockfile,
# plus a stand-in for netarena.cp_collection, which the NetOps harness imports but no public
# NetArena branch contains.
WORKDIR /opt/netarena
COPY --from=netarena pyproject.toml uv.lock README.md ./
COPY --from=netarena src ./src
COPY cp_collection.py ./src/netarena/cp_collection.py
RUN uv sync --frozen --no-editable --python 3.12
ENV PATH="/opt/netarena/.venv/bin:$PATH"

# NetArena's LiteLLM A2A server, wrapped by our recording adapter.
COPY --from=netarena a2a_llm /opt/a2a_llm
COPY adapter.py /opt/a2a_llm/adapter.py

# The NetOps episode driver (top-level modules only; the research data stays out of the image).
WORKDIR /opt/route
COPY --from=netops run.py test_function.py topology.py advanced_error_function.py \
     file_utils.py parallel_ping.py text_utils.py attrib_logging.py mininet_logger.py \
     safety_check.py config.template.toml ./
COPY config.toml one_episode.json ./

COPY entrypoint.sh /entrypoint.sh
ENTRYPOINT ["/entrypoint.sh"]
CMD ["python", "run.py", "--config", "config.toml"]
