<template>
  <div
    class="py-12 text-center text-[var(--sd-text-caption)] bg-white rounded-lg border border-solid border-[var(--sd-border-light)]"
  >
    <p>暂无动态</p>
    <span class="text-[12px] text-[var(--sd-text-caption)]">
      团队成员的操作与发布动态将在此展示
    </span>
  </div>
</template>

<script setup lang="ts">
import type { TeamDetail } from '@sk/types'

defineOptions({
  name: 'TeamWorkspaceActivities',
})

defineProps<{
  teamDetail: TeamDetail | null
  teamSlug: string
}>()
</script>
