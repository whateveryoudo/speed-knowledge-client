<template>
  <div
    class="py-12 text-center text-[var(--sd-text-caption)] bg-white rounded-lg border border-solid border-[var(--sd-border-light)]"
  >
    <p>暂无话题讨论</p>
    <span class="text-[12px] text-[var(--sd-text-caption)]">
      可以在这里发起异步讨论与提案
    </span>
  </div>
</template>

<script setup lang="ts">
import type { TeamDetail } from '@sk/types'

defineOptions({
  name: 'TeamWorkspaceTopics',
})

defineProps<{
  teamDetail: TeamDetail | null
  teamSlug: string
}>()
</script>
