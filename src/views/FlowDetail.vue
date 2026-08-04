<template>
  <div class="page-wrap flow-detail">
    <!-- ===== 五元组搜索 ===== -->
    <PanelBox height="auto">
      <div class="search-bar">
        <el-icon :size="16" color="#00b4d8"><Aim /></el-icon>
        <el-input v-model="form.srcIp" placeholder="源 IP" class="seg ip" />
        <span class="sep">:</span>
        <el-input v-model="form.srcPort" placeholder="端口" class="seg port" />
        <el-icon class="arrow-icon" :size="15" color="#8d99ae"><Right /></el-icon>
        <el-input v-model="form.dstIp" placeholder="目的 IP" class="seg ip" />
        <span class="sep">:</span>
        <el-input v-model="form.dstPort" placeholder="端口" class="seg port" />
        <el-select v-model="form.protocol" class="seg proto">
          <el-option label="TCP" :value="6" /><el-option label="UDP" :value="17" /><el-option label="ICMP" :value="1" />
        </el-select>
        <el-button type="primary" :icon="Search" @click="loadFlow">生成画像</el-button>
        <el-button text :icon="MagicStick" @click="randomFlow">随机示例</el-button>
      </div>
    </PanelBox>

    <template v-if="loaded">
      <!-- ===== B1 链路信息卡 ===== -->
      <div class="flow-hero ni-panel fade-slide-up" style="margin-top: 14px">
        <i class="ni-corner tl"></i><i class="ni-corner tr"></i><i class="ni-corner bl"></i><i class="ni-corner br"></i>
        <div class="hero-flow">
          <div class="endpoint">
            <div class="ep-ip num">{{ detail.tuple.srcIp }}</div>
            <div class="ep-port num">:{{ detail.tuple.srcPort }}</div>
          </div>
          <div class="flow-arrow">
            <div class="arrow-proto">{{ detail.appProtocol }} / {{ detail.tuple.protocolName }}</div>
            <div class="arrow-line">
              <span class="arrow-track"><span class="arrow-pulse"></span></span>
              <el-icon :size="14" color="#00b4d8"><Right /></el-icon>
            </div>
            <div class="arrow-dir" :style="{ color: dirColor }">{{ dirLabel }}</div>
          </div>
          <div class="endpoint">
            <div class="ep-ip num">{{ detail.tuple.dstIp }}</div>
            <div class="ep-port num">:{{ detail.tuple.dstPort }}</div>
          </div>
          <el-tag v-if="detail.suspicious" type="danger" effect="dark" class="susp-tag">
            <el-icon :size="12"><WarningFilled /></el-icon>&nbsp;可疑链路
          </el-tag>
        </div>
        <div class="hero-meta">
          <div class="meta-item"><span class="m-label">持续时间</span><span class="m-value num">{{ fmtDuration(detail.duration) }}</span></div>
          <div class="meta-item"><span class="m-label">总包数</span><span class="m-value num">{{ detail.totalPackets.toLocaleString() }}</span></div>
          <div class="meta-item"><span class="m-label">总字节数</span><span class="m-value num">{{ formatBytes(detail.totalBytes) }}</span></div>
          <div class="meta-item"><span class="m-label">首次出现</span><span class="m-value num small">{{ detail.firstSeen }}</span></div>
          <div class="meta-item"><span class="m-label">末次出现</span><span class="m-value num small">{{ detail.lastSeen }}</span></div>
        </div>
      </div>

      <!-- ===== B2 + B6 ===== -->
      <div class="grid-21" style="margin-top: 14px">
        <PanelBox title="双向流量时序" subtitle="上行 src→dst / 下行 dst→src" height="320px">
          <VChart :option="tsOption" :loading="loading.ts" height="100%" />
        </PanelBox>
        <PanelBox title="交互统计" height="320px">
          <div class="inter-stats" v-if="interaction">
            <div class="is-row">
              <span class="is-label">上行 / 下行包数</span>
              <span class="is-value num">{{ interaction.upPkts.toLocaleString() }} / {{ interaction.downPkts.toLocaleString() }}</span>
            </div>
            <div class="ratio-bar">
              <div class="ratio-up" :style="{ width: ratioPct(interaction.upPkts, interaction.downPkts) + '%' }"></div>
            </div>
            <div class="is-row">
              <span class="is-label">包数比值</span>
              <span class="is-value num" :class="{ warn: interaction.pktRatio < 0.1 }">{{ interaction.pktRatio }}</span>
            </div>
            <div class="is-row">
              <span class="is-label">上行 / 下行字节</span>
              <span class="is-value num">{{ formatBytes(interaction.upBytes) }} / {{ formatBytes(interaction.downBytes) }}</span>
            </div>
            <div class="is-row">
              <span class="is-label">平均包大小</span>
              <span class="is-value num">↑{{ interaction.avgUpSize }}B / ↓{{ interaction.avgDownSize }}B</span>
            </div>
            <div class="is-row">
              <span class="is-label">最大 / 中位 / 最小</span>
              <span class="is-value num">{{ interaction.maxPkt }} / {{ interaction.medianPkt }} / {{ interaction.minPkt }} B</span>
            </div>
            <div v-if="interaction.oneWayAlert" class="oneway-alert">
              <el-icon :size="13"><WarningFilled /></el-icon> 检测到近单向通信特征，建议结合威胁情报核查
            </div>
          </div>
        </PanelBox>
      </div>

      <!-- ===== B3 + B4 ===== -->
      <div class="grid-2" style="margin-top: 14px">
        <PanelBox title="包大小分布" subtitle="按方向堆叠" height="300px">
          <VChart :option="pktSizeOption" :loading="loading.pkt" height="100%" />
        </PanelBox>
        <PanelBox title="包到达间隔 IAT" subtitle="对数刻度 · 固定 IAT 提示心跳特征" height="300px">
          <VChart :option="iatOption" :loading="loading.iat" height="100%" />
        </PanelBox>
      </div>

      <!-- ===== B5 ===== -->
      <div class="grid-2" style="margin-top: 14px">
        <PanelBox title="TCP 标志位分布" height="300px">
          <VChart :option="tcpPieOption" :loading="loading.tcp" height="100%" />
        </PanelBox>
        <PanelBox title="TCP 标志位时序" subtitle="状态机演化" height="300px">
          <VChart :option="tcpTimelineOption" :loading="loading.tcp" height="100%" />
        </PanelBox>
      </div>

      <!-- ===== B7 + B8 ===== -->
      <div class="grid-2" style="margin-top: 14px">
        <PanelBox title="应用层协议解析" :subtitle="appInfo?.proto" height="auto">
          <div class="app-info" v-if="appInfo">
            <div v-for="f in appInfo.fields" :key="f.label" class="app-field">
              <span class="af-label">{{ f.label }}</span>
              <span class="af-value num">{{ f.value }}</span>
            </div>
          </div>
        </PanelBox>
        <PanelBox title="关联日志" subtitle="防火墙 / SIP / 设备" height="auto">
          <div class="related" v-if="related">
            <div class="rel-section">
              <div class="rel-title"><el-icon :size="13" color="#ef476f"><Lock /></el-icon> 防火墙记录（{{ related.firewall.length }}）</div>
              <div v-for="(l, i) in related.firewall" :key="i" class="rel-item">
                <el-tag size="small" effect="dark" :type="l.action === 'allow' ? 'success' : 'danger'">{{ l.action }}</el-tag>
                <span class="rel-rule">{{ l.rule }}</span>
                <span class="rel-time num">{{ l.time }}</span>
              </div>
              <div v-if="!related.firewall.length" class="rel-none">该会话期间无防火墙拦截记录</div>
            </div>
            <div class="rel-section">
              <div class="rel-title"><el-icon :size="13" color="#06d6a0"><Phone /></el-icon> SIP 通话（{{ related.sip.length }}）</div>
              <div v-for="(s, i) in related.sip" :key="i" class="rel-item">
                <el-tag size="small" effect="dark" type="success">{{ s.status }}</el-tag>
                <span class="rel-rule">{{ s.from }} → {{ s.to }}</span>
                <span class="rel-time num">{{ s.callId }}</span>
              </div>
              <div v-if="!related.sip.length" class="rel-none">无关联 SIP 通话</div>
            </div>
            <div class="rel-section">
              <div class="rel-title"><el-icon :size="13" color="#ff9f1c"><Monitor /></el-icon> 涉及设备（{{ related.devices.length }}）</div>
              <div v-for="(d, i) in related.devices" :key="i" class="rel-item">
                <el-tag size="small" effect="dark" :type="d.status === 'warning' ? 'warning' : 'success'">{{ d.status }}</el-tag>
                <span class="rel-rule">{{ d.name }}</span>
                <span class="rel-time">{{ d.desc }}</span>
              </div>
              <div v-if="!related.devices.length" class="rel-none">路径上无异常设备</div>
            </div>
          </div>
        </PanelBox>
      </div>
    </template>

    <div v-else class="empty-hint fade-slide-up">
      <el-icon :size="44" color="rgba(0,180,216,.4)"><Connection /></el-icon>
      <p>输入五元组，或从「整体画像」页点击 IP / 桑基图连线钻取</p>
      <el-button type="primary" plain :icon="MagicStick" @click="randomFlow">加载一条示例链路</el-button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { Search, MagicStick, Right, Aim, WarningFilled, Lock, Phone, Monitor, Connection } from '@element-plus/icons-vue'
import * as echarts from 'echarts'
import PanelBox from '@/components/PanelBox.vue'
import VChart from '@/components/VChart.vue'
import { api } from '@/api'
import { formatBytes } from '@/mock/utils'
import { COLORS } from '@/theme/echarts-theme'

const route = useRoute()

const form = reactive({
  srcIp: (route.query.srcIp as string) || '',
  dstIp: (route.query.dstIp as string) || '',
  srcPort: (route.query.srcPort as string) || '',
  dstPort: (route.query.dstPort as string) || '',
  protocol: +(route.query.protocol || 6)
})

const loaded = ref(false)
const detail = ref<any>(null)
const interaction = ref<any>(null)
const appInfo = ref<any>(null)
const related = ref<any>(null)
const tsData = ref<any>({ axis: [], up: [], down: [] })
const pktData = ref<any>({ bins: [], up: [], down: [] })
const iatData = ref<[number, number][]>([])
const tcpData = ref<any>({ dist: [], timelineAxis: [], flags: [], timeline: [] })

const loading = reactive({ ts: false, pkt: false, iat: false, tcp: false })

const tuple = () => ({
  srcIp: form.srcIp || '10.12.3.45',
  dstIp: form.dstIp || '203.0.113.88',
  srcPort: +form.srcPort || 51392,
  dstPort: +form.dstPort || 443,
  protocol: form.protocol
})

const dirColor = computed(() => ({ inbound: COLORS.blue, outbound: COLORS.green, internal: COLORS.orange }[detail.value?.direction] ?? COLORS.primary))
const dirLabel = computed(() => ({ inbound: '入站 INBOUND', outbound: '出站 OUTBOUND', internal: '内部 INTERNAL' }[detail.value?.direction] ?? ''))

function fmtDuration(s: number) {
  if (s >= 3600) return (s / 3600).toFixed(1) + ' 小时'
  if (s >= 60) return (s / 60).toFixed(1) + ' 分钟'
  return s + ' 秒'
}

function ratioPct(a: number, b: number) {
  return Math.round((a / (a + b)) * 100)
}

async function loadFlow() {
  loaded.value = true
  const t = tuple()
  loading.ts = loading.pkt = loading.iat = loading.tcp = true
  api.flowDetail(t).then(r => (detail.value = r))
  api.flowInteraction(t).then(r => (interaction.value = r))
  api.flowAppInfo(t).then(r => (appInfo.value = r))
  api.flowRelated(t).then(r => (related.value = r))
  api.flowTimeseries(t).then(r => { tsData.value = r; loading.ts = false })
  api.flowPacketSize(t).then(r => { pktData.value = r; loading.pkt = false })
  api.flowIat(t).then(r => { iatData.value = r; loading.iat = false })
  api.flowTcpFlags(t).then(r => { tcpData.value = r; loading.tcp = false })
}

function randomFlow() {
  const samples = [
    { srcIp: '10.12.3.45', dstIp: '203.0.113.88', srcPort: '51392', dstPort: '443', protocol: 6 },
    { srcIp: '192.168.8.66', dstIp: '45.148.10.19', srcPort: '62311', dstPort: '6667', protocol: 6 },
    { srcIp: '10.34.7.21', dstIp: '10.12.8.53', srcPort: '5060', dstPort: '5060', protocol: 17 }
  ]
  Object.assign(form, samples[Math.floor(Math.random() * samples.length)])
  loadFlow()
}

onMounted(() => {
  if (route.query.srcIp || route.query.dstIp) loadFlow()
})

/* ---------- 图表 options ---------- */
const tsOption = computed(() => ({
  tooltip: { trigger: 'axis', valueFormatter: (v: number) => formatBytes(v) },
  legend: { top: 0, right: 0 },
  grid: { top: 32, left: 8, right: 14, bottom: 26, containLabel: true },
  xAxis: { type: 'category', data: tsData.value.axis, boundaryGap: false },
  yAxis: { type: 'value', axisLabel: { formatter: (v: number) => formatBytes(v) } },
  dataZoom: [{ type: 'inside' }, { type: 'slider', height: 14, bottom: 4 }],
  series: [
    {
      name: '上行 src→dst', type: 'line', smooth: true, symbol: 'none',
      lineStyle: { width: 2, color: '#4d9de0' },
      areaStyle: { color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [{ offset: 0, color: '#4d9de055' }, { offset: 1, color: '#4d9de005' }]) },
      data: tsData.value.up
    },
    {
      name: '下行 dst→src', type: 'line', smooth: true, symbol: 'none',
      lineStyle: { width: 2, color: '#06d6a0' },
      areaStyle: { color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [{ offset: 0, color: '#06d6a055' }, { offset: 1, color: '#06d6a005' }]) },
      data: tsData.value.down
    }
  ]
}))

const pktSizeOption = computed(() => ({
  tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
  legend: { top: 0, right: 0 },
  grid: { top: 32, left: 8, right: 14, bottom: 4, containLabel: true },
  xAxis: { type: 'category', data: pktData.value.bins },
  yAxis: { type: 'value' },
  series: [
    { name: '上行', type: 'bar', stack: 't', barMaxWidth: 30, itemStyle: { color: '#4d9de0' }, data: pktData.value.up },
    {
      name: '下行', type: 'bar', stack: 't', barMaxWidth: 30,
      itemStyle: {
        borderRadius: [4, 4, 0, 0],
        color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [{ offset: 0, color: '#06d6a0' }, { offset: 1, color: '#06d6a033' }])
      },
      data: pktData.value.down
    }
  ]
}))

const iatOption = computed(() => ({
  tooltip: {
    trigger: 'axis',
    formatter: (ps: any[]) => `包序号：${ps[0].value[0]}<br/>IAT：<b>${ps[0].value[1]} ms</b>`
  },
  grid: { top: 20, left: 8, right: 14, bottom: 4, containLabel: true },
  xAxis: { type: 'value', name: '包序号', nameTextStyle: { color: '#8d99ae' } },
  yAxis: { type: 'log', name: 'ms', nameTextStyle: { color: '#8d99ae' } },
  series: [{
    type: 'scatter', symbolSize: 4,
    itemStyle: { color: 'rgba(0, 180, 216, 0.75)', shadowBlur: 4, shadowColor: 'rgba(0,180,216,.5)' },
    data: iatData.value,
    markLine: {
      silent: true, symbol: 'none',
      lineStyle: { color: '#ef476f', type: 'dashed' },
      label: { color: '#ef476f', formatter: '疑似心跳 1000ms', fontSize: 10 },
      data: [{ yAxis: 1000 }]
    }
  }]
}))

const FLAG_COLORS: Record<string, string> = { SYN: '#06d6a0', ACK: '#4d9de0', PSH: '#00b4d8', FIN: '#ff9f1c', RST: '#ef476f', URG: '#9d6bfa' }

const tcpPieOption = computed(() => ({
  tooltip: { trigger: 'item' },
  legend: { orient: 'vertical', right: 6, top: 'middle' },
  series: [{
    type: 'pie', radius: ['42%', '68%'], center: ['36%', '50%'],
    itemStyle: { borderRadius: 6, color: (p: any) => FLAG_COLORS[p.name] },
    label: { show: false },
    emphasis: { scaleSize: 6 },
    data: tcpData.value.dist
  }]
}))

const tcpTimelineOption = computed(() => ({
  tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
  legend: { top: 0, right: 0 },
  grid: { top: 32, left: 8, right: 14, bottom: 4, containLabel: true },
  xAxis: { type: 'category', data: tcpData.value.timelineAxis, axisLabel: { interval: 9 } },
  yAxis: { type: 'value' },
  series: tcpData.value.flags.map((f: string, fi: number) => ({
    name: f, type: 'bar', stack: 'flags', barMaxWidth: 10,
    itemStyle: { color: FLAG_COLORS[f] },
    data: tcpData.value.timeline.map((row: number[]) => row[fi])
  }))
}))
</script>

<style scoped>
.search-bar { display: flex; align-items: center; gap: 6px; padding: 14px 16px; }
.seg :deep(.el-input__wrapper) { background: rgba(0, 180, 216, 0.05); }
.seg.ip { width: 170px; }
.seg.port { width: 90px; }
.seg.proto { width: 90px; }
.sep { color: var(--ni-text-sub); }
.arrow-icon { margin: 0 4px; }

.flow-hero { padding: 20px 26px 16px; }
.hero-flow { display: flex; align-items: center; gap: 18px; }
.endpoint {
  background: rgba(0, 180, 216, 0.07);
  border: 1px solid rgba(0, 180, 216, 0.3);
  border-radius: 8px;
  padding: 8px 18px;
  text-align: center;
}
.ep-ip { font-size: 20px; font-weight: 700; letter-spacing: 1px; color: #dff3fa; }
.ep-port { font-size: 12px; color: var(--ni-primary); }
.flow-arrow { flex: 1; max-width: 380px; text-align: center; }
.arrow-proto { font-size: 11px; color: var(--ni-text-sub); letter-spacing: 1px; margin-bottom: 4px; }
.arrow-line { display: flex; align-items: center; gap: 6px; }
.arrow-track {
  flex: 1; height: 2px; border-radius: 2px;
  background: linear-gradient(90deg, rgba(0,180,216,.15), rgba(0,180,216,.7));
  position: relative; overflow: hidden;
}
.arrow-pulse {
  position: absolute; top: 0; left: 0; height: 100%; width: 30%;
  background: linear-gradient(90deg, transparent, #7fe9ff, transparent);
  animation: pulse-move 1.6s linear infinite;
}
@keyframes pulse-move { from { left: -30%; } to { left: 100%; } }
.arrow-dir { font-size: 10px; letter-spacing: 2px; margin-top: 4px; }
.susp-tag { margin-left: 12px; }

.hero-meta {
  display: flex; gap: 34px; flex-wrap: wrap;
  margin-top: 16px; padding-top: 14px;
  border-top: 1px dashed rgba(141, 153, 174, 0.18);
}
.meta-item { display: flex; flex-direction: column; gap: 3px; }
.m-label { font-size: 11px; color: var(--ni-text-sub); }
.m-value { font-size: 17px; font-weight: 600; }
.m-value.small { font-size: 13px; }

.grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; }
.grid-21 { display: grid; grid-template-columns: 1.7fr 1fr; gap: 14px; }

.inter-stats { padding: 12px 16px; display: flex; flex-direction: column; gap: 10px; }
.is-row { display: flex; justify-content: space-between; font-size: 12px; }
.is-label { color: var(--ni-text-sub); }
.is-value { font-weight: 600; }
.is-value.warn { color: var(--ni-red); }
.ratio-bar { height: 6px; border-radius: 3px; background: rgba(6, 214, 160, 0.35); overflow: hidden; }
.ratio-up { height: 100%; background: linear-gradient(90deg, #4d9de0, #00b4d8); border-radius: 3px; transition: width .6s; }
.oneway-alert {
  margin-top: 4px; font-size: 11px; color: var(--ni-red);
  background: rgba(239, 71, 111, 0.1);
  border: 1px solid rgba(239, 71, 111, 0.3);
  padding: 7px 10px; border-radius: 6px;
  display: flex; align-items: center; gap: 6px;
}

.app-info { padding: 8px 16px 14px; }
.app-field {
  display: flex; justify-content: space-between; gap: 12px;
  padding: 8px 0;
  border-bottom: 1px dashed rgba(141, 153, 174, 0.14);
  font-size: 12px;
}
.app-field:last-child { border-bottom: none; }
.af-label { color: var(--ni-text-sub); white-space: nowrap; }
.af-value { text-align: right; word-break: break-all; }

.related { padding: 8px 16px 14px; }
.rel-section { margin-bottom: 12px; }
.rel-title { font-size: 12px; font-weight: 600; margin-bottom: 6px; display: flex; align-items: center; gap: 6px; }
.rel-item {
  display: flex; align-items: center; gap: 8px;
  font-size: 12px; padding: 5px 8px;
  border-radius: 5px;
  background: rgba(255, 255, 255, 0.02);
  margin-bottom: 4px;
}
.rel-rule { flex: 1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.rel-time { color: var(--ni-text-sub); font-size: 11px; }
.rel-none { font-size: 11px; color: var(--ni-text-sub); opacity: .7; padding: 2px 8px; }

.empty-hint {
  margin-top: 90px;
  display: flex; flex-direction: column; align-items: center; gap: 14px;
  color: var(--ni-text-sub);
}
</style>
