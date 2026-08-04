import { defineStore } from 'pinia'
import { ref, computed } from 'vue'

export type TimeRangeKey = '1h' | '6h' | '24h' | '7d' | 'custom'

export const RANGE_LABEL: Record<string, string> = {
  '1h': '最近 1 小时',
  '6h': '最近 6 小时',
  '24h': '最近 24 小时',
  '7d': '最近 7 天',
  custom: '自定义'
}

export const useTimeRangeStore = defineStore('timeRange', () => {
  const range = ref<TimeRangeKey>('1h')
  const customRange = ref<[Date, Date] | null>(null)
  // 每次刷新递增，驱动所有图表重新取数
  const refreshTick = ref(0)

  const rangeLabel = computed(() => RANGE_LABEL[range.value] ?? range.value)

  function setRange(r: TimeRangeKey, custom?: [Date, Date] | null) {
    range.value = r
    if (custom !== undefined) customRange.value = custom
    refreshTick.value++
  }

  function refresh() {
    refreshTick.value++
  }

  /** 时间范围对应的分钟数（mock 用） */
  const rangeMinutes = computed(() => {
    switch (range.value) {
      case '1h': return 60
      case '6h': return 360
      case '24h': return 1440
      case '7d': return 10080
      default: return 60
    }
  })

  return { range, customRange, refreshTick, rangeLabel, rangeMinutes, setRange, refresh }
})
