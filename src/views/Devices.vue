<template>
  <div class="page-wrap">
    <!-- D1 状态总览 -->
    <div class="stat-row">
      <StatCard v-for="(c, i) in cards" :key="c.label" v-bind="c" :delay="i * 70" />
    </div>

    <div class="grid-main" style="margin-top: 16px">
      <!-- D4 设备列表 -->
      <PanelBox title="设备列表" height="auto" class="dev-table-panel">
        <template #extra>
          <el-select v-model="typeFilter" placeholder="类型" size="small" clearable style="width: 120px; margin-right: 8px" @change="loadList">
            <el-option v-for="t in typeOptions" :key="t" :label="typeLabel(t)" :value="t" />
          </el-select>
          <el-select v-model="statusFilter" placeholder="状态" size="small" clearable style="width: 100px; margin-right: 8px" @change="loadList">
            <el-option label="在线" value="online" /><el-option label="告警" value="warning" /><el-option label="离线" value="offline" />
          </el-select>
          <el-input v-model="kw" placeholder="设备名 / IP" size="small" clearable :prefix-icon="Search" style="width: 180px" @input="loadList" />
        </template>
        <el-table :data="list" size="small" v-loading="loading.list" @row-click="row => openDetail(row.id)" style="cursor: pointer">
          <el-table-column prop="name" label="设备名" width="110" class-name="num">
            <template #default="{ row }"><span class="dev-name">{{ row.name }}</span></template>
          </el-table-column>
          <el-table-column label="类型" width="110">
            <template #default="{ row }">
              <el-tag size="small" effect="plain">{{ typeLabel(row.type) }}</el-tag>
            </template>
          </el-table-column>
          <el-table-column prop="ip" label="管理 IP" width="120" class-name="num" />
          <el-table-column prop="vendor" label="厂商" width="80" />
          <el-table-column prop="location" label="位置" min-width="130" show-overflow-tooltip />
          <el-table-column label="状态" width="90">
            <template #default="{ row }">
              <span class="status-cell">
                <span class="ni-dot" :style="{ color: statusColor(row.status), background: statusColor(row.status) }"></span>
                {{ statusLabel(row.status) }}
              </span>
            </template>
          </el-table-column>
          <el-table-column label="CPU" width="110">
            <template #default="{ row }">
              <el-progress :percentage="Math.round(row.cpu)" :stroke-width="6" :color="row.cpu > 85 ? '#ef476f' : '#00b4d8'" />
            </template>
          </el-table-column>
          <el-table-column label="内存" width="110">
            <template #default="{ row }">
              <el-progress :percentage="Math.round(row.memory)" :stroke-width="6" :color="row.memory > 85 ? '#ff9f1c' : '#06d6a0'" />
            </template>
          </el-table-column>
          <el-table-column label="带宽 入/出" width="140" align="right">
            <template #default="{ row }">
              <span class="num" style="font-size: 11px">{{ row.bwIn.toFixed(0) }} / {{ row.bwOut.toFixed(0) }} Mbps</span>
            </template>
          </el-table-column>
          <el-table-column prop="lastSeen" label="最后在线" width="160" class-name="num" />
        </el-table>
        <div class="pager">
          <el-pagination background layout="total, prev, pager, next" :total="total" :page-size="12"
            :current-page="page" @current-change="p => { page = p; loadList() }" />
        </div>
      </PanelBox>

      <!-- 右侧栏 -->
      <div class="side-col">
        <PanelBox title="设备类型分布" height="260px">
          <VChart :option="typeOption" :loading="loading.type" height="100%" />
        </PanelBox>
        <PanelBox title="设备流量 Top 10" height="340px" style="margin-top: 14px">
          <VChart :option="topOption" :loading="loading.top" height="100%" />
        </PanelBox>
      </div>
    </div>

    <!-- D5 设备详情抽屉 -->
    <el-drawer v-model="drawer" size="620px" :with-header="false">
      <div v-if="detail" class="dev-detail" v-loading="loading.detail">
        <div class="dd-head">
          <div>
            <div class="dd-name num">{{ detail.name }}</div>
            <div class="dd-sub">{{ typeLabel(detail.type) }} · {{ detail.vendor }} {{ detail.model }}</div>
          </div>
          <el-tag effect="dark" :type="detail.status === 'online' ? 'success' : detail.status === 'warning' ? 'warning' : 'danger'">
            {{ statusLabel(detail.status) }}
          </el-tag>
        </div>
        <div class="dd-grid">
          <div class="dd-item"><span>管理 IP</span><b class="num">{{ detail.ip }}</b></div>
          <div class="dd-item"><span>MAC</span><b class="num">{{ detail.mac }}</b></div>
          <div class="dd-item"><span>位置</span><b>{{ detail.location }}</b></div>
          <div class="dd-item"><span>在线时长</span><b class="num">{{ detail.uptime.toFixed(0) }} h</b></div>
        </div>
        <PanelBox title="资源使用率（近 1 小时）" height="200px" style="margin-top: 14px">
          <VChart :option="resOption" height="100%" />
        </PanelBox>
        <PanelBox title="带宽（近 1 小时）" height="200px" style="margin-top: 14px">
          <VChart :option="bwOption" height="100%" />
        </PanelBox>
        <PanelBox title="关联流量 Top 5" height="auto" style="margin-top: 14px">
          <div class="dd-flows">
            <div v-for="(f, i) in detail.topFlows" :key="i" class="dd-flow">
              <span class="num">{{ f.peer }}</span>
              <el-tag size="small" effect="plain">{{ f.appProtocol }}</el-tag>
              <span class="num" style="margin-left:auto">{{ formatBytes(f.bytes) }}</span>
            </div>
          </div>
        </PanelBox>
      </div>
    </el-drawer>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, reactive, onMounted } from 'vue'
import { Search } from '@element-plus/icons-vue'
import * as echarts from 'echarts'
import PanelBox from '@/components/PanelBox.vue'
import VChart from '@/components/VChart.vue'
import StatCard from '@/components/StatCard.vue'
import { api } from '@/api'
import { formatBytes } from '@/mock/utils'
import { COLORS } from '@/theme/echarts-theme'

const stats = ref<any>(null)
const typeDist = ref<any[]>([])
const topDevs = ref<any[]>([])
const list = ref<any[]>([])
const total = ref(0)
const page = ref(1)
const typeFilter = ref('')
const statusFilter = ref('')
const kw = ref('')
const drawer = ref(false)
const detail = ref<any>(null)

const loading = reactive({ list: false, type: false, top: false, detail: false })

const typeOptions = ['router', 'switch', 'firewall', 'server', 'load_balancer', 'sip_gateway', 'ips']

const cards = computed(() => {
  const s = stats.value
  return [
    { label: '总设备数', value: s?.total ?? 0, icon: 'Monitor', accent: COLORS.primary, footLabel: '纳管设备' },
    { label: '在线', value: s?.online ?? 0, icon: 'CircleCheck', accent: COLORS.green, footLabel: '运行正常' },
    { label: '告警', value: s?.warning ?? 0, icon: 'Warning', accent: COLORS.orange, upIsGood: false, footLabel: '需关注' },
    { label: '离线', value: s?.offline ?? 0, icon: 'CircleClose', accent: COLORS.red, upIsGood: false, footLabel: '失去心跳' },
    { label: '服务器', value: s?.byType?.find((x: any) => x.type === 'server')?.count ?? 0, icon: 'Platform', accent: COLORS.blue, footLabel: '计算节点' },
    { label: '网络设备', value: (s?.byType ?? []).filter((x: any) => ['router', 'switch'].includes(x.type)).reduce((a: number, x: any) => a + x.count, 0), icon: 'Share', accent: COLORS.purple, footLabel: '路由+交换' }
  ]
})

const typeOption = computed(() => ({
  tooltip: { trigger: 'item', formatter: (p: any) => `${typeLabel(p.name)}：${p.value} 台` },
  legend: { bottom: 0, formatter: (n: string) => typeLabel(n) },
  series: [{
    type: 'pie', radius: ['42%', '66%'], center: ['50%', '44%'],
    itemStyle: { borderRadius: 6 },
    label: { show: false },
    data: typeDist.value
  }]
}))

const topOption = computed(() => {
  const sorted = [...topDevs.value].sort((a, b) => a.bw - b.bw)
  return {
    tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' }, valueFormatter: (v: number) => v + ' Mbps' },
    grid: { top: 8, left: 8, right: 30, bottom: 4, containLabel: true },
    xAxis: { type: 'value' },
    yAxis: { type: 'category', data: sorted.map(d => d.name), axisLabel: { fontSize: 10, fontFamily: 'Consolas, "Courier New", monospace', color: '#a9c6d8' } },
    series: [{
      type: 'bar', barMaxWidth: 12,
      data: sorted.map(d => ({
        value: d.bw,
        itemStyle: {
          borderRadius: [0, 4, 4, 0],
          color: new echarts.graphic.LinearGradient(0, 0, 1, 0, [{ offset: 0, color: '#00b4d833' }, { offset: 1, color: '#00b4d8' }])
        }
      }))
    }]
  }
})

const resOption = computed(() => detail.value && {
  tooltip: { trigger: 'axis', valueFormatter: (v: number) => v + ' %' },
  legend: { top: 0, right: 0 },
  grid: { top: 28, left: 8, right: 12, bottom: 4, containLabel: true },
  xAxis: { type: 'category', data: detail.value.resourceAxis, boundaryGap: false, axisLabel: { interval: 14 } },
  yAxis: { type: 'value', max: 100 },
  series: [
    { name: 'CPU', type: 'line', smooth: true, symbol: 'none', lineStyle: { color: COLORS.primary, width: 2 },
      areaStyle: { color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [{ offset: 0, color: '#00b4d844' }, { offset: 1, color: '#00b4d805' }]) },
      data: detail.value.cpuSeries },
    { name: '内存', type: 'line', smooth: true, symbol: 'none', lineStyle: { color: COLORS.orange, width: 2 },
      areaStyle: { color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [{ offset: 0, color: '#ff9f1c44' }, { offset: 1, color: '#ff9f1c05' }]) },
      data: detail.value.memSeries }
  ]
})

const bwOption = computed(() => detail.value && {
  tooltip: { trigger: 'axis', valueFormatter: (v: number) => v + ' Mbps' },
  legend: { top: 0, right: 0 },
  grid: { top: 28, left: 8, right: 12, bottom: 4, containLabel: true },
  xAxis: { type: 'category', data: detail.value.resourceAxis, boundaryGap: false, axisLabel: { interval: 14 } },
  yAxis: { type: 'value' },
  series: [
    { name: '入向', type: 'line', smooth: true, symbol: 'none', lineStyle: { color: COLORS.blue, width: 2 },
      areaStyle: { color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [{ offset: 0, color: '#4d9de044' }, { offset: 1, color: '#4d9de005' }]) },
      data: detail.value.bwInSeries },
    { name: '出向', type: 'line', smooth: true, symbol: 'none', lineStyle: { color: COLORS.green, width: 2 },
      areaStyle: { color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [{ offset: 0, color: '#06d6a044' }, { offset: 1, color: '#06d6a005' }]) },
      data: detail.value.bwOutSeries }
  ]
})

function typeLabel(t: string) {
  return ({ router: '路由器', switch: '交换机', firewall: '防火墙', server: '服务器', load_balancer: '负载均衡', sip_gateway: 'SIP 网关', ips: 'IPS' } as Record<string, string>)[t] ?? t
}
function statusLabel(s: string) { return { online: '在线', warning: '告警', offline: '离线' }[s] ?? s }
function statusColor(s: string) { return { online: COLORS.green, warning: COLORS.orange, offline: COLORS.red }[s] ?? COLORS.gray }

async function loadList() {
  loading.list = true
  const r = await api.devList(page.value, 12, typeFilter.value, statusFilter.value, kw.value)
  list.value = r.list
  total.value = r.total
  loading.list = false
}

async function openDetail(id: number) {
  drawer.value = true
  loading.detail = true
  detail.value = await api.devDetail(id)
  loading.detail = false
}

onMounted(async () => {
  loading.type = loading.top = true
  api.devStats().then(r => (stats.value = r))
  api.devTypeDist().then(r => { typeDist.value = r; loading.type = false })
  api.devTopTraffic(10).then(r => { topDevs.value = r; loading.top = false })
  loadList()
})
</script>

<style scoped>
.stat-row { display: grid; grid-template-columns: repeat(6, 1fr); gap: 14px; }
.grid-main { display: grid; grid-template-columns: 1fr 340px; gap: 14px; align-items: start; }
.side-col { display: flex; flex-direction: column; }
.pager { display: flex; justify-content: flex-end; padding: 10px 4px 4px; }
.dev-name { font-weight: 600; color: #c9e7f2; }
.status-cell { display: inline-flex; align-items: center; gap: 6px; font-size: 12px; }

.dev-detail { padding: 4px 2px; }
.dd-head { display: flex; justify-content: space-between; align-items: flex-start; }
.dd-name { font-size: 22px; font-weight: 700; letter-spacing: 1px; }
.dd-sub { color: var(--ni-text-sub); font-size: 12px; margin-top: 4px; }
.dd-grid {
  display: grid; grid-template-columns: 1fr 1fr; gap: 10px;
  margin-top: 16px;
}
.dd-item {
  background: rgba(0, 180, 216, 0.05);
  border: 1px solid rgba(0, 180, 216, 0.14);
  border-radius: 8px;
  padding: 10px 14px;
  display: flex; flex-direction: column; gap: 4px;
  font-size: 12px;
}
.dd-item span { color: var(--ni-text-sub); font-size: 11px; }
.dd-flows { padding: 6px 12px 12px; }
.dd-flow {
  display: flex; align-items: center; gap: 10px;
  padding: 8px 4px; font-size: 12px;
  border-bottom: 1px dashed rgba(141, 153, 174, 0.14);
}
.dd-flow:last-child { border-bottom: none; }
@media (max-width: 1500px) { .stat-row { grid-template-columns: repeat(3, 1fr); } }
</style>
