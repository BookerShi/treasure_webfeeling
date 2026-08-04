<template>
  <div ref="el" class="v-chart" :style="{ height }">
    <div v-if="loading" class="chart-loading">
      <div class="ring"></div>
    </div>
    <div v-if="empty && !loading" class="chart-empty">暂无数据</div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onBeforeUnmount, watch, shallowRef } from 'vue'
import * as echarts from 'echarts'
import { NI_THEME } from '@/theme/echarts-theme'

const props = withDefaults(defineProps<{
  option: Record<string, any>
  height?: string
  loading?: boolean
  empty?: boolean
}>(), { height: '100%', loading: false, empty: false })

const emit = defineEmits<{ (e: 'click', params: any): void }>()

const el = ref<HTMLDivElement>()
const chart = shallowRef<echarts.ECharts | null>(null)
let ro: ResizeObserver | null = null

function render() {
  if (!chart.value) return
  try {
    chart.value.setOption(props.option, { notMerge: true })
  } catch (e) {
    console.error('[VChart setOption error]', e)
  }
}

onMounted(() => {
  chart.value = echarts.init(el.value!, NI_THEME, { renderer: 'canvas' })
  ;(el.value as any)._niChart = chart.value // 调试钩子
  chart.value.on('click', (p: any) => emit('click', p))
  render()
  ro = new ResizeObserver(() => chart.value?.resize())
  ro.observe(el.value!)
})

watch(() => props.option, render)

onBeforeUnmount(() => {
  ro?.disconnect()
  chart.value?.dispose()
})
</script>

<style scoped>
.v-chart { width: 100%; position: relative; }
.chart-loading {
  position: absolute; inset: 0; z-index: 5;
  display: flex; align-items: center; justify-content: center;
  background: rgba(8, 17, 32, 0.35);
}
.chart-loading .ring {
  width: 30px; height: 30px; border-radius: 50%;
  border: 3px solid rgba(0, 180, 216, 0.15); border-top-color: #00b4d8;
  animation: spin 0.9s linear infinite;
}
@keyframes spin { to { transform: rotate(360deg); } }
</style>
