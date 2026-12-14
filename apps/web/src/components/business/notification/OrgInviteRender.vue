<template>
  <a-flex
    justify="space-between"
    align="start"
    :class="[
      'px-[16px] py-[12px] cursor-pointer transition-all duration-200 hover:bg-[var(--sd-grey-1)]',
      index !== 0 ? 'border border-t-1 border-t-solid border-t-[var(--sd-grey-2)]' : '',
    ]"
    :gap="12"
  >
    <a-flex :gap="12" align="start">
      <a-avatar
        :src="resolveSpaceIconUrl(item?.actor_user?.avatar, defaultAvatar)"
        class="w-[32px] h-[32px]"
      />
      <a-flex vertical :gap="4">
        <a-space :size="8">
          <span class="sender">{{
            item?.actor_user?.nickname || item?.actor_user?.user_name || '管理员'
          }}</span>
          <span>邀请你加入{{ orgLabel }}</span>
          <span class="font-medium text-[var(--sd-text-primary)]">{{
            item?.payload?.org_name || '组织'
          }}</span>
          <!-- <span
            v-if="item?.payload?.department_name"
            class="text-[12px] text-[var(--sd-text-caption)] bg-[var(--sd-grey-2)] px-1.5 py-0.5 rounded"
          >
            {{ item.payload.department_name }}
          </span> -->
        </a-space>
        <span class="time">{{ transformDatatimeToRecentText(item?.created_at) }}</span>
      </a-flex>
    </a-flex>

    <a-button type="primary" size="small" @click="handleAccept">
      查看邀请
    </a-button>
  </a-flex>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import type { NotificationItem } from '@sk/types'
import defaultAvatar from '#sk-web/assets/images/avatar_def.png'
import { resolveSpaceIconUrl } from '#sk-web/plugins/editorApis'
import { transformDatatimeToRecentText } from '@sk/utils'

const props = defineProps<{
  item: NotificationItem
  index: number
}>()

const emit = defineEmits<{
  (e: 'change-read-status', id: string): void
}>()

const orgLabel = computed(() => {
  return props.item?.payload?.org_type === 'team' ? '团队' : '空间'
})

const handleAccept = () => {
  const token = props.item?.payload?.token
  const inviteUrl = props.item?.payload?.invite_url || (token ? `/invite/org?token=${token}` : '')
  if (inviteUrl) {
    window.open(inviteUrl, '_blank')
  }
  if (!props.item?.read_at) {
    emit('change-read-status', props.item?.id)
  }
}
</script>

<style scoped>
.sender {
  font-weight: 600;
  color: var(--ant-color-text);
}
.time {
  color: var(--ant-color-text-tertiary);
  font-size: 12px;
}
</style>
