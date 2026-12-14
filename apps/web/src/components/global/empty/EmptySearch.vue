<template>
  <a-empty
    :description="description"
    :class="[
      'no-data-wrapper',
      theme === 'default' ? '' : theme,
      hasTop && 'has-top',
      size,
    ]"
    :image="EmptySearchImg"
  >
    <template #description>
      <slot name="description">{{ description }}</slot>
    </template>
  </a-empty>
</template>

<script lang="ts" setup>
import EmptySearchImg from './image/empty-search.png'

defineOptions({
  name: 'EmptySearch',
})

withDefaults(
  defineProps<{
    description?: string
    theme?: 'default' | 'editor' | 'config-panel'
    size?: 'default' | 'small'
    hasTop?: boolean
  }>(),
  {
    description: '暂无搜索结果',
    size: 'default',
    theme: 'default',
    hasTop: false,
  },
)
</script>

<style lang="less" scoped>
.no-data-wrapper {
  min-height: 50px;
  height: 100%;
  display: flex;
  justify-content: center;
  align-items: center;
  flex-direction: column;
  width: 100%;

  &.has-top {
    &.ant-empty {
      margin-top: 24px;
    }
  }

  &.ant-empty {
    margin: 0;
  }

  :deep(.ant-empty-description) {
    color: var(--ant-color-text-secondary);
  }

  :deep(.ant-empty-image) {
    width: 120px;
    height: 60px;

    img {
      width: 100%;
      height: 100%;
      object-fit: contain;
    }
  }

  &.small {
    :deep(.ant-empty-image) {
      width: 96px;
      height: 48px;
    }
  }
}
</style>
