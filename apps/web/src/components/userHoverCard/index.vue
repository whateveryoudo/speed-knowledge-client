<template>
  <a-popover trigger="hover" placement="topLeft" :mouse-enter-delay="0.2">
    <template #content>
      <div class="w-[248px] py-1">
        <div class="flex items-center gap-3">
          <UserAvatar :src="avatar" :name="title" :size="44" />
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

        <template v-if="deptText !== undefined">
          <div class="border-0 border-t border-solid border-[var(--sd-border-primary)] my-3" />

          <div class="flex items-center gap-2 text-[13px] text-[var(--sd-text-body)] min-w-0">
            <ApartmentOutlined class="text-[14px] text-[var(--sd-text-caption)] shrink-0" />
            <span class="truncate" :title="deptText || '-'">{{ deptText || '-' }}</span>
          </div>
        </template>
      </div>
    </template>

    <slot>
      <div class="inline-flex items-center gap-3 cursor-pointer max-w-full">
        <UserAvatar :src="avatar" :name="title" size="small" />
        <div class="flex items-center gap-1.5 min-w-0">
          <span class="text-[var(--sd-text-primary)] font-medium truncate">
            {{ title }}
          </span>
          <span
            v-if="isSelf"
            class="text-[11px] text-[var(--sd-text-caption)] bg-[var(--sd-grey-2)] px-1.5 py-0.2 rounded shrink-0"
          >
            你自己
          </span>
        </div>
      </div>
    </slot>
  </a-popover>
</template>

<script lang="ts" setup>
import { ApartmentOutlined } from '@ant-design/icons-vue'
import UserAvatar from '../userAvatar/index.vue'

defineOptions({
  name: 'UserHoverCard',
})

defineProps<{
  avatar?: string | null
  title: string
  subtitle?: string
  deptText?: string
  isSelf?: boolean
}>()
</script>
