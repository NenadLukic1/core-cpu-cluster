#!/bin/bash
# Sets up the server on a fresh Ubuntu 24.04 machine with an Intel or AMD processor. Safe to run again, for example after an update.
#   sudo bash setup.sh ADDRESS        ADDRESS is the name of the machine on the internet, for example sim.example.com
# See README.md in this folder first.
set -euo pipefail
die() { echo "Error: $*" >&2; exit 1; }
HERE=$(dirname "$(realpath "$0")"); SIM=$(dirname "$HERE"); ADDR=${1:-}
[ "$(id -u)" = 0 ] || die "run it with sudo"
[ "$(uname -m)" = x86_64 ] || die "this machine is $(uname -m). The simulator needs an Intel or AMD processor (x86_64)"
[[ $ADDR =~ ^[a-zA-Z0-9]([a-zA-Z0-9-]*[a-zA-Z0-9])?(\.[a-zA-Z0-9]([a-zA-Z0-9-]*[a-zA-Z0-9])?)+$ ]] || die "give the address of the machine, for example: sudo bash setup.sh sim.example.com"
[ "$SIM" = /opt/kmh_core_cpu_guide/rtl-sim ] || die "the project must be in /opt/kmh_core_cpu_guide (it is in $(dirname "$SIM"))"

export DEBIAN_FRONTEND=noninteractive
apt-get update -q
apt-get install -y -q --no-install-recommends qemu-system-misc
apt-get install -y -q python3 bubblewrap gcc-riscv64-linux-gnu libsqlite3-0 zlib1g libzstd1 xz-utils caddy

# the simulators may be copied here as .xz files
for f in "$SIM"/emu*.xz; do [ -f "$f" ] || continue; [ -f "${f%.xz}" ] || xz -dk "$f"; done
for f in "$SIM"/emu*; do case $f in *.xz|*.py) ;; *) [ ! -f "$f" ] || chmod 755 "$f";; esac; done

id xs-server >/dev/null 2>&1 || useradd --system --no-create-home --shell /usr/sbin/nologin xs-server
install -d -m 750 -g xs-server /etc/xs-server
[ -f /etc/xs-server/keys.json ] || echo '{}' > /etc/xs-server/keys.json
chgrp xs-server /etc/xs-server/keys.json; chmod 640 /etc/xs-server/keys.json

# Ubuntu 24.04 lets a normal user make a sandbox only with bwrap if a profile allows it
if [ "$(cat /proc/sys/kernel/apparmor_restrict_unprivileged_userns 2>/dev/null || echo 0)" = 1 ] && ! grep -rqs '/usr/bin/bwrap' /etc/apparmor.d; then
  cat > /etc/apparmor.d/xs-bwrap <<'P'
abi <abi/4.0>,
include <tunables/global>
profile xs-bwrap /usr/bin/bwrap flags=(unconfined) {
  userns,
}
P
  apparmor_parser -r /etc/apparmor.d/xs-bwrap
fi

echo "Trying a small program on every simulator. This takes a minute or two..."
runuser -u xs-server -- python3 -I "$HERE/server.py" check || die "the check failed, see above. Nothing was started"

install -m 644 "$HERE/xs-server.service" /etc/systemd/system/xs-server.service
if [ -f /etc/caddy/Caddyfile ] && ! grep -q 'reverse_proxy 127.0.0.1:8760' /etc/caddy/Caddyfile; then cp /etc/caddy/Caddyfile "/etc/caddy/Caddyfile.before-xs-$(date +%s)"; fi
cat > /etc/caddy/Caddyfile <<C
$ADDR {
	request_body {
		max_size 1MB
	}
	encode gzip
	reverse_proxy 127.0.0.1:8760
}
C
systemctl daemon-reload
systemctl enable -q xs-server caddy
systemctl restart xs-server caddy
echo "The server runs at https://$ADDR. Make an access key for each person:"
echo "  sudo python3 $HERE/server.py add NAME"
