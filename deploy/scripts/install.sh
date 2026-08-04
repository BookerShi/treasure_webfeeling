#!/usr/bin/env bash
# =============================================================
# NetInsight 离线安装脚本（在内网 CentOS 7.9 服务器上运行）
# 用法：sudo bash deploy/scripts/install.sh
# 流程：修 yum 源(EOL) → 装 Docker(离线RPM) → load 镜像 → compose 启动
#       若 Docker 不可用，自动提示走裸机部署脚本
# =============================================================
set -euo pipefail

PKG_DIR="$(cd "$(dirname "$0")/.." && pwd)"
GREEN='\033[0;32m'; YELLOW='\033[1;33m'; RED='\033[0;31m'; NC='\033[0m'
log()  { echo -e "${GREEN}[install]${NC} $*"; }
warn() { echo -e "${YELLOW}[install]${NC} $*"; }
err()  { echo -e "${RED}[install]${NC} $*" >&2; }

[[ $EUID -eq 0 ]] || { err "请用 root 或 sudo 运行"; exit 1; }

# ---------- 1. 修复 CentOS 7 EOL 的 yum 源 ----------
fix_yum() {
  if ! yum repolist enabled 2>/dev/null | grep -q .; then
    warn "yum 源不可用（CentOS 7 已 EOL），切换到阿里云 vault 镜像…"
    mkdir -p /etc/yum.repos.d/bak && mv -f /etc/yum.repos.d/CentOS-*.repo /etc/yum.repos.d/bak/ 2>/dev/null || true
    cat > /etc/yum.repos.d/CentOS-vault.repo <<'EOF'
[base]
name=CentOS-7.9-vault
baseurl=https://mirrors.aliyun.com/centos-vault/7.9.2009/os/$basearch/
gpgcheck=0
enabled=1
[updates]
name=CentOS-7.9-vault-updates
baseurl=https://mirrors.aliyun.com/centos-vault/7.9.2009/updates/$basearch/
gpgcheck=0
enabled=1
[extras]
name=CentOS-7.9-vault-extras
baseurl=https://mirrors.aliyun.com/centos-vault/7.9.2009/extras/$basearch/
gpgcheck=0
enabled=1
EOF
    yum clean all && yum makecache fast || true
  fi
}

# ---------- 2. 安装 Docker（离线 RPM） ----------
install_docker() {
  if command -v docker >/dev/null 2>&1; then
    log "Docker 已存在：$(docker --version)"
    return 0
  fi
  log "离线安装 docker-ce（本地 RPM）…"
  fix_yum   # containerd 等少量依赖可能仍需 yum 解决
  yum install -y "${PKG_DIR}"/rpms/*.rpm
  systemctl enable --now docker
  docker version >/dev/null
  log "Docker 安装完成：$(docker --version)"
}

# ---------- 3. 导入镜像并启动 ----------
start_stack() {
  log "导入镜像…"
  for f in "${PKG_DIR}"/images/*.tar.gz; do
    docker load -i "$f"
  done

  cd "${PKG_DIR}/deploy"
  if docker compose version >/dev/null 2>&1; then
    docker compose up -d
  elif command -v docker-compose >/dev/null 2>&1; then
    docker-compose up -d
  else
    err "未找到 docker compose 插件"; exit 1
  fi
}

# ---------- 4. 健康检查 ----------
verify() {
  log "等待服务就绪…"
  for i in $(seq 1 15); do
    if curl -fsS -o /dev/null http://127.0.0.1/; then
      log "✅ 部署成功！访问地址：http://$(hostname -I | awk '{print $1}')/"
      return 0
    fi
    sleep 2
  done
  err "健康检查超时，请执行 docker logs netinsight-web 排查"
  exit 1
}

main() {
  log "NetInsight 离线安装开始（包目录：${PKG_DIR}）"
  if install_docker; then
    start_stack
    verify
  else
    warn "Docker 安装失败，改用裸机部署…"
    bash "${PKG_DIR}/deploy/scripts/baremetal-install.sh"
  fi
}
main "$@"
