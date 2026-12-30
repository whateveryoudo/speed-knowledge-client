<script lang="ts" setup>
import { resolveSpaceIconUrl } from '#sk-web/plugins/editorApis'
import AvatarDef from '#sk-web/assets/images/avatar_def.png'

defineOptions({
  name: 'UserAvatar',
})

withDefaults(
  defineProps<{
    src?: string | null
    name?: string | null
    size?: number | 'small' | 'default' | 'large'
  }>(),
  {
    src: undefined,
    name: undefined,
    size: 'small',
  },
)
</script>

<template>
  <a-avatar :src="resolveSpaceIconUrl(src, AvatarDef)" :size="size" class="shrink-0">
    {{ (name || 'U')[0].toUpperCase() }}
  </a-avatar>
</template>
