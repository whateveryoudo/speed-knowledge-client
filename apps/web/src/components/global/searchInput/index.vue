<template>
  <a-input
    :value="value"
    :placeholder="placeholder"
    :allow-clear="allowClear"
    v-bind="$attrs"
    @update:value="handleUpdateValue"
    @press-enter="handlePressEnter"
    @change="handleChange"
  >
    <template #prefix>
      <SearchOutlined class="text-[var(--sd-text-caption)]" />
    </template>
  </a-input>
</template>

<script setup lang="ts">
import { SearchOutlined } from '@ant-design/icons-vue'

defineOptions({
  name: 'SearchInput',
  inheritAttrs: false,
})

const props = withDefaults(
  defineProps<{
    value?: string
    placeholder?: string
    allowClear?: boolean
    searchOnInput?: boolean
  }>(),
  {
    value: '',
    placeholder: '搜索',
    allowClear: true,
    searchOnInput: false,
  },
)

const emit = defineEmits<{
  (e: 'update:value', val: string): void
  (e: 'search', val: string): void
  (e: 'input', val: string): void
}>()

const handleUpdateValue = (val: string) => {
  emit('update:value', val)
  emit('input', val)
  if (props.searchOnInput) {
    emit('search', val)
  }
}

const handlePressEnter = () => {
  emit('search', props.value || '')
}

const handleChange = (e: Event) => {
  const target = e.target as HTMLInputElement | null
  if (!target?.value) {
    emit('search', '')
  }
}
</script>
