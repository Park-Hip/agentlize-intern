#!/usr/bin/env bash
set -euo pipefail

if [[ $# -ne 2 || $EUID -ne 0 ]]; then
    printf 'Usage: sudo %s <hostname> <token-file>\n' "$0" >&2
    exit 1
fi

hostname=$1
token_file=$2
if [[ ${#hostname} -gt 253 || ! $hostname =~ ^[a-z0-9]+([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]+([a-z0-9-]*[a-z0-9])?)+$ ]]; then
    printf 'Invalid hostname\n' >&2
    exit 1
fi
IFS=. read -ra labels <<< "$hostname"
for label in "${labels[@]}"; do
    if [[ ${#label} -gt 63 ]]; then
        printf 'Invalid hostname\n' >&2
        exit 1
    fi
done
if [[ ! -s $token_file || ! -f $token_file ]]; then
    printf 'Token file must be a nonempty regular file\n' >&2
    exit 1
fi

script_dir=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)
deploy_dir=$(cd -- "$script_dir/.." && pwd)
env_file=$deploy_dir/.env
[[ -f $env_file && -f $deploy_dir/compose.yaml ]] || { printf 'Deployment .env or compose.yaml missing\n' >&2; exit 1; }
[[ -x /usr/local/bin/cloudflared ]] || { printf 'cloudflared missing from /usr/local/bin\n' >&2; exit 1; }
command -v docker >/dev/null
command -v caddy >/dev/null

tmp_dir=$(mktemp -d)
env_tmp=$(mktemp "$deploy_dir/.env.tunnel.XXXXXX")
trap 'rm -rf -- "$tmp_dir"; rm -f -- "$env_tmp"' EXIT
sed "s/__HOSTNAME__/$hostname/g" "$script_dir/lab-tunnel.caddy" > "$tmp_dir/site"
awk -v host="$hostname" '
    BEGIN {
        values["PUBLIC_BASE_URL"]="https://" host
        values["CADDY_SITES"]="https://" host ":8443"
        values["CADDY_TLS"]="internal"
        values["HOST_BIND_IP"]="127.0.0.1"
        values["HOST_HTTPS_PORT"]="8443"
        values["CADDY_LISTEN_PORT"]="8443"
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

service_changed=0
if ! cmp -s "$script_dir/lab-tunnel.service" /etc/systemd/system/lab-tunnel.service || ! cmp -s "$token_file" /etc/lab-tunnel/token; then
    service_changed=1
fi
if [[ $service_changed -eq 1 ]] && systemctl is-active --quiet lab-tunnel; then
    systemctl stop lab-tunnel
fi
install -d -m 0700 /etc/lab-tunnel
chown root:root /etc/lab-tunnel
chmod 0700 /etc/lab-tunnel
if ! cmp -s "$token_file" /etc/lab-tunnel/token; then
    install -m 0600 -- "$token_file" /etc/lab-tunnel/token
fi
chmod 0600 /etc/lab-tunnel/token
chown root:root /etc/lab-tunnel/token
if ! cmp -s "$env_tmp" "$env_file"; then
    mv -f -- "$env_tmp" "$env_file"
fi
install -d /etc/caddy/sites.d
if ! cmp -s "$tmp_dir/site" /etc/caddy/sites.d/lab-tunnel.caddy; then
    install -m 0644 "$tmp_dir/site" /etc/caddy/sites.d/lab-tunnel.caddy
fi
if ! cmp -s "$script_dir/lab-tunnel.service" /etc/systemd/system/lab-tunnel.service; then
    install -m 0644 "$script_dir/lab-tunnel.service" /etc/systemd/system/lab-tunnel.service
fi
rm -f /usr/local/bin/lab-tunnel-sync.sh
systemctl daemon-reload
systemctl enable --now lab-tunnel
systemctl reload caddy
cd -- "$deploy_dir"
docker compose up -d --wait caddy gateway console
