<template>
  <el-dialog
    :model-value="visible"
    :title="`IP ${ip} 的活跃会话`"
    width="860px"
    top="8vh"
    @update:model-value="v => emit('update:visible', v)"
  >
    <el-table :data="sessions" v-loading="loading" size="small" max-height="480">
      <el-table-column label="源 IP" min-width="120">
        <template #default="{ row }">
          <span class="num" :class="{ hl: row.srcIp === ip }">{{ row.srcIp }}</span>
        </template>
      </el-table-column>
      <el-table-column prop="srcPort" label="源端口" width="80" class-name="num" />
      <el-table-column label="目的 IP" min-width="120">
        <template #default="{ row }">
          <span class="num" :class="{ hl: row.dstIp === ip }">{{ row.dstIp }}</span>
        </template>
      </el-table-column>
      <el-table-column prop="dstPort" label="目的端口" width="80" class-name="num" />
      <el-table-column label="协议" width="90">
        <template #default="{ row }">
          <el-tag size="small" effect="dark" :type="row.protocol === 6 ? 'primary' : 'warning'">
            {{ row.protocol === 6 ? 'TCP' : row.protocol === 17 ? 'UDP' : 'ICMP' }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="appProtocol" label="应用协议" width="90" />
      <el-table-column label="流量" width="110" align="right">
        <template #default="{ row }">
          <span class="num">{{ formatBytes(row.bytes) }}</span>
        </template>
      </el-table-column>
      <el-table-column label="方向" width="90">
        <template #default="{ row }">
          <span class="dir" :style="{ color: DIRECTION_COLORS[row.direction] }">
            {{ dirLabel(row.direction) }}
          </span>
        </template>
      </el-table-column>
      <el-table-column width="80" align="center">
        <template #default="{ row }">
          <el-button size="small" text type="primary" @click="goFlow(row)">画像</el-button>
        </template>
      </el-table-column>
    </el-table>
  </el-dialog>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { api } from '@/api'
import { formatBytes } from '@/mock/utils'
import { DIRECTION_COLORS } from '@/theme/echarts-theme'

const props = defineProps<{ visible: boolean; ip: string }>()
const emit = defineEmits<{ (e: 'update:visible', v: boolean): void }>()

const router = useRouter()
const sessions = ref<any[]>([])
const loading = ref(false)

watch(() => [props.visible, props.ip], async ([v, ip]) => {
  if (!v || !ip) return
  loading.value = true
  sessions.value = await api.sessionsByIp(ip as string)
  loading.value = false
})

function dirLabel(d: string) {
  return { inbound: '入站', outbound: '出站', internal: '内部' }[d] ?? d
}

function goFlow(row: any) {
  emit('update:visible', false)
  router.push({
    path: '/flow',
    query: {
      srcIp: row.srcIp, dstIp: row.dstIp,
      srcPort: row.srcPort, dstPort: row.dstPort,
      protocol: row.protocol
    }
  })
}
</script>

<style scoped>
.hl { color: var(--ni-primary); font-weight: 600; }
.dir { font-size: 12px; }
</style>
