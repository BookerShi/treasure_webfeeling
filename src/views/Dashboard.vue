<template>
  <div class="page-wrap dashboard">
    <!-- ===== A1 统计卡片 ===== -->
    <div class="stat-row">
      <StatCard
        v-for="(c, i) in cards" :key="c.label"
        v-bind="c" :delay="i * 70"
      />
    </div>

    <!-- ===== A2/A3 Top IP ===== -->
    <div class="grid-2" style="margin-top: 16px">
      <PanelBox title="Top 源 IP" subtitle="按流量排序 · 点击柱子钻取" height="380px">
        <template #extra>
          <span class="dir-legend">
            <i style="background:#4d9de0"></i>入站<i style="background:#06d6a0"></i>出站<i style="background:#ff9f1c"></i>内部
          </span>
          <div class="mini-tabs">
            <button v-for="m in metricOpts" :key="m.value" class="mini-tab"
              :class="{ on: srcMetric === m.value }" @click="srcMetric = m.value">{{ m.label }}</button>
          </div>
          <el-select v-model="topLimit" size="small" style="width: 86px; margin-left: 8px" @change="loadAll">
            <el-option v-for="n in [10, 20, 50]" :key="n" :label="'Top ' + n" :value="n" />
          </el-select>
        </template>
        <VChart :option="srcBarOption" :loading="loading.src" height="100%" @click="p => onIpClick(p)" />
      </PanelBox>

      <PanelBox title="Top 目的 IP" subtitle="按流量排序 · 点击柱子钻取" height="380px">
        <template #extra>
          <div class="mini-tabs">
            <button v-for="m in metricOpts" :key="m.value" class="mini-tab"
              :class="{ on: dstMetric === m.value }" @click="dstMetric = m.value">{{ m.label }}</button>
          </div>
        </template>
        <VChart :option="dstBarOption" :loading="loading.dst" height="100%" @click="p => onIpClick(p)" />
      </PanelBox>
    </div>

    <!-- ===== A4 桑基图 ===== -->
    <div style="margin-top: 16px">
      <PanelBox title="Top 会话对" subtitle="源 → 目的 · 线宽 = 字节数 · 点击连线进入单链路画像" height="440px">
        <VChart :option="sankeyOption" :loading="loading.conv" height="100%" @click="onSankeyClick" />
      </PanelBox>
    </div>

    <!-- ===== A5 辅助图表 ===== -->
    <div class="grid-aux">
      <PanelBox title="流量时间趋势" subtitle="按方向堆叠" class="span-2" height="300px">
        <VChart :option="trendOption" :loading="loading.trend" height="100%" />
      </PanelBox>
      <PanelBox title="应用协议分布" height="300px">
        <VChart :option="protocolOption" :loading="loading.proto" height="100%" />
      </PanelBox>

      <PanelBox title="目的端口分布" subtitle="Top 20" height="300px">
        <VChart :option="portOption" :loading="loading.port" height="100%" />
      </PanelBox>
      <PanelBox title="防火墙动作分布" height="300px">
        <VChart :option="fwActionOption" :loading="loading.fw" height="100%" />
      </PanelBox>
      <PanelBox title="设备状态" height="300px">
        <VChart :option="devStatusOption" :loading="loading.dev" height="100%" />
      </PanelBox>
    </div>

    <!-- ===== SIP 状态 + 实时告警 ===== -->
    <div class="grid-aux" style="margin-top: 16px">
      <PanelBox title="SIP 呼叫状态" height="280px">
        <VChart :option="sipStatusOption" :loading="loading.sip" height="100%" />
      </PanelBox>
      <PanelBox title="实时安全告警" subtitle="近 1 小时" class="span-2" height="280px">
        <div class="alert-list">
          <div v-for="(a, i) in alerts" :key="i" class="alert-item" :class="a.level">
            <span class="ni-dot" :style="{ color: levelColor(a.level), background: levelColor(a.level) }"></span>
            <span class="alert-type">{{ a.type }}</span>
            <span class="alert-desc">{{ a.desc }}</span>
            <span class="alert-time num">{{ a.time }}</span>
          </div>
          <div v-if="!alerts.length" class="chart-empty">当前无告警，网络运行平稳</div>
        </div>
      </PanelBox>
    </div>

    <IpSessionsDialog v-model:visible="dlgVisible" :ip="dlgIp" />
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted, reactive } from 'vue'
import { useRouter } from 'vue-router'
import * as echarts from 'echarts'
import PanelBox from '@/components/PanelBox.vue'
import VChart from '@/components/VChart.vue'
import StatCard from '@/components/StatCard.vue'
import IpSessionsDialog from '@/components/IpSessionsDialog.vue'
import { api } from '@/api'
import { useTimeRangeStore } from '@/stores/timeRange'
import { formatBytes } from '@/mock/utils'
import { DIRECTION_COLORS, PROTOCOL_COLORS, COLORS } from '@/theme/echarts-theme'

const store = useTimeRangeStore()
const router = useRouter()

const metricOpts = [
  { label: '字节数', value: 'bytes' },
  { label: '包数', value: 'packets' }
]
const srcMetric = ref<'bytes' | 'packets'>('bytes')
const dstMetric = ref<'bytes' | 'packets'>('bytes')
const topLimit = ref(20)

const stats = ref<any>(null)
const srcIps = ref<any[]>([])
const dstIps = ref<any[]>([])
const convs = ref<any[]>([])
const protoDist = ref<any[]>([])
const trend = ref<any>({ axis: [], series: [] })
const ports = ref<any[]>([])
const fwActions = ref<any[]>([])
const devStatus = ref<any[]>([])
const sipStatus = ref<any[]>([])
const alerts = ref<any[]>([])

const loading = reactive({ src: false, dst: false, conv: false, proto: false, trend: false, port: false, fw: false, dev: false, sip: false })

const dlgVisible = ref(false)
const dlgIp = ref('')

/* ---------- 统计卡片 ---------- */
const cards = computed(() => {
  const s = stats.value
  const v = (x: any) => x?.value ?? 0
  return [
    { label: '活跃 IP 数', value: v(s?.activeIps), trend: s?.activeIps?.trend ?? 0, icon: 'Position', accent: COLORS.primary },
    { label: '总流量', value: v(s?.totalBytes), trend: s?.totalBytes?.trend ?? 0, icon: 'Coin', accent: COLORS.purple, format: (n: number) => formatBytes(n) },
    { label: '活跃会话数', value: v(s?.sessions), trend: s?.sessions?.trend ?? 0, icon: 'Link', accent: COLORS.blue },
    { label: '防火墙拦截', value: v(s?.fwBlocked), trend: s?.fwBlocked?.trend ?? 0, icon: 'Lock', accent: COLORS.red, upIsGood: false },
    { label: '异常设备', value: v(s?.abnormalDevices), trend: s?.abnormalDevices?.trend ?? 0, icon: 'Warning', accent: COLORS.orange, upIsGood: false },
    { label: 'SIP 通话', value: v(s?.sipCalls), trend: s?.sipCalls?.trend ?? 0, icon: 'Phone', accent: COLORS.green, footLabel: `接通率 ${s?.sipCalls?.successRate ?? '-'}%` }
  ]
})

/* ---------- Top IP 横向柱状图 ---------- */
function barOption(list: any[], metric: 'bytes' | 'packets') {
  const sorted = [...list].sort((a, b) => a[metric] - b[metric]) // 最大的在顶部
  return {
    tooltip: {
      trigger: 'axis', axisPointer: { type: 'shadow' },
      formatter: (ps: any[]) => {
        const p = ps[0]
        const d = p.data.raw
        return `<b>${p.name}</b><br/>字节数：${formatBytes(d.bytes)}<br/>包数：${d.packets.toLocaleString()}<br/>方向：${{ inbound: '入站', outbound: '出站', internal: '内部' }[d.direction as string] ?? d.direction}<br/><span style="color:#8d99ae;font-size:11px">点击钻取该 IP 会话</span>`
      }
    },
    grid: { top: 8, left: 8, right: 64, bottom: 4, containLabel: true },
    xAxis: {
      type: 'value',
      axisLabel: { formatter: (v: number) => metric === 'bytes' ? formatBytes(v) : (v / 10000).toFixed(0) + 'w' }
    },
    yAxis: {
      type: 'category',
      data: sorted.map(d => d.ip),
      axisLabel: { fontFamily: 'Consolas, "Courier New", monospace', fontSize: 11, color: '#a9c6d8' }
    },
    series: [{
      type: 'bar',
      barMaxWidth: 14,
      data: sorted.map(d => ({
        value: d[metric],
        raw: d,
        itemStyle: {
          borderRadius: [0, 4, 4, 0],
          color: new echarts.graphic.LinearGradient(0, 0, 1, 0, [
            { offset: 0, color: (DIRECTION_COLORS[d.direction] ?? COLORS.primary) + '55' },
            { offset: 1, color: DIRECTION_COLORS[d.direction] ?? COLORS.primary }
          ])
        }
      })),
      label: {
        show: true, position: 'right', fontSize: 10, color: '#8d99ae',
        formatter: (p: any) => metric === 'bytes' ? formatBytes(p.value) : p.value.toLocaleString()
      },
      animationDelay: (i: number) => i * 30
    }]
  }
}

const srcBarOption = computed(() => barOption(srcIps.value, srcMetric.value))
const dstBarOption = computed(() => barOption(dstIps.value, dstMetric.value))

function onIpClick(p: any) {
  const ip = p?.data?.raw?.ip ?? p?.name
  if (!ip) return
  dlgIp.value = ip
  dlgVisible.value = true
}

/* ---------- 桑基图 ---------- */
const sankeyOption = computed(() => {
  const list = convs.value
  const nodeSet = new Map<string, number>() // name -> depth
  const links: any[] = []
  for (const c of list) {
    const s = c.src
    const d = c.dst + ' '
    nodeSet.set(s, 0)
    nodeSet.set(d, 1)
    links.push({
      source: s, target: d, value: c.bytes,
      lineStyle: { color: PROTOCOL_COLORS[c.protocol] ?? COLORS.green }
    })
  }
  return {
    tooltip: {
      trigger: 'item',
      formatter: (p: any) => p.dataType === 'edge'
        ? `${p.data.source.trim()} → ${p.data.target.trim()}<br/>流量：<b>${formatBytes(p.data.value)}</b><br/><span style="color:#8d99ae;font-size:11px">点击进入单链路画像</span>`
        : `<b>${p.name.trim()}</b>`
    },
    series: [{
      type: 'sankey',
      left: 20, right: 150, top: 14, bottom: 14,
      nodeWidth: 12, nodeGap: 14,
      layoutIterations: 48,
      emphasis: { focus: 'adjacency' },
      lineStyle: { curveness: 0.5, opacity: 0.42 },
      label: {
        formatter: (p: any) => p.name.trim(),
        fontFamily: 'Consolas, "Courier New", monospace', fontSize: 10.5, color: '#c9d8e4',
        overflow: 'truncate', width: 130
      },
      data: [...nodeSet.entries()].map(([name, depth]) => ({ name, depth })),
      links,
      animationDuration: 800
    }]
  }
})

function onSankeyClick(p: any) {
  if (p.dataType !== 'edge') return
  const conv = convs.value.find(c => c.src === p.data.source.trim() && c.dst === p.data.target.trim())
  router.push({
    path: '/flow',
    query: {
      srcIp: conv?.src ?? p.data.source.trim(),
      dstIp: conv?.dst ?? p.data.target.trim(),
      srcPort: 51392, dstPort: 443,
      protocol: conv?.protocol === 'UDP' ? 17 : conv?.protocol === 'ICMP' ? 1 : 6
    }
  })
}

/* ---------- 趋势堆叠面积图 ---------- */
const trendOption = computed(() => {
  const colorMap: Record<string, string> = { inbound: '#4d9de0', outbound: '#06d6a0', internal: '#ff9f1c' }
  return {
    tooltip: {
      trigger: 'axis',
      valueFormatter: (v: number) => formatBytes(v)
    },
    legend: { top: 0, right: 0 },
    grid: { top: 34, left: 8, right: 16, bottom: 26, containLabel: true },
    xAxis: { type: 'category', data: trend.value.axis, boundaryGap: false },
    yAxis: { type: 'value', axisLabel: { formatter: (v: number) => formatBytes(v) } },
    dataZoom: [{ type: 'inside' }, { type: 'slider', height: 14, bottom: 4 }],
    series: trend.value.series.map((s: any) => {
      const c = colorMap[s.key] ?? COLORS.primary
      return {
        name: s.name, type: 'line', stack: 'total', smooth: true,
        symbol: 'none', sampling: 'lttb',
        lineStyle: { width: 1.5, color: c },
        areaStyle: {
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: c + '55' }, { offset: 1, color: c + '08' }
          ])
        },
        data: s.data
      }
    })
  }
})

/* ---------- 玫瑰饼图 ---------- */
const protocolOption = computed(() => ({
  tooltip: { trigger: 'item' },
  legend: { orient: 'vertical', right: 4, top: 'middle' },
  series: [{
    type: 'pie', roseType: 'radius',
    radius: ['18%', '72%'], center: ['38%', '52%'],
    itemStyle: { borderRadius: 5 },
    label: { show: false },
    emphasis: { label: { show: true, fontWeight: 600 }, itemStyle: { shadowBlur: 18, shadowColor: 'rgba(0,180,216,.4)' } },
    data: protoDist.value
  }]
}))

/* ---------- 端口柱状图 ---------- */
const portOption = computed(() => ({
  tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
  grid: { top: 20, left: 8, right: 12, bottom: 4, containLabel: true },
  xAxis: { type: 'category', data: ports.value.map(p => String(p.port)), axisLabel: { rotate: 45, fontSize: 10 } },
  yAxis: { type: 'value' },
  series: [{
    type: 'bar', barMaxWidth: 16,
    data: ports.value.map((p, i) => ({
      value: p.count,
      itemStyle: {
        borderRadius: [4, 4, 0, 0],
        color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
          { offset: 0, color: i < 3 ? '#00e5ff' : '#00b4d8' },
          { offset: 1, color: '#00b4d822' }
        ])
      }
    }))
  }]
}))

/* ---------- 通用环形/饼图 ---------- */
function donut(data: any[], colorMap?: Record<string, string>, centerText = '') {
  return {
    tooltip: { trigger: 'item' },
    legend: { bottom: 0 },
    title: centerText ? {
      text: centerText, left: 'center', top: '42%',
      textStyle: { fontSize: 18, fontFamily: 'Rajdhani', color: '#e0e1dd' }
    } : undefined,
    series: [{
      type: 'pie',
      radius: ['48%', '70%'], center: ['50%', '46%'],
      itemStyle: {
        borderRadius: 6,
        color: (p: any) => colorMap?.[p.name] ?? undefined
      },
      label: { show: false },
      emphasis: { scaleSize: 6, itemStyle: { shadowBlur: 16, shadowColor: 'rgba(0,180,216,.35)' } },
      data
    }]
  }
}

const fwActionOption = computed(() => donut(fwActions.value, {
  allow: COLORS.green, deny: COLORS.orange, drop: COLORS.red, reject: COLORS.purple
}))
const devStatusOption = computed(() => donut(devStatus.value, {
  online: COLORS.green, warning: COLORS.orange, offline: COLORS.red
}, '51'))
const sipStatusOption = computed(() => donut(sipStatus.value, {
  success: COLORS.green, failed: COLORS.red, no_answer: COLORS.orange, ongoing: COLORS.primary
}))

/* ---------- 告警 ---------- */
function levelColor(l: string) {
  return { high: COLORS.red, medium: COLORS.orange, low: COLORS.primary }[l] ?? COLORS.gray
}

/* ---------- 数据加载 ---------- */
async function loadAll() {
  const m = store.rangeMinutes
  loading.src = loading.dst = loading.conv = loading.proto = loading.trend = loading.port = loading.fw = loading.dev = loading.sip = true

  api.dashboardStats(m).then(r => (stats.value = r))
  api.topIps(m, topLimit.value, 'src').then(r => { srcIps.value = r; loading.src = false })
  api.topIps(m, topLimit.value, 'dst').then(r => { dstIps.value = r; loading.dst = false })
  api.conversations(m, 28).then(r => { convs.value = r; loading.conv = false })
  api.protocolDist(m).then(r => { protoDist.value = r; loading.proto = false })
  api.trafficTrend(m).then(r => { trend.value = r; loading.trend = false })
  api.portDist(m, 20).then(r => { ports.value = r; loading.port = false })
  api.firewallActions(m).then(r => { fwActions.value = r; loading.fw = false })
  api.deviceStatus().then(r => { devStatus.value = r; loading.dev = false })
  api.sipStatus(m).then(r => { sipStatus.value = r; loading.sip = false })
  api.sipAnomalies().then(r => {
    alerts.value = [
      ...r,
      { level: 'medium', type: '防火墙拦截激增', desc: '规则 FW-BOT-0112 命中量环比上涨 240%', time: '18 分钟前' },
      { level: 'low', type: '设备告警', desc: 'CORE-SW-03 CPU 利用率 87%，超过阈值', time: '44 分钟前' }
    ]
  })
}

onMounted(loadAll)
watch(() => store.refreshTick, loadAll)
</script>

<style scoped>
.stat-row {
  display: grid;
  grid-template-columns: repeat(6, 1fr);
  gap: 14px;
}
.grid-2 {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 14px;
}
.grid-aux {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 14px;
  margin-top: 16px;
}
.span-2 { grid-column: span 2; }

.mini-tabs {
  display: inline-flex;
  background: rgba(0, 180, 216, 0.07);
  border-radius: 5px;
  padding: 2px;
}
.mini-tab {
  border: none; background: transparent; cursor: pointer;
  color: var(--ni-text-sub); font-size: 11px;
  padding: 3px 10px; border-radius: 4px;
  transition: all .2s; font-family: var(--ni-font);
}
.mini-tab.on { background: rgba(0, 180, 216, 0.85); color: #fff; }

.dir-legend {
  display: inline-flex; align-items: center; gap: 4px;
  font-size: 11px; color: var(--ni-text-sub);
  margin-right: 10px;
}
.dir-legend i {
  width: 8px; height: 8px; border-radius: 2px;
  display: inline-block; margin-left: 8px;
}
.dir-legend i:first-child { margin-left: 0; }

.alert-list { overflow-y: auto; height: 100%; padding: 4px 6px; }
.alert-item {
  display: flex; align-items: center; gap: 10px;
  padding: 9px 10px;
  border-radius: 6px;
  margin-bottom: 6px;
  background: rgba(255, 255, 255, 0.02);
  border: 1px solid transparent;
  transition: all .2s;
  font-size: 12px;
}
.alert-item:hover { background: rgba(0, 180, 216, 0.06); border-color: rgba(0, 180, 216, 0.2); }
.alert-item.high { border-left: 3px solid var(--ni-red); }
.alert-item.medium { border-left: 3px solid var(--ni-orange); }
.alert-item.low { border-left: 3px solid var(--ni-primary); }
.alert-type { font-weight: 600; white-space: nowrap; }
.alert-desc { color: var(--ni-text-sub); flex: 1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.alert-time { color: var(--ni-text-sub); font-size: 11px; white-space: nowrap; }

@media (max-width: 1500px) {
  .stat-row { grid-template-columns: repeat(3, 1fr); }
}
</style>
