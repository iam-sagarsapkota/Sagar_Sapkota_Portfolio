#!/usr/bin/env bash
# One-time hardening + Docker install for a fresh Ubuntu 24.04/26.04 VPS (spec §9.5).
#
#   Run ON THE SERVER as root, or with sudo from the provider's default user (Oracle: "ubuntu"):
#     curl -fsSLO https://raw.githubusercontent.com/iam-sagarsapkota/Sagar_Sapkota_Portfolio/main/scripts/server_bootstrap.sh
#     less server_bootstrap.sh          # read it first
#     sudo bash server_bootstrap.sh
#
# What it does (safe to run again):
#   - admin user = the sudo user you ran it as (e.g. "ubuntu"), or a new "admin" with sudo when run as root
#   - "deploy" user for the app (docker group, NO sudo); both get your SSH key(s)
#   - SSH: keys only, no root login, no passwords, only admin + deploy may log in
#     (skipped if no key is found, so you cannot lock yourself out)
#   - firewall: deny all inbound except SSH (the site needs NO open ports: Cloudflare Tunnel dials out).
#     On Oracle Cloud the image's own iptables rules already do this and Oracle advises against ufw,
#     so they are kept as they are.
#   - fail2ban for sshd, unattended security upgrades
#   - Docker Engine + compose plugin from Docker's official apt repository
#   - /srv/portfolio owned by deploy; vm.overcommit_memory=1 for Redis
set -euo pipefail

[ "$(id -u)" -eq 0 ] || { echo "run as root"; exit 1; }
. /etc/os-release
[ "${ID:-}" = ubuntu ] || { echo "written for Ubuntu (found ${ID:-unknown})"; exit 1; }

DEPLOY_USER=deploy
ADMIN_USER="${SUDO_USER:-}"
if [ -z "$ADMIN_USER" ] || [ "$ADMIN_USER" = root ]; then ADMIN_USER="admin"; fi
ON_ORACLE=0
grep -qi "oraclecloud" /sys/class/dmi/id/chassis_asset_tag 2>/dev/null && ON_ORACLE=1
export DEBIAN_FRONTEND=noninteractive

# Public keys only, without any options prefix (Oracle's root key has a "please login as ubuntu" command).
collect_keys() {
  for f in /root/.ssh/authorized_keys "/home/$ADMIN_USER/.ssh/authorized_keys" "/home/$DEPLOY_USER/.ssh/authorized_keys"; do
    # "if", not "[ ] &&": a missing last file must not fail the pipeline under set -e/pipefail.
    if [ -r "$f" ]; then
      grep -oE '(ssh-(ed25519|rsa)|ecdsa-sha2-nistp[0-9]+|sk-(ssh-ed25519|ecdsa-sha2-nistp256)@openssh\.com) [A-Za-z0-9+/=]+( .*)?$' "$f" || true
    fi
  done | sort -u
}

install_keys() {  # user, keys-file
  install -d -m 700 -o "$1" -g "$1" "/home/$1/.ssh"
  touch "/home/$1/.ssh/authorized_keys"
  sort -u "$2" "/home/$1/.ssh/authorized_keys" -o "/home/$1/.ssh/authorized_keys"
  chown "$1:$1" "/home/$1/.ssh/authorized_keys"
  chmod 600 "/home/$1/.ssh/authorized_keys"
}

echo "==> packages"
apt-get update -q
apt-get upgrade -yq
apt-get install -yq ca-certificates curl gnupg ufw fail2ban unattended-upgrades age

echo "==> users (admin: $ADMIN_USER, app: $DEPLOY_USER)"
KEYS=$(mktemp); collect_keys > "$KEYS"
for u in "$ADMIN_USER" "$DEPLOY_USER"; do
  id "$u" >/dev/null 2>&1 || adduser --disabled-password --gecos "" "$u"
done
usermod -aG sudo "$ADMIN_USER"
echo "$ADMIN_USER ALL=(ALL) NOPASSWD:ALL" > "/etc/sudoers.d/90-$ADMIN_USER"
chmod 440 "/etc/sudoers.d/90-$ADMIN_USER"
visudo -cq
if [ -s "$KEYS" ]; then
  install_keys "$ADMIN_USER" "$KEYS"
  install_keys "$DEPLOY_USER" "$KEYS"
else
  echo "!! No SSH public key found. Add yours to /home/$ADMIN_USER/.ssh/authorized_keys and"
  echo "   /home/$DEPLOY_USER/.ssh/authorized_keys, then run this script again."
  echo "   SSH hardening is skipped so you cannot lock yourself out."
  SKIP_SSH=1
fi
rm -f "$KEYS"

echo "==> Docker (official repository)"
if ! command -v docker >/dev/null; then
  install -m 0755 -d /etc/apt/keyrings
  curl -fsSL https://download.docker.com/linux/ubuntu/gpg -o /etc/apt/keyrings/docker.asc
  chmod a+r /etc/apt/keyrings/docker.asc
  echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.asc] https://download.docker.com/linux/ubuntu ${VERSION_CODENAME} stable" \
    > /etc/apt/sources.list.d/docker.list
  apt-get update -q
  apt-get install -yq docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
fi
usermod -aG docker "$DEPLOY_USER"
cat > /etc/docker/daemon.json <<'EOF'
{
  "log-driver": "local",
  "log-opts": { "max-size": "10m", "max-file": "3" },
  "no-new-privileges": true,
  "live-restore": true
}
EOF
systemctl enable --now docker
systemctl restart docker

echo "==> firewall"
if [ "$ON_ORACLE" = 1 ]; then
  echo "Oracle Cloud detected: keeping the image's iptables rules (inbound: SSH only)."
  echo "Also keep the VCN security list to TCP 22 only (the default)."
else
  ufw default deny incoming
  ufw default allow outgoing
  ufw limit 22/tcp comment "ssh (rate limited)"
  ufw --force enable
fi

echo "==> fail2ban"
cat > /etc/fail2ban/jail.d/sshd.local <<EOF
[sshd]
enabled = true
port = 22
# Keys-only SSH: failures show up as "closed by authenticating user … [preauth]",
# which only the aggressive filter mode matches.
mode = aggressive
maxretry = 5
findtime = 10m
bantime = 1h
EOF
systemctl enable --now fail2ban
systemctl restart fail2ban

echo "==> automatic security updates"
cat > /etc/apt/apt.conf.d/20auto-upgrades <<'EOF'
APT::Periodic::Update-Package-Lists "1";
APT::Periodic::Unattended-Upgrade "1";
EOF

echo "==> swap (lets a 1 GB server ride out memory peaks)"
# Some providers (e.g. Linode) ship a small swap partition; top up with a file when total swap < 1.5 GB.
SWAP_MB=$(free -m | awk '/^Swap:/ {print $2}')
if [ "$SWAP_MB" -lt 1536 ] && [ ! -f /swapfile ]; then
  fallocate -l 2G /swapfile
  chmod 600 /swapfile
  mkswap /swapfile >/dev/null
  swapon /swapfile
  grep -q '^/swapfile ' /etc/fstab || echo "/swapfile none swap sw 0 0" >> /etc/fstab
else
  echo "swap already ${SWAP_MB} MB (or /swapfile exists): leaving it as is"
fi

echo "==> kernel settings"
echo "vm.overcommit_memory = 1" > /etc/sysctl.d/90-redis.conf
echo "vm.swappiness = 10" > /etc/sysctl.d/91-swap.conf
sysctl -q --system

echo "==> app directory"
install -d -m 750 -o "$DEPLOY_USER" -g "$DEPLOY_USER" /srv/portfolio /srv/portfolio/scripts

if [ "${SKIP_SSH:-0}" != 1 ]; then
  echo "==> SSH: keys only, no root login"
  cat > /etc/ssh/sshd_config.d/90-hardening.conf <<EOF
PermitRootLogin no
PasswordAuthentication no
KbdInteractiveAuthentication no
PubkeyAuthentication yes
AllowUsers ${ADMIN_USER} ${DEPLOY_USER}
MaxAuthTries 3
X11Forwarding no
EOF
  sshd -t
  systemctl reload ssh 2>/dev/null || systemctl reload sshd
fi

echo
echo "Done. From your computer, in a NEW terminal (keep this session open until both work):"
echo "  ssh ${ADMIN_USER}@<server-ip>    # administration (sudo)"
echo "  ssh ${DEPLOY_USER}@<server-ip>   # running the site (docker, no sudo)"
echo "Root login and passwords are disabled."
