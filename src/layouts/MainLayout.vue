<template>
  <div class="layout">
    <!-- ===== 左侧导航 ===== -->
    <aside class="sidebar">
      <div class="logo" @click="$router.push('/dashboard')">
        <div class="logo-mark">
          <svg viewBox="0 0 32 32" width="26" height="26">
            <circle cx="16" cy="16" r="13" fill="none" stroke="#00b4d8" stroke-width="1.4" opacity=".4"/>
            <circle cx="16" cy="16" r="8" fill="none" stroke="#00b4d8" stroke-width="1.4" opacity=".7"/>
            <circle cx="16" cy="16" r="3" fill="#00b4d8"/>
            <line x1="16" y1="16" x2="26" y2="8" stroke="#06d6a0" stroke-width="1.6" stroke-linecap="round"/>
            <circle cx="26" cy="8" r="2" fill="#06d6a0"/>
          </svg>
        </div>
        <div class="logo-text">
          <div class="logo-name">NetInsight</div>
          <div class="logo-sub">网络态势分析平台</div>
        </div>
      </div>

      <nav class="menu">
        <router-link
          v-for="item in menus"
          :key="item.path"
          :to="item.path"
          class="menu-item"
          :class="{ active: isActive(item.path) }"
        >
          <el-icon :size="17"><component :is="item.icon" /></el-icon>
          <span class="menu-label">{{ item.label }}</span>
          <span v-if="item.badge" class="menu-badge">{{ item.badge }}</span>
        </router-link>
      </nav>

      <div class="sidebar-foot">
        <div class="sys-status">
          <span class="ni-dot" style="color:#06d6a0;background:#06d6a0"></span>
          <span>数据源连接正常</span>
        </div>
        <div class="sys-ver">v0.1.0 · Mock 模式</div>
      </div>
    </aside>

    <!-- ===== 右侧 ===== -->
    <div class="main">
      <header class="topbar">
        <div class="topbar-left">
          <div class="page-title">{{ route.meta.title || '整体画像' }}</div>
          <div class="page-sub">{{ store.rangeLabel }} · 数据更新于 {{ lastRefresh }}</div>
        </div>
        <div class="topbar-right">
          <TimeFilter />
          <el-tooltip content="刷新数据" placement="bottom">
            <button class="icon-btn" @click="onRefresh">
              <el-icon :size="16" :class="{ spinning }"><Refresh /></el-icon>
            </button>
          </el-tooltip>
          <div class="clock num">{{ clock }}</div>
        </div>
      </header>

      <main class="content">
        <router-view v-slot="{ Component }">
          <transition name="page" mode="out-in">
            <component :is="Component" />
          </transition>
        </router-view>
      </main>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onBeforeUnmount } from 'vue'
import { useRoute } from 'vue-router'
import { Refresh } from '@element-plus/icons-vue'
import TimeFilter from '@/components/TimeFilter.vue'
import { useTimeRangeStore } from '@/stores/timeRange'

const route = useRoute()
const store = useTimeRangeStore()

const menus = [
  { path: '/dashboard', label: '整体画像', icon: 'Odometer' },
  { path: '/flow', label: '单链路画像', icon: 'Connection' },
  { path: '/firewall', label: '防火墙监控', icon: 'Lock', badge: '' },
  { path: '/devices', label: '设备画像', icon: 'Monitor' },
  { path: '/sip', label: 'SIP 协议分析', icon: 'Phone' }
]

function isActive(path: string) {
  return route.path.startsWith(path)
}

const clock = ref('')
const lastRefresh = ref(new Date().toLocaleTimeString('zh-CN', { hour12: false }))
const spinning = ref(false)
let timer = 0

onMounted(() => {
  const tick = () => {
    clock.value = new Date().toLocaleTimeString('zh-CN', { hour12: false })
  }
  tick()
  timer = window.setInterval(tick, 1000)
})

onBeforeUnmount(() => clearInterval(timer))

function onRefresh() {
  spinning.value = true
  store.refresh()
  lastRefresh.value = new Date().toLocaleTimeString('zh-CN', { hour12: false })
  setTimeout(() => (spinning.value = false), 800)
}
</script>

<style scoped>
.layout { display: flex; height: 100vh; overflow: hidden; }

/* ---- 侧边栏 ---- */
.sidebar {
  width: 216px;
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
  background: linear-gradient(180deg, rgba(13, 27, 44, 0.92), rgba(8, 17, 32, 0.96));
  border-right: 1px solid rgba(0, 180, 216, 0.14);
  backdrop-filter: blur(10px);
}
.logo {
  display: flex; align-items: center; gap: 10px;
  padding: 18px 16px 16px;
  cursor: pointer;
  border-bottom: 1px solid rgba(0, 180, 216, 0.1);
}
.logo-mark {
  width: 40px; height: 40px; border-radius: 10px;
  background: rgba(0, 180, 216, 0.1);
  border: 1px solid rgba(0, 180, 216, 0.3);
  display: flex; align-items: center; justify-content: center;
  box-shadow: 0 0 16px rgba(0, 180, 216, 0.15);
}
.logo-name {
  font-family: var(--ni-font-num);
  font-weight: 700; font-size: 17px; letter-spacing: 1px;
  background: linear-gradient(90deg, #fff, #6fd3ec);
  -webkit-background-clip: text; background-clip: text;
  -webkit-text-fill-color: transparent;
}
.logo-sub { font-size: 10px; color: var(--ni-text-sub); letter-spacing: 2px; margin-top: 1px; }

.menu { flex: 1; padding: 14px 10px; display: flex; flex-direction: column; gap: 4px; }
.menu-item {
  position: relative;
  display: flex; align-items: center; gap: 10px;
  padding: 11px 14px;
  border-radius: 8px;
  color: var(--ni-text-sub);
  text-decoration: none;
  font-size: 13px;
  letter-spacing: 0.5px;
  transition: all 0.22s;
}
.menu-item:hover { color: var(--ni-text); background: rgba(0, 180, 216, 0.07); }
.menu-item.active {
  color: #fff;
  background: linear-gradient(90deg, rgba(0, 180, 216, 0.22), rgba(0, 180, 216, 0.05));
  box-shadow: inset 0 0 20px rgba(0, 180, 216, 0.08);
}
.menu-item.active::before {
  content: '';
  position: absolute; left: -10px; top: 20%;
  width: 3px; height: 60%;
  background: var(--ni-primary);
  border-radius: 0 3px 3px 0;
  box-shadow: 0 0 10px var(--ni-primary);
}
.menu-badge {
  margin-left: auto;
  font-size: 10px;
  background: rgba(239, 71, 111, 0.2);
  color: var(--ni-red);
  border-radius: 8px;
  padding: 1px 7px;
}

.sidebar-foot {
  padding: 14px 16px;
  border-top: 1px solid rgba(0, 180, 216, 0.1);
  font-size: 11px;
  color: var(--ni-text-sub);
}
.sys-status { display: flex; align-items: center; gap: 8px; margin-bottom: 6px; }
.sys-ver { opacity: 0.55; letter-spacing: 1px; }

/* ---- 顶栏 ---- */
.main { flex: 1; display: flex; flex-direction: column; min-width: 0; }
.topbar {
  height: 60px;
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 20px;
  border-bottom: 1px solid rgba(0, 180, 216, 0.14);
  background: rgba(10, 21, 38, 0.6);
  backdrop-filter: blur(10px);
}
.page-title {
  font-size: 16px; font-weight: 600; letter-spacing: 1px;
}
.page-sub { font-size: 11px; color: var(--ni-text-sub); margin-top: 2px; }
.topbar-right { display: flex; align-items: center; gap: 14px; }
.icon-btn {
  width: 32px; height: 32px;
  border-radius: 6px;
  border: 1px solid rgba(0, 180, 216, 0.25);
  background: rgba(0, 180, 216, 0.08);
  color: var(--ni-primary);
  cursor: pointer;
  display: flex; align-items: center; justify-content: center;
  transition: all .2s;
}
.icon-btn:hover { background: rgba(0, 180, 216, 0.2); box-shadow: 0 0 10px rgba(0, 180, 216, 0.3); }
.spinning { animation: rot .8s linear; }
@keyframes rot { to { transform: rotate(360deg); } }
.clock {
  font-size: 18px;
  font-weight: 600;
  color: var(--ni-primary);
  letter-spacing: 2px;
  text-shadow: 0 0 12px rgba(0, 180, 216, 0.5);
  min-width: 92px;
  text-align: right;
}

.content { flex: 1; overflow-y: auto; overflow-x: auto; }

/* 页面切换过渡 */
.page-enter-active, .page-leave-active { transition: opacity .22s, transform .22s; }
.page-enter-from { opacity: 0; transform: translateY(10px); }
.page-leave-to { opacity: 0; transform: translateY(-6px); }
</style>
