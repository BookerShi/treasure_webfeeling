<template>
  <div class="stat-card ni-panel fade-slide-up" :style="{ animationDelay: delay + 'ms' }">
    <i class="ni-corner tl"></i><i class="ni-corner tr"></i>
    <i class="ni-corner bl"></i><i class="ni-corner br"></i>
    <div class="scan-bar"></div>
    <div class="stat-head">
      <span class="stat-label">{{ label }}</span>
      <span class="stat-icon" :style="{ color: accent, background: accentSoft }">
        <el-icon :size="16"><component :is="icon" /></el-icon>
      </span>
    </div>
    <div class="stat-value num">{{ display }}<span v-if="unit" class="unit">{{ unit }}</span></div>
    <div class="stat-foot">
      <span class="trend" :class="trendClass">
        <el-icon v-if="trend !== 0" :size="11">
          <CaretTop v-if="trend > 0" /><CaretBottom v-else />
        </el-icon>
        {{ trend === 0 ? '持平' : Math.abs(trend) + '%' }}
      </span>
      <span class="trend-label">{{ footLabel }}</span>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted } from 'vue'
import { CaretTop, CaretBottom } from '@element-plus/icons-vue'

const props = withDefaults(defineProps<{
  label: string
  value: number
  format?: (v: number) => string
  unit?: string
  trend?: number
  /** upIsGood=true 涨为绿色；false 涨为红色（如拦截数） */
  upIsGood?: boolean
  icon?: string
  accent?: string
  footLabel?: string
  delay?: number
}>(), {
  trend: 0, upIsGood: true, icon: 'DataLine', accent: '#00b4d8',
  footLabel: '环比上一时段', delay: 0, unit: ''
})

const display = ref('0')
const accentSoft = computed(() => props.accent + '1f')

const trendClass = computed(() => {
  if (props.trend === 0) return 'flat'
  const good = props.trend > 0 === props.upIsGood
  return good ? 'good' : 'bad'
})

function fmt(v: number): string {
  if (props.format) return props.format(v)
  return Math.round(v).toLocaleString('en-US')
}

let raf = 0
function animate(to: number) {
  cancelAnimationFrame(raf)
  const from = 0
  const start = performance.now()
  const dur = 900
  const step = (now: number) => {
    const p = Math.min(1, (now - start) / dur)
    const eased = 1 - Math.pow(1 - p, 3)
    display.value = fmt(from + (to - from) * eased)
    if (p < 1) raf = requestAnimationFrame(step)
  }
  raf = requestAnimationFrame(step)
}

onMounted(() => animate(props.value))
watch(() => props.value, v => animate(v))
</script>

<style scoped>
.stat-card {
  padding: 14px 16px 12px;
  overflow: hidden;
  cursor: default;
}
.scan-bar {
  position: absolute; top: 0; left: 0; height: 2px; width: 45%;
  background: linear-gradient(90deg, transparent, v-bind(accent), transparent);
  animation: scanline 3.2s ease-in-out infinite;
  opacity: .5;
}
.stat-head {
  display: flex; justify-content: space-between; align-items: center;
  margin-bottom: 6px;
}
.stat-label { font-size: 12px; color: var(--ni-text-sub); letter-spacing: 1px; }
.stat-icon {
  width: 30px; height: 30px; border-radius: 8px;
  display: flex; align-items: center; justify-content: center;
}
.unit { font-size: 14px; margin-left: 4px; -webkit-text-fill-color: #9fd8ea; }
.stat-foot {
  display: flex; align-items: center; gap: 6px; margin-top: 6px;
  font-size: 11px;
}
.trend { display: inline-flex; align-items: center; gap: 2px; font-weight: 600; }
.trend.good { color: var(--ni-green); }
.trend.bad { color: var(--ni-red); }
.trend.flat { color: var(--ni-text-sub); }
.trend-label { color: var(--ni-text-sub); opacity: .75; }
</style>
