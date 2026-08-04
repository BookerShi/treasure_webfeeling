<template>
  <div class="time-filter">
    <div class="quick-ranges">
      <button
        v-for="opt in options"
        :key="opt.value"
        class="range-btn"
        :class="{ active: store.range === opt.value }"
        @click="onPick(opt.value)"
      >{{ opt.label }}</button>
    </div>
    <el-date-picker
      v-if="store.range === 'custom'"
      v-model="customVal"
      type="datetimerange"
      range-separator="至"
      start-placeholder="开始时间"
      end-placeholder="结束时间"
      size="small"
      style="width: 320px; margin-left: 8px"
      @change="onCustom"
    />
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useTimeRangeStore, type TimeRangeKey } from '@/stores/timeRange'

const store = useTimeRangeStore()
const customVal = ref<[Date, Date] | null>(null)

const options: { label: string; value: TimeRangeKey }[] = [
  { label: '1小时', value: '1h' },
  { label: '6小时', value: '6h' },
  { label: '24小时', value: '24h' },
  { label: '7天', value: '7d' },
  { label: '自定义', value: 'custom' }
]

function onPick(v: TimeRangeKey) {
  if (v !== 'custom') store.setRange(v)
  else store.setRange('custom', customVal.value)
}

function onCustom(val: [Date, Date] | null) {
  store.setRange('custom', val)
}
</script>

<style scoped>
.time-filter { display: flex; align-items: center; }
.quick-ranges {
  display: flex;
  background: rgba(0, 180, 216, 0.07);
  border: 1px solid rgba(0, 180, 216, 0.2);
  border-radius: 6px;
  padding: 2px;
  gap: 2px;
}
.range-btn {
  border: none;
  background: transparent;
  color: var(--ni-text-sub);
  font-size: 12px;
  padding: 5px 12px;
  border-radius: 4px;
  cursor: pointer;
  transition: all .2s;
  font-family: var(--ni-font);
  white-space: nowrap;
}
.range-btn:hover { color: var(--ni-text); }
.range-btn.active {
  background: linear-gradient(135deg, rgba(0,180,216,.85), rgba(0,140,180,.85));
  color: #fff;
  box-shadow: 0 0 10px rgba(0, 180, 216, 0.45);
}
</style>
