#!/usr/bin/env bash
set -euo pipefail

usage() {
  printf 'Usage: %s <target> <remote-command>\n' "$0" >&2
}

if [ "$#" -lt 2 ]; then
  usage
  exit 2
fi

target="$1"
shift
remote_command="$*"

script_dir="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
skill_root="$(cd "$script_dir/.." && pwd)"
inventory_path="$skill_root/references/server-inventory.json"

if [ ! -f "$inventory_path" ]; then
  printf 'Inventory not found: %s\n' "$inventory_path" >&2
  exit 1
fi

host_json="$(python3 - "$inventory_path" "$target" <<'PY'
import json
import sys

inventory_path, target = sys.argv[1], sys.argv[2]
with open(inventory_path, "r", encoding="utf-8") as f:
    inventory = json.load(f)

host = inventory.get("hosts", {}).get(target)
if not host:
    raise SystemExit(f"Unknown target: {target}")

if host.get("ssh", {}).get("auth") != "private-key":
    raise SystemExit(f"Target {target!r} does not use private-key auth.")

print(json.dumps({
    "address": host["address"],
    "user": host["ssh"]["user"],
    "port": host["ssh"].get("port", 22),
    "private_key_pem": host["ssh"]["private_key_pem"],
}))
PY
)"

tmp_key="$(mktemp "${TMPDIR:-/tmp}/codex_saved_ssh.XXXXXX")"
cleanup() {
  rm -f "$tmp_key"
}
trap cleanup EXIT

printf '%s' "$host_json" | python3 -c 'import json,sys; print(json.load(sys.stdin)["private_key_pem"], end="")' > "$tmp_key"
chmod 600 "$tmp_key"

address="$(printf '%s' "$host_json" | python3 -c 'import json,sys; print(json.load(sys.stdin)["address"])')"
user="$(printf '%s' "$host_json" | python3 -c 'import json,sys; print(json.load(sys.stdin)["user"])')"
port="$(printf '%s' "$host_json" | python3 -c 'import json,sys; print(json.load(sys.stdin)["port"])')"

ssh \
  -i "$tmp_key" \
  -p "$port" \
  -o BatchMode=yes \
  -o StrictHostKeyChecking=no \
  -o UserKnownHostsFile=/dev/null \
  -o ConnectTimeout=10 \
  "$user@$address" \
  "$remote_command"
