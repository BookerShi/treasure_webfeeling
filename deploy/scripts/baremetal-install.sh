#!/usr/bin/env bash
# =============================================================
# NetInsight 裸机部署脚本（无 Docker 的内网 CentOS 7.9）
# nginx 托管静态产物；后端上线后由 systemd 托管 gunicorn
# 用法：sudo bash deploy/scripts/baremetal-install.sh
# =============================================================
set -euo pipefail

PKG_DIR="$(cd "$(dirname "$0")/.." && pwd)"
log() { echo -e "\033[0;32m[baremetal]\033[0m $*"; }

[[ $EUID -eq 0 ]] || { echo "请用 root 或 sudo 运行" >&2; exit 1; }

# ---------- 1. 安装 nginx（优先离线 RPM，缺失则走 vault 源） ----------
if ! command -v nginx >/dev/null 2>&1; then
  if ls "${PKG_DIR}"/rpms/nginx-*.rpm >/dev/null 2>&1; then
    log "离线安装 nginx RPM…"
    yum localinstall -y "${PKG_DIR}"/rpms/nginx-*.rpm
  else
    log "yum 安装 nginx…"
    yum install -y nginx
  fi
fi

# ---------- 2. 部署前端静态文件 ----------
log "部署前端产物到 /usr/share/nginx/netinsight …"
mkdir -p /usr/share/nginx/netinsight
rm -rf /usr/share/nginx/netinsight/*
cp -r "${PKG_DIR}/dist/"* /usr/share/nginx/netinsight/

cp "${PKG_DIR}/deploy/nginx/baremetal.conf" /etc/nginx/conf.d/netinsight.conf
# 注释掉默认 server，避免 80 端口冲突
sed -i 's/^\( *listen *80.*\)/#\1/' /etc/nginx/nginx.conf 2>/dev/null || true

nginx -t
systemctl enable --now nginx
systemctl reload nginx

# ---------- 3. 防火墙放行 ----------
if systemctl is-active firewalld >/dev/null 2>&1; then
  firewall-cmd --permanent --add-service=http >/dev/null 2>&1 || true
  firewall-cmd --reload >/dev/null 2>&1 || true
  log "firewalld 已放行 80 端口"
fi

log "✅ 裸机部署完成：http://$(hostname -I | awk '{print $1}')/"
log "提示：后端服务上线后，再执行 deploy/scripts/backend-systemd.sh 注册 gunicorn"
