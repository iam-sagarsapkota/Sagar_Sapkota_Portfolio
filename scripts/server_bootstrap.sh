#!/usr/bin/env bash
# One-time hardening + Docker install for a fresh Ubuntu 24.04/26.04 VPS (spec §9.5).
#
#   Run as root ON THE SERVER, after you can log in with an SSH key:
#     curl -fsSLO https://raw.githubusercontent.com/iam-sagarsapkota/Sagar_Sapkota_Portfolio/main/scripts/server_bootstrap.sh
#     less server_bootstrap.sh          # read it first
#     bash server_bootstrap.sh
#
# What it does (safe to run again):
#   - creates the "deploy" user with your root SSH key(s); adds it to the docker group
#   - SSH: keys only, no root login, no passwords   (only after the deploy key is in place)
#   - ufw: deny all inbound except SSH (the site needs NO open ports: Cloudflare Tunnel dials out)
#   - fail2ban for sshd, unattended security upgrades
#   - Docker Engine + compose plugin from Docker's official apt repository
#   - /srv/portfolio owned by deploy; vm.overcommit_memory=1 for Redis
set -euo pipefail

[ "$(id -u)" -eq 0 ] || { echo "run as root"; exit 1; }
. /etc/os-release
[ "${ID:-}" = ubuntu ] || { echo "written for Ubuntu (found ${ID:-unknown})"; exit 1; }

DEPLOY_USER=deploy
export DEBIAN_FRONTEND=noninteractive

echo "==> packages"
apt-get update -q
apt-get upgrade -yq
apt-get install -yq ca-certificates curl gnupg ufw fail2ban unattended-upgrades age

echo "==> deploy user"
if ! id "$DEPLOY_USER" >/dev/null 2>&1; then
  adduser --disabled-password --gecos "" "$DEPLOY_USER"
fi
install -d -m 700 -o "$DEPLOY_USER" -g "$DEPLOY_USER" "/home/$DEPLOY_USER/.ssh"
if [ -s /root/.ssh/authorized_keys ]; then
  touch "/home/$DEPLOY_USER/.ssh/authorized_keys"
  # merge root's keys without duplicating
  sort -u /root/.ssh/authorized_keys "/home/$DEPLOY_USER/.ssh/authorized_keys" -o "/home/$DEPLOY_USER/.ssh/authorized_keys"
fi
chown "$DEPLOY_USER:$DEPLOY_USER" "/home/$DEPLOY_USER/.ssh/authorized_keys" 2>/dev/null || true
chmod 600 "/home/$DEPLOY_USER/.ssh/authorized_keys" 2>/dev/null || true

if [ ! -s "/home/$DEPLOY_USER/.ssh/authorized_keys" ]; then
  echo "!! No SSH key for $DEPLOY_USER (root has none either). Add your public key to"
  echo "   /home/$DEPLOY_USER/.ssh/authorized_keys, then run this script again."
  echo "   SSH hardening is skipped so you cannot lock yourself out."
  SKIP_SSH=1
fi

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
ufw default deny incoming
ufw default allow outgoing
ufw limit 22/tcp comment "ssh (rate limited)"
ufw --force enable

echo "==> fail2ban"
cat > /etc/fail2ban/jail.d/sshd.local <<EOF
[sshd]
enabled = true
port = 22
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

echo "==> kernel settings"
echo "vm.overcommit_memory = 1" > /etc/sysctl.d/90-redis.conf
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
AllowUsers ${DEPLOY_USER}
MaxAuthTries 3
X11Forwarding no
EOF
  sshd -t
  systemctl reload ssh 2>/dev/null || systemctl reload sshd
fi

echo
echo "Done. Next, from your computer (keep this session open until it works):"
echo "  ssh ${DEPLOY_USER}@<server-ip>"
echo "Root login and passwords are now disabled."
