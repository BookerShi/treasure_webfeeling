<template>
  <div class="page-wrap">
    <!-- E1 统计卡片 -->
    <div class="stat-row">
      <StatCard v-for="(c, i) in cards" :key="c.label" v-bind="c" :delay="i * 70" />
    </div>

    <!-- E4 异常检测 -->
    <div style="margin-top: 16px">
      <PanelBox title="异常呼叫检测" subtitle="规则引擎实时告警" height="auto">
        <div class="anomaly-list">
          <div v-for="(a, i) in anomalies" :key="i" class="anomaly-item" :class="a.level">
            <span class="a-level" :style="{ background: levelColor(a.level) + '22', color: levelColor(a.level) }">
              {{ levelLabel(a.level) }}
            </span>
            <span class="a-type">{{ a.type }}</span>
            <span class="a-desc">{{ a.desc }}</span>
            <span class="a-ip num">{{ a.ip }}</span>
            <span class="a-time">{{ a.time }}</span>
          </div>
        </div>
      </PanelBox>
    </div>

    <!-- E2 图表 -->
    <div class="grid-2" style="margin-top: 16px">
      <PanelBox title="通话趋势" subtitle="按呼叫状态分层" height="290px">
        <VChart :option="trendOption" :loading="loading.trend" height="100%" />
      </PanelBox>
      <PanelBox title="通话时长分布" height="290px">
        <VChart :option="durationOption" :loading="loading.dur" height="100%" />
      </PanelBox>
    </div>
    <div class="grid-3" style="margin-top: 16px">
      <PanelBox title="SIP 方法分布" height="270px">
        <VChart :option="methodOption" :loading="loading.method" height="100%" />
      </PanelBox>
      <PanelBox title="主叫号码 Top 10" height="270px">
        <VChart :option="callerOption" :loading="loading.caller" height="100%" />
      </PanelBox>
      <PanelBox title="挂断原因分布" height="270px">
        <VChart :option="reasonOption" :loading="loading.reason" height="100%" />
      </PanelBox>
    </div>

    <!-- E3 通话列表 -->
    <div style="margin-top: 16px">
      <PanelBox title="通话记录" height="auto">
        <template #extra>
          <el-select v-model="methodFilter" placeholder="方法" size="small" clearable style="width: 110px; margin-right: 8px" @change="loadCalls">
            <el-option v-for="m in ['INVITE', 'REGISTER', 'BYE', 'OPTIONS']" :key="m" :label="m" :value="m" />
          </el-select>
          <el-select v-model="statusFilter" placeholder="状态" size="small" clearable style="width: 110px" @change="loadCalls">
            <el-option label="成功" value="success" /><el-option label="失败" value="failed" />
            <el-option label="未应答" value="no_answer" /><el-option label="进行中" value="ongoing" />
          </el-select>
        </template>
        <el-table :data="calls" size="small" v-loading="loading.calls" @row-click="row => openCall(row.callId)" style="cursor: pointer">
          <el-table-column prop="time" label="时间" width="165" class-name="num" />
          <el-table-column prop="callId" label="Call-ID" min-width="180" class-name="num" show-overflow-tooltip />
          <el-table-column label="主叫 → 被叫" width="200">
            <template #default="{ row }">
              <span class="num">{{ row.from }}</span>
              <el-icon :size="11" color="#00b4d8" style="margin: 0 6px"><Right /></el-icon>
              <span class="num">{{ row.to }}</span>
            </template>
          </el-table-column>
          <el-table-column prop="method" label="方法" width="90">
            <template #default="{ row }"><el-tag size="small" effect="plain">{{ row.method }}</el-tag></template>
          </el-table-column>
          <el-table-column label="状态" width="90">
            <template #default="{ row }">
              <el-tag size="small" effect="dark" :type="callStatusType(row.status)">{{ callStatusLabel(row.status) }}</el-tag>
            </template>
          </el-table-column>
          <el-table-column prop="setupTime" label="建立耗时" width="90" align="right">
            <template #default="{ row }"><span class="num">{{ row.setupTime }}s</span></template>
          </el-table-column>
          <el-table-column label="通话时长" width="90" align="right">
            <template #default="{ row }"><span class="num">{{ fmtDur(row.duration) }}</span></template>
          </el-table-column>
          <el-table-column prop="ua" label="User-Agent" min-width="170" show-overflow-tooltip />
        </el-table>
        <div class="pager">
          <el-pagination background layout="total, prev, pager, next" :total="callTotal" :page-size="15"
            :current-page="callPage" @current-change="p => { callPage = p; loadCalls() }" />
        </div>
      </PanelBox>
    </div>

    <!-- E5 通话详情 -->
    <el-dialog v-model="callDlg" title="通话详情" width="680px">
      <div v-if="callDetail" class="call-detail">
        <div class="cd-head">
          <div class="cd-party">
            <div class="cd-num num">{{ callDetail.from }}</div>
            <div class="cd-ip num">{{ callDetail.fromIp }}</div>
          </div>
          <div class="cd-mid">
            <el-icon :size="18" color="#06d6a0"><PhoneFilled /></el-icon>
            <div class="cd-dur num">{{ fmtDur(callDetail.duration) }}</div>
          </div>
          <div class="cd-party">
            <div class="cd-num num">{{ callDetail.to }}</div>
            <div class="cd-ip num">{{ callDetail.toIp }}</div>
          </div>
        </div>
        <div class="cd-meta">
          <span>Call-ID：<b class="num">{{ callDetail.callId }}</b></span>
          <span>编码：<b>{{ callDetail.codec }}</b></span>
          <span>RTP：<b class="num">{{ callDetail.rtpIp }}</b></span>
          <span>UA：<b>{{ callDetail.ua }}</b></span>
        </div>
        <div class="cd-timeline">
          <div v-for="(s, i) in callDetail.signaling" :key="i" class="cd-step">
            <div class="cd-time num">{{ s.time }}</div>
            <div class="cd-msg" :class="{ ok: s.code === '200', ring: s.code === '180' }">{{ s.msg }}</div>
            <div class="cd-dir">{{ s.dir }}</div>
          </div>
        </div>
      </div>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, reactive, watch, onMounted } from 'vue'
import { Right, PhoneFilled } from '@element-plus/icons-vue'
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
const durDist = ref<any>({ bins: [], values: [] })
const methodDist = ref<any[]>([])
const callers = ref<any[]>([])
const reasons = ref<any[]>([])
const anomalies = ref<any[]>([])
const calls = ref<any[]>([])
const callTotal = ref(0)
const callPage = ref(1)
const methodFilter = ref('')
const statusFilter = ref('')
const callDlg = ref(false)
const callDetail = ref<any>(null)

const loading = reactive({ trend: false, dur: false, method: false, caller: false, reason: false, calls: false })

const cards = computed(() => {
  const s = stats.value
  return [
    { label: '总通话数', value: s?.total ?? 0, trend: 4.6, icon: 'Phone', accent: COLORS.primary },
    { label: '成通数', value: s?.success ?? 0, trend: 3.8, icon: 'CircleCheck', accent: COLORS.green },
    { label: '接通率', value: s?.rate ?? 0, icon: 'PieChart', accent: COLORS.blue, format: (v: number) => v.toFixed(1), unit: '%' },
    { label: '平均通话时长', value: s?.avgDuration ?? 0, icon: 'AlarmClock', accent: COLORS.purple, format: (v: number) => fmtDur(v), footLabel: '成通呼叫' },
    { label: '注册数', value: s?.registers ?? 0, icon: 'Postcard', accent: COLORS.orange, footLabel: 'REGISTER' },
    { label: '异常通话', value: s?.abnormal ?? 0, trend: 18.2, icon: 'Warning', accent: COLORS.red, upIsGood: false }
  ]
})

const STATUS_COLORS: Record<string, string> = { success: COLORS.green, failed: COLORS.red, no_answer: COLORS.orange }

const trendOption = computed(() => ({
  tooltip: { trigger: 'axis' },
  legend: { top: 0, right: 0 },
  grid: { top: 32, left: 8, right: 14, bottom: 26, containLabel: true },
  xAxis: { type: 'category', data: trend.value.axis, boundaryGap: false },
  yAxis: { type: 'value' },
  dataZoom: [{ type: 'inside' }, { type: 'slider', height: 14, bottom: 4 }],
  series: trend.value.series.map((s: any) => ({
    name: s.name, type: 'line', stack: 'c', smooth: true, symbol: 'none',
    lineStyle: { width: 1.5, color: STATUS_COLORS[s.name] },
    areaStyle: {
      color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
        { offset: 0, color: (STATUS_COLORS[s.name] ?? '#00b4d8') + '50' },
        { offset: 1, color: (STATUS_COLORS[s.name] ?? '#00b4d8') + '06' }
      ])
    },
    data: s.data
  }))
}))

const durationOption = computed(() => ({
  tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
  grid: { top: 20, left: 8, right: 14, bottom: 4, containLabel: true },
  xAxis: { type: 'category', data: durDist.value.bins },
  yAxis: { type: 'value' },
  series: [{
    type: 'bar', barMaxWidth: 34,
    data: durDist.value.values.map((v: number, i: number) => ({
      value: v,
      itemStyle: {
        borderRadius: [5, 5, 0, 0],
        color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
          { offset: 0, color: ['#06d6a0', '#00b4d8', '#4d9de0', '#9d6bfa', '#ff9f1c', '#ef476f'][i] },
          { offset: 1, color: '#00b4d811' }
        ])
      }
    }))
  }]
}))

const methodOption = computed(() => ({
  tooltip: { trigger: 'item' },
  legend: { bottom: 0 },
  series: [{
    type: 'pie', radius: ['45%', '68%'], center: ['50%', '44%'],
    itemStyle: { borderRadius: 6 },
    label: { show: false },
    data: methodDist.value
  }]
}))

function hBar(list: any[], key: string, val: string, color: string) {
  const sorted = [...list].sort((a, b) => a[val] - b[val])
  return {
    tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
    grid: { top: 8, left: 8, right: 30, bottom: 4, containLabel: true },
    xAxis: { type: 'value' },
    yAxis: { type: 'category', data: sorted.map(d => d[key]), axisLabel: { fontSize: 10, fontFamily: 'Consolas, "Courier New", monospace', color: '#a9c6d8' } },
    series: [{
      type: 'bar', barMaxWidth: 11,
      data: sorted.map(d => ({
        value: d[val],
        itemStyle: { borderRadius: [0, 4, 4, 0], color: new echarts.graphic.LinearGradient(0, 0, 1, 0, [{ offset: 0, color: color + '44' }, { offset: 1, color }]) }
      }))
    }]
  }
}

const callerOption = computed(() => hBar(callers.value, 'number', 'count', COLORS.green))
const reasonOption = computed(() => hBar(reasons.value.slice(0, 8), 'reason', 'count', COLORS.orange))

function levelColor(l: string) { return { high: COLORS.red, medium: COLORS.orange, low: COLORS.primary }[l] ?? COLORS.gray }
function levelLabel(l: string) { return { high: '高危', medium: '中危', low: '低危' }[l] ?? l }
function callStatusType(s: string) { return { success: 'success', failed: 'danger', no_answer: 'warning', ongoing: 'primary' }[s] ?? 'info' }
function callStatusLabel(s: string) { return { success: '成功', failed: '失败', no_answer: '未应答', ongoing: '进行中' }[s] ?? s }
function fmtDur(s: number) {
  if (!s) return '0s'
  if (s >= 3600) return (s / 3600).toFixed(1) + 'h'
  if (s >= 60) return Math.floor(s / 60) + 'm' + (s % 60) + 's'
  return s + 's'
}

async function loadCalls() {
  loading.calls = true
  const r = await api.sipCalls(callPage.value, 15, methodFilter.value, statusFilter.value)
  calls.value = r.list
  callTotal.value = r.total
  loading.calls = false
}

async function openCall(callId: string) {
  callDetail.value = await api.sipCallDetail(callId)
  callDlg.value = true
}

async function loadAll() {
  const m = store.rangeMinutes
  loading.trend = loading.dur = loading.method = loading.caller = loading.reason = true
  api.sipStats(m).then(r => (stats.value = r))
  api.sipTrend(m).then(r => { trend.value = r; loading.trend = false })
  api.sipDurationDist(m).then(r => { durDist.value = r; loading.dur = false })
  api.sipMethodDist(m).then(r => { methodDist.value = r; loading.method = false })
  api.sipTopNumbers(m, 10, 'caller').then(r => { callers.value = r; loading.caller = false })
  api.sipReasonDist(m).then(r => { reasons.value = r; loading.reason = false })
  api.sipAnomalies().then(r => (anomalies.value = r))
}

onMounted(() => { loadAll(); loadCalls() })
watch(() => store.refreshTick, loadAll)
</script>

<style scoped>
.stat-row { display: grid; grid-template-columns: repeat(6, 1fr); gap: 14px; }
.grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; }
.grid-3 { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 14px; }
.pager { display: flex; justify-content: flex-end; padding: 10px 4px 4px; }

.anomaly-list { padding: 6px 12px 12px; }
.anomaly-item {
  display: flex; align-items: center; gap: 12px;
  padding: 9px 12px; border-radius: 6px; margin-bottom: 6px;
  background: rgba(255, 255, 255, 0.02);
  font-size: 12px;
}
.anomaly-item.high { border-left: 3px solid var(--ni-red); }
.anomaly-item.medium { border-left: 3px solid var(--ni-orange); }
.anomaly-item.low { border-left: 3px solid var(--ni-primary); }
.a-level { font-size: 11px; padding: 2px 8px; border-radius: 4px; font-weight: 600; white-space: nowrap; }
.a-type { font-weight: 600; white-space: nowrap; }
.a-desc { color: var(--ni-text-sub); flex: 1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.a-ip { color: var(--ni-primary); white-space: nowrap; }
.a-time { color: var(--ni-text-sub); font-size: 11px; white-space: nowrap; }

.call-detail { padding: 0 6px; }
.cd-head { display: flex; align-items: center; justify-content: space-around; padding: 10px 0 16px; }
.cd-party { text-align: center; }
.cd-num { font-size: 22px; font-weight: 700; }
.cd-ip { font-size: 12px; color: var(--ni-text-sub); margin-top: 3px; }
.cd-mid { text-align: center; }
.cd-dur { font-size: 15px; color: var(--ni-green); margin-top: 4px; font-weight: 600; }
.cd-meta {
  display: flex; flex-wrap: wrap; gap: 8px 22px;
  font-size: 12px; color: var(--ni-text-sub);
  padding: 10px 14px;
  background: rgba(0, 180, 216, 0.05);
  border-radius: 8px;
}
.cd-meta b { color: var(--ni-text); font-weight: 500; }
.cd-timeline { margin-top: 16px; }
.cd-step {
  display: grid; grid-template-columns: 110px 130px 1fr; gap: 10px;
  padding: 7px 10px; font-size: 12px;
  border-left: 2px solid rgba(0, 180, 216, 0.3);
  margin-left: 56px;
  position: relative;
}
.cd-step::before {
  content: ''; position: absolute; left: -5px; top: 12px;
  width: 8px; height: 8px; border-radius: 50%;
  background: var(--ni-primary);
  box-shadow: 0 0 8px rgba(0, 180, 216, 0.7);
}
.cd-time { color: var(--ni-text-sub); }
.cd-msg { font-weight: 600; }
.cd-msg.ok { color: var(--ni-green); }
.cd-msg.ring { color: var(--ni-orange); }
.cd-dir { color: var(--ni-text-sub); }
@media (max-width: 1500px) { .stat-row { grid-template-columns: repeat(3, 1fr); } }
</style>
