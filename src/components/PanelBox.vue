<template>
  <div class="ni-panel" :style="{ height }">
    <i class="ni-corner tl"></i>
    <i class="ni-corner tr"></i>
    <i class="ni-corner bl"></i>
    <i class="ni-corner br"></i>
    <div v-if="title" class="ni-panel-header">
      <div class="ni-panel-title">
        {{ title }}
        <span v-if="subtitle" class="sub">{{ subtitle }}</span>
      </div>
      <div class="ni-panel-extra"><slot name="extra" /></div>
    </div>
    <div class="ni-panel-body" :style="{ height: title ? 'calc(100% - 47px)' : '100%' }">
      <slot />
    </div>
  </div>
</template>

<script setup lang="ts">
withDefaults(defineProps<{
  title?: string
  subtitle?: string
  height?: string
}>(), { title: '', subtitle: '', height: '100%' })
</script>
