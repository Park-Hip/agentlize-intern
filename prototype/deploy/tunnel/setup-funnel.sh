#!/usr/bin/env bash
set -euo pipefail

if [[ $EUID -ne 0 || $# -gt 1 ]]; then
    printf 'Usage: sudo bash %s [deploy-directory]\n' "$0" >&2
    exit 1
fi

script_dir=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)
deploy_dir=$(cd -- "${1:-$script_dir/..}" && pwd)
env_file=$deploy_dir/.env
[[ -f $env_file && -f $deploy_dir/compose.yaml ]] || { printf 'Deployment .env or compose.yaml missing\n' >&2; exit 1; }
[[ -f $script_dir/lab-tunnel.caddy ]] || { printf 'Caddy template missing\n' >&2; exit 1; }
command -v docker >/dev/null
command -v caddy >/dev/null
command -v python3 >/dev/null
command -v curl >/dev/null

if ! command -v tailscale >/dev/null; then
    installer=$(mktemp)
    trap 'rm -f -- "$installer"' EXIT
    curl -fsSL https://tailscale.com/install.sh -o "$installer"
    sh "$installer"
    rm -f -- "$installer"
    trap - EXIT
fi

tailscale up --hostname=egg-bot --accept-dns=false --accept-routes=false --ssh=false --timeout=15s
hostname=$(tailscale status --json | python3 -c 'import json,sys; print(json.load(sys.stdin)["Self"]["DNSName"].rstrip("."))')
if [[ ${#hostname} -gt 253 || ! $hostname =~ ^[a-z0-9]+([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]+([a-z0-9-]*[a-z0-9])?)+$ ]]; then
    printf 'Invalid Tailscale hostname\n' >&2
    exit 1
fi

tailscale funnel --bg --https=443 http://127.0.0.1:18443

tmp_dir=$(mktemp -d)
env_tmp=$(mktemp "$deploy_dir/.env.funnel.XXXXXX")
trap 'rm -rf -- "$tmp_dir"; rm -f -- "$env_tmp"' EXIT
sed "s/__HOSTNAME__/$hostname/g" "$script_dir/lab-tunnel.caddy" > "$tmp_dir/site"
awk -v host="$hostname" '
    BEGIN {
        values["PUBLIC_BASE_URL"]="https://" host
        values["CADDY_SITES"]="https://" host ":8443"
    }
    {
        key=$0
        sub(/=.*/, "", key)
        if (key in values) {
            if (!seen[key]++) print key "=" values[key]
        } else print
    }
    END {
        for (key in values) if (!seen[key]) print key "=" values[key]
    }
' "$env_file" > "$env_tmp"
chmod --reference="$env_file" "$env_tmp"
chown --reference="$env_file" "$env_tmp"
if ! cmp -s "$env_tmp" "$env_file"; then
    mv -f -- "$env_tmp" "$env_file"
fi

site=/etc/caddy/sites.d/lab-funnel.caddy
if ! cmp -s "$tmp_dir/site" "$site"; then
    install -m 0644 "$tmp_dir/site" "$site"
fi
caddy validate --config /etc/caddy/Caddyfile --adapter caddyfile
systemctl reload caddy
cd -- "$deploy_dir"
docker compose up -d --wait caddy gateway console

verified=0
for _ in $(seq 1 30); do
    if [[ $(curl -sS --max-time 10 -w '%{http_code}' "https://$hostname/.well-known/oauth-authorization-server" -o "$tmp_dir/metadata") == 200 ]] &&
        python3 -c 'import json,sys; sys.exit(json.load(open(sys.argv[1], encoding="utf-8")).get("issuer") != "https://" + sys.argv[2])' "$tmp_dir/metadata" "$hostname"; then
        verified=1
        break
    fi
    sleep 2
done
if [[ $verified -ne 1 ]]; then
    printf 'Issuer verification failed; the quick tunnel remains enabled\n' >&2
    exit 1
fi

if [[ -f /etc/systemd/system/lab-tunnel.service ]]; then
    systemctl disable --now lab-tunnel
    rm -f /etc/systemd/system/lab-tunnel.service /usr/local/bin/lab-tunnel-sync.sh
    systemctl daemon-reload
fi
if [[ -f /etc/caddy/sites.d/lab-tunnel.caddy ]]; then
    rm -f /etc/caddy/sites.d/lab-tunnel.caddy
    caddy validate --config /etc/caddy/Caddyfile --adapter caddyfile
    systemctl reload caddy
fi
printf 'Public URL: https://%s\n' "$hostname"
