<template>
  <a-modal
    :open="visible"
    title="调整部门"
    :width="440"
    destroy-on-close
    @cancel="handleCancel"
  >
    <div class="pt-2">
      <SearchInput
        v-model:value="searchKeyword"
        placeholder="搜索部门名"
        search-on-input
        class="mb-3"
      />

      <!-- 全选 / 已选统计行 -->
      <div v-if="filteredTree.length > 0" class="px-1 py-1.5 flex items-center">
        <a-checkbox
          :checked="isAllChecked"
          :indeterminate="isIndeterminate"
          @change="handleToggleCheckAll"
        >
          <span class="text-[14px] text-[var(--sd-text-primary)]">
            {{ selectedDeptIds.length > 0 ? `已选择 ${selectedDeptIds.length} 个部门` : '全选' }}
          </span>
        </a-checkbox>
      </div>

      <!-- 部门树（取消父子级联） -->
      <div class="max-h-[300px] overflow-y-auto custom-thin-scrollbar pr-1">
        <a-tree
          v-if="filteredTree.length > 0"
          :tree-data="filteredTree"
          :field-names="{ key: 'id', title: 'name', children: 'children' }"
          :checked-keys="selectedDeptIds"
          v-model:expanded-keys="expandedKeys"
          checkable
          check-strictly
          block-node
          @check="onTreeCheck"
        />
        <EmptySearch v-else has-top size="small" description="未找到相关部门" />
      </div>
    </div>

    <template #footer>
      <div class="flex justify-end gap-2 pt-2">
        <a-button @click="handleCancel">取消</a-button>
        <a-button type="primary" :loading="loading" @click="handleSubmit">
          确定
        </a-button>
      </div>
    </template>
  </a-modal>
</template>

<script lang="ts" setup>
import { ref, watch, computed } from 'vue'
import { message } from 'ant-design-vue'
import { to } from 'await-to-js'
import { space as spaceApi } from '@sk/api'
import type { SpaceDepartmentItem, SpaceMemberListItem } from '@sk/types'

const props = defineProps<{
  visible: boolean
  member?: SpaceMemberListItem | null
  departmentTree: SpaceDepartmentItem[]
}>()

const emit = defineEmits<{
  (e: 'update:visible', val: boolean): void
  (e: 'success'): void
}>()

const loading = ref(false)
const searchKeyword = ref('')
const selectedDeptIds = ref<string[]>([])
const expandedKeys = ref<string[]>([])

// 收集节点 ID（用于展开与全选）
const collectIds = (nodes: SpaceDepartmentItem[]): string[] => {
  const ids: string[] = []
  for (const node of nodes) {
    ids.push(node.id)
    if (node.children?.length) {
      ids.push(...collectIds(node.children))
    }
  }
  return ids
}

// 关键词过滤树（保留命中节点的祖先路径）
const filterTreeNodes = (nodes: SpaceDepartmentItem[], kw: string): SpaceDepartmentItem[] => {
  const result: SpaceDepartmentItem[] = []
  for (const node of nodes) {
    const matchedChildren = node.children?.length ? filterTreeNodes(node.children, kw) : []
    const isSelfMatched = node.name.toLowerCase().includes(kw)
    if (isSelfMatched || matchedChildren.length > 0) {
      result.push({
        ...node,
        children: matchedChildren,
      })
    }
  }
  return result
}

const filteredTree = computed(() => {
  const kw = searchKeyword.value.trim().toLowerCase()
  if (!kw) return props.departmentTree
  return filterTreeNodes(props.departmentTree, kw)
})

const currentVisibleIds = computed(() => collectIds(filteredTree.value))

const isAllChecked = computed(() => {
  if (!currentVisibleIds.value.length) return false
  return currentVisibleIds.value.every((id) => selectedDeptIds.value.includes(id))
})

const isIndeterminate = computed(() => {
  if (!currentVisibleIds.value.length) return false
  const checkedInVisible = currentVisibleIds.value.filter((id) =>
    selectedDeptIds.value.includes(id),
  )
  return checkedInVisible.length > 0 && checkedInVisible.length < currentVisibleIds.value.length
})

const handleToggleCheckAll = () => {
  const visibleIds = currentVisibleIds.value
  if (isAllChecked.value) {
    selectedDeptIds.value = selectedDeptIds.value.filter((id) => !visibleIds.includes(id))
  } else {
    selectedDeptIds.value = Array.from(new Set([...selectedDeptIds.value, ...visibleIds]))
  }
}

const onTreeCheck = (
  keys: (string | number)[] | { checked: (string | number)[]; halfChecked: (string | number)[] },
) => {
  const checked = Array.isArray(keys) ? keys : keys.checked
  selectedDeptIds.value = checked.map(String)
}

watch(
  () => props.visible,
  (val) => {
    if (val) {
      searchKeyword.value = ''
      expandedKeys.value = collectIds(props.departmentTree)
      selectedDeptIds.value = []
    }
  },
  { immediate: true },
)

const handleSubmit = async () => {
  if (!props.member?.id) return
  loading.value = true
  const [err] = await to(
    spaceApi.adjustMemberDepartments(props.member.id, selectedDeptIds.value),
  )
  loading.value = false
  if (err) return
  message.success('部门调整成功')
  emit('update:visible', false)
  emit('success')
}

const handleCancel = () => {
  emit('update:visible', false)
}
</script>
