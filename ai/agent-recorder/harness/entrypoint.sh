#!/bin/bash
# Start Open vSwitch and the recording agent endpoint, then run the given command
# (by default one NetOps episode run).
set -euo pipefail

OVS_CTL=/usr/share/openvswitch/scripts/ovs-ctl
ovs_status() { "$OVS_CTL" status 2>&1 || true; }  # exits non-zero while a daemon is down
service openvswitch-switch start >/dev/null 2>&1 || true
grep -q "ovsdb-server is running" <<<"$(ovs_status)" || { echo "ovsdb-server did not start"; exit 1; }
# Docker Desktop's kernel has the openvswitch datapath built in, not as a loadable module, so
# ovs-ctl's modprobe fails and it never starts the switch daemon. Start the daemon directly;
# without it, Mininet's first ovs-vsctl add-br waits forever.
if ! grep -q "ovs-vswitchd is running" <<<"$(ovs_status)"; then
    ovs-vswitchd unix:/var/run/openvswitch/db.sock --pidfile --detach --log-file
fi
grep -q "ovs-vswitchd is running" <<<"$(ovs_status)" || { echo "ovs-vswitchd did not start"; exit 1; }
ovs-vsctl show >/dev/null

mkdir -p /opt/route/output
export ATTRIB_STORE_DIR="${ATTRIB_STORE_DIR:-/opt/route/output/attrib_store}"
python /opt/a2a_llm/adapter.py >/opt/route/output/adapter.log 2>&1 &

for _ in $(seq 1 60); do
    if curl -sf http://127.0.0.1:8000/.well-known/agent-card.json >/dev/null; then break; fi
    sleep 1
done
curl -sf http://127.0.0.1:8000/.well-known/agent-card.json >/dev/null \
    || { echo "agent endpoint did not come up; see output/adapter.log"; exit 1; }

exec "$@"
