#!/usr/bin/env bash
# =============================================================
# NetInsight 离线交付包构建脚本（在【联网机器】上运行一次）
# 产出：netinsight-offline-<version>.tar.gz，拷贝入内网即可部署
# 支持：Linux / macOS / Windows(git-bash)
# =============================================================
set -euo pipefail

VERSION="${1:-0.1.0}"
PKG="netinsight-offline-${VERSION}"
DOCKER_CE_VER="20.10.24"   # 官方支持 CentOS 7 的最后大版本线

echo "==> [1/5] 构建前端产物"
npm ci
npx vite build

echo "==> [2/5] 准备打包目录"
rm -rf "dist-pkg/${PKG}"
mkdir -p "dist-pkg/${PKG}"/{images,rpms,wheelhouse,deploy}

echo "==> [3/5] 构建并导出 Docker 镜像"
docker build -f deploy/docker/Dockerfile.web -t "netinsight-web:${VERSION}" .
docker save "netinsight-web:${VERSION}" -o "dist-pkg/${PKG}/images/web.tar"
# 后端镜像在后端编码完成后取消注释：
# docker build -f deploy/docker/Dockerfile.backend -t "netinsight-backend:${VERSION}" .
# docker save "netinsight-backend:${VERSION}" -o "dist-pkg/${PKG}/images/backend.tar"
( cd "dist-pkg/${PKG}/images" && gzip -f web.tar )

echo "==> [4/5] 下载 CentOS 7 离线 RPM（docker-ce + 依赖 + nginx）"
RPM_DIR="dist-pkg/${PKG}/rpms"
BASE="https://download.docker.com/linux/centos/7/x86_64/stable/Packages"
# docker-ce 20.10 官方支持 CentOS 7（内核 3.10 + overlay2）
for pkg in \
  "containerd.io-1.6.33-3.1.el7.x86_64.rpm" \
  "docker-ce-cli-${DOCKER_CE_VER}-3.el7.x86_64.rpm" \
  "docker-ce-${DOCKER_CE_VER}-3.el7.x86_64.rpm" \
  "docker-buildx-plugin-2.10.4-1.el7.x86_64.rpm" \
  "docker-compose-plugin-2.24.5-1.el7.x86_64.rpm" \
  "docker-scan-plugin-0.23.0-3.el7.x86_64.rpm" \
  "container-selinux-2.119.2-1.911c772.el7_8.noarch.rpm" \
  "fuse-overlayfs-0.7.2-6.el7_8.x86_64.rpm" \
  "slirp4netns-0.4.3-4.el7_8.x86_64.rpm" \
  "fuse3-libs-3.6.1-4.el7.x86_64.rpm"; do
  curl -fSL --retry 3 -o "${RPM_DIR}/${pkg}" "${BASE}/${pkg}" \
    || curl -fSL --retry 3 -o "${RPM_DIR}/${pkg}" \
       "https://mirrors.aliyun.com/docker-ce/linux/centos/7/x86_64/stable/Packages/${pkg}"
done
# nginx（裸机部署备选路径用）
curl -fSL --retry 3 -o "${RPM_DIR}/nginx-1.24.0-1.el7.ngx.x86_64.rpm" \
  "https://nginx.org/packages/centos/7/x86_64/RPMS/nginx-1.24.0-1.el7.ngx.x86_64.rpm" || true

echo "==> [5/5] 拷贝部署脚本并打包"
cp -r deploy/* "dist-pkg/${PKG}/deploy/"
cp -r dist "dist-pkg/${PKG}/dist"   # 裸机部署直接用静态产物
( cd dist-pkg && tar czf "${PKG}.tar.gz" "${PKG}" )

echo ""
echo "✅ 离线包已生成：dist-pkg/${PKG}.tar.gz"
echo "   拷贝入内网 CentOS 7.9 后执行："
echo "   tar xzf ${PKG}.tar.gz && cd ${PKG} && sudo bash deploy/scripts/install.sh"
