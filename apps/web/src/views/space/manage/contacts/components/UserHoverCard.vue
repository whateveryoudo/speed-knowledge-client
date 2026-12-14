<template>
  <a-popover trigger="hover" placement="topLeft" :mouse-enter-delay="0.2">
    <template #content>
      <div class="w-[248px] py-1">
        <div class="flex items-center gap-3">
          <a-avatar
            :src="resolveSpaceIconUrl(avatar, AvatarDef)"
            :size="44"
            class="shrink-0"
          >
            {{ (title || 'U')[0].toUpperCase() }}
          </a-avatar>
          <div class="min-w-0 flex-1">
            <div class="text-[15px] font-medium text-[var(--sd-text-primary)] truncate">
              {{ title }}
            </div>
            <div
              v-if="subtitle"
              class="text-[12px] text-[var(--sd-text-caption)] truncate mt-0.5"
            >
              {{ subtitle }}
            </div>
          </div>
        </div>

        <div class="border-0 border-t border-solid border-[var(--sd-border-primary)] my-3" />

        <div class="flex items-center gap-2 text-[13px] text-[var(--sd-text-body)] min-w-0">
          <ApartmentOutlined class="text-[14px] text-[var(--sd-text-caption)] shrink-0" />
          <span class="truncate" :title="deptText || '-'">{{ deptText || '-' }}</span>
        </div>
      </div>
    </template>
    <slot />
  </a-popover>
</template>

<script lang="ts" setup>
import { ApartmentOutlined } from '@ant-design/icons-vue'
import { resolveSpaceIconUrl } from '#sk-web/plugins/editorApis'
import AvatarDef from '#sk-web/assets/images/avatar_def.png'

defineProps<{
  avatar?: string | null
  title: string
  subtitle?: string
  deptText?: string
}>()
</script>
