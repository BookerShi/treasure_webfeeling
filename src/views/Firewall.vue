<template>
  <div class="page-wrap">
    <!-- C1 统计卡片 -->
    <div class="stat-row">
      <StatCard v-for="(c, i) in cards" :key="c.label" v-bind="c" :delay="i * 70" />
    </div>

    <!-- C2 图表 -->
    <div class="grid-2" style="margin-top: 16px">
      <PanelBox title="动作分布趋势" subtitle="allow / deny / drop / reject 分层" height="300px">
        <VChart :option="trendOption" :loading="loading.trend" height="100%" />
      </PanelBox>
      <PanelBox title="命中规则 Top" height="300px">
        <VChart :option="rulesOption" :loading="loading.rules" height="100%" />
      </PanelBox>
    </div>
    <div class="grid-3" style="margin-top: 16px">
      <PanelBox title="拦截源 IP Top 10" height="290px">
        <VChart :option="srcOption" :loading="loading.src" height="100%" />
      </PanelBox>
      <PanelBox title="被拦截目的 IP Top 10" height="290px">
        <VChart :option="dstOption" :loading="loading.dst" height="100%" />
      </PanelBox>
      <PanelBox title="防火墙设备分布" height="290px">
        <VChart :option="devOption" :loading="loading.dev" height="100%" />
      </PanelBox>
    </div>

    <!-- C3 规则列表 -->
    <div style="margin-top: 16px">
      <PanelBox title="规则命中列表" height="auto">
        <template #extra>
          <el-input v-model="ruleKw" placeholder="规则 ID / 名称搜索" size="small" clearable :prefix-icon="Search"
            style="width: 220px" @input="loadRules" />
        </template>
        <el-table :data="rules" size="small" v-loading="loading.ruleTable">
          <el-table-column prop="ruleId" label="规则 ID" width="130" class-name="num" />
          <el-table-column prop="ruleName" label="规则名称" min-width="200" />
          <el-table-column prop="hits" label="命中次数" width="110" align="right" sortable class-name="num" />
          <el-table-column prop="allows" label="放行" width="100" align="right" class-name="num" />
          <el-table-column prop="blocks" label="拦截" width="100" align="right" class-name="num" />
          <el-table-column label="拦截率" width="150">
            <template #default="{ row }">
              <el-progress :percentage="Math.round(row.blocks / row.hits * 100)" :stroke-width="8"
                :color="row.blocks / row.hits > 0.5 ? '#ef476f' : '#06d6a0'" />
            </template>
          </el-table-column>
          <el-table-column prop="lastHit" label="最后命中" width="160" class-name="num" />
        </el-table>
      </PanelBox>
    </div>

    <!-- C4 日志明细 -->
    <div style="margin-top: 16px">
      <PanelBox title="拦截日志明细" subtitle="实时刷新" height="auto">
        <template #extra>
          <div class="mini-tabs">
            <button v-for="a in ['all', 'deny', 'drop', 'reject', 'allow']" :key="a" class="mini-tab"
              :class="{ on: actionFilter === a }" @click="actionFilter = a; loadLogs()">{{ a }}</button>
          </div>
        </template>
        <el-table :data="logs" size="small" v-loading="loading.logTable">
          <el-table-column prop="time" label="时间" width="170" class-name="num" />
          <el-table-column label="动作" width="90">
            <template #default="{ row }">
              <el-tag size="small" effect="dark" :type="actionType(row.action)">{{ row.action }}</el-tag>
            </template>
          </el-table-column>
          <el-table-column label="源" min-width="170">
            <template #default="{ row }"><span class="num">{{ row.srcIp }}:{{ row.srcPort }}</span></template>
          </el-table-column>
          <el-table-column label="目的" min-width="170">
            <template #default="{ row }"><span class="num">{{ row.dstIp }}:{{ row.dstPort }}</span></template>
          </el-table-column>
          <el-table-column prop="protocol" label="协议" width="70" />
          <el-table-column prop="rule" label="命中规则" min-width="180" show-overflow-tooltip />
          <el-table-column prop="device" label="设备" width="130" class-name="num" />
          <el-table-column prop="iface" label="接口" width="130" class-name="num" />
        </el-table>
        <div class="pager">
          <el-pagination background layout="total, prev, pager, next" :total="logTotal"
            :page-size="15" :current-page="logPage" @current-change="p => { logPage = p; loadLogs() }" />
        </div>
      </PanelBox>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, reactive, watch, onMounted } from 'vue'
import { Search } from '@element-plus/icons-vue'
import * as echarts from 'echarts'
import PanelBox from '@/components/PanelBox.vue'
import VChart from '@/components/VChart.vue'
import StatCard from '@/components/StatCard.vue'
import { api } from '@/api'
import { useTimeRangeStore } from '@/stores/timeRange'
import { COLORS } from '@/theme/echarts-theme'

const store = useTimeRangeStore()

const stats = ref<any>(null)
const trend = ref<any>({ axis: [], series: [] })
const topRules = ref<any[]>([])
const blockedSrc = ref<any[]>([])
const blockedDst = ref<any[]>([])
const fwDevs = ref<any[]>([])
const rules = ref<any[]>([])
const logs = ref<any[]>([])
const ruleKw = ref('')
const actionFilter = ref('all')
const logPage = ref(1)
const logTotal = ref(0)

const loading = reactive({ trend: false, rules: false, src: false, dst: false, dev: false, ruleTable: false, logTable: false })

const cards = computed(() => {
  const s = stats.value
  return [
    { label: '总规则数', value: s?.totalRules ?? 0, icon: 'Document', accent: COLORS.primary, footLabel: '已加载策略' },
    { label: '总拦截数', value: s?.blocked ?? 0, trend: 12.4, icon: 'Lock', accent: COLORS.red, upIsGood: false },
    { label: '总放行数', value: s?.allowed ?? 0, trend: 3.1, icon: 'CircleCheck', accent: COLORS.green },
    { label: '拦截率', value: s?.blockRate ?? 0, icon: 'PieChart', accent: COLORS.orange, upIsGood: false, format: (v: number) => v.toFixed(1), unit: '%' },
    { label: '活跃规则', value: s?.activeRules ?? 0, icon: 'Lightning', accent: COLORS.purple, footLabel: '近 1 小时命中' },
    { label: '拦截源 IP 数', value: s?.blockedSrcIps ?? 0, trend: -5.2, icon: 'Position', accent: COLORS.blue, upIsGood: false }
  ]
})

const ACTION_COLORS: Record<string, string> = { allow: COLORS.green, deny: COLORS.orange, drop: COLORS.red, reject: COLORS.purple }

const trendOption = computed(() => ({
  tooltip: { trigger: 'axis' },
  legend: { top: 0, right: 0 },
  grid: { top: 32, left: 8, right: 14, bottom: 26, containLabel: true },
  xAxis: { type: 'category', data: trend.value.axis, boundaryGap: false },
  yAxis: { type: 'value' },
  dataZoom: [{ type: 'inside' }, { type: 'slider', height: 14, bottom: 4 }],
  series: trend.value.series.map((s: any) => ({
    name: s.name, type: 'line', stack: 'a', smooth: true, symbol: 'none',
    lineStyle: { width: 1.5, color: ACTION_COLORS[s.name] },
    areaStyle: {
      color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
        { offset: 0, color: (ACTION_COLORS[s.name] ?? '#00b4d8') + '50' },
        { offset: 1, color: (ACTION_COLORS[s.name] ?? '#00b4d8') + '06' }
      ])
    },
    data: s.data
  }))
}))

function hBar(list: any[], nameKey: string, valKey: string, color: string) {
  const sorted = [...list].sort((a, b) => a[valKey] - b[valKey])
  return {
    tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
    grid: { top: 8, left: 8, right: 30, bottom: 4, containLabel: true },
    xAxis: { type: 'value' },
    yAxis: { type: 'category', data: sorted.map(d => d[nameKey]), axisLabel: { fontSize: 10, fontFamily: 'Consolas, "Courier New", monospace', color: '#a9c6d8' } },
    series: [{
      type: 'bar', barMaxWidth: 12,
      data: sorted.map(d => ({
        value: d[valKey],
        itemStyle: {
          borderRadius: [0, 4, 4, 0],
          color: new echarts.graphic.LinearGradient(0, 0, 1, 0, [{ offset: 0, color: color + '44' }, { offset: 1, color }])
        }
      }))
    }]
  }
}

const rulesOption = computed(() => hBar(topRules.value, 'ruleName', 'hits', COLORS.orange))
const srcOption = computed(() => hBar(blockedSrc.value, 'ip', 'count', COLORS.red))
const dstOption = computed(() => hBar(blockedDst.value, 'ip', 'count', COLORS.purple))

const devOption = computed(() => ({
  tooltip: { trigger: 'item' },
  legend: { bottom: 0 },
  series: [{
    type: 'pie', radius: ['45%', '68%'], center: ['50%', '44%'],
    itemStyle: { borderRadius: 6 },
    label: { show: false },
    data: fwDevs.value
  }]
}))

function actionType(a: string) {
  return { allow: 'success', deny: 'warning', drop: 'danger', reject: 'danger' }[a] ?? 'info'
}

async function loadAll() {
  const m = store.rangeMinutes
  loading.trend = loading.rules = loading.src = loading.dst = loading.dev = true
  api.fwStats(m).then(r => (stats.value = r))
  api.fwActionTrend(m).then(r => { trend.value = r; loading.trend = false })
  api.fwTopRules(m, 10).then(r => { topRules.value = r; loading.rules = false })
  api.fwBlockedIps(m, 10, 'src').then(r => { blockedSrc.value = r; loading.src = false })
  api.fwBlockedIps(m, 10, 'dst').then(r => { blockedDst.value = r; loading.dst = false })
  api.fwDeviceDist(m).then(r => { fwDevs.value = r; loading.dev = false })
}

async function loadRules() {
  loading.ruleTable = true
  const r = await api.fwRules(1, 50, ruleKw.value)
  rules.value = r.list
  loading.ruleTable = false
}

async function loadLogs() {
  loading.logTable = true
  const r = await api.fwLogs(logPage.value, 15, actionFilter.value)
  logs.value = r.list
  logTotal.value = r.total
  loading.logTable = false
}

onMounted(() => { loadAll(); loadRules(); loadLogs() })
watch(() => store.refreshTick, loadAll)
</script>

<style scoped>
.stat-row { display: grid; grid-template-columns: repeat(6, 1fr); gap: 14px; }
.grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; }
.grid-3 { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 14px; }
.pager { display: flex; justify-content: flex-end; padding: 10px 4px 4px; }
.mini-tabs { display: inline-flex; background: rgba(0, 180, 216, 0.07); border-radius: 5px; padding: 2px; }
.mini-tab {
  border: none; background: transparent; cursor: pointer;
  color: var(--ni-text-sub); font-size: 11px; padding: 3px 10px;
  border-radius: 4px; transition: all .2s; font-family: var(--ni-font);
}
.mini-tab.on { background: rgba(0, 180, 216, 0.85); color: #fff; }
@media (max-width: 1500px) { .stat-row { grid-template-columns: repeat(3, 1fr); } }
</style>
