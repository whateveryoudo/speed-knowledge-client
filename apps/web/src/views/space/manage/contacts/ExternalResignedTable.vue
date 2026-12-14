<template>
  <div class="flex-1 flex flex-col min-w-0 h-full p-5 overflow-hidden">
    <div class="pb-3 flex items-center justify-between shrink-0">
      <div class="flex items-center gap-2">
        <span class="text-[16px] font-medium text-gray-900">
          {{ tab === 'external' ? '外部联系人' : '已离职人员' }}
        </span>
        <span
          class="inline-flex items-center gap-1 text-[12px] text-gray-500 bg-gray-100 px-2 py-0.5 rounded-full ml-1"
        >
          <TeamOutlined class="text-[11px]" />
          {{ pagination.total || dataSource.length }}
        </span>
      </div>

      <div
        v-if="tab === 'resigned' && selectedRowKeys.length > 0"
        class="flex items-center gap-2 text-[13px] text-gray-500"
      >
        <span>已选 {{ selectedRowKeys.length }} 项</span>
      </div>
    </div>

    <div class="flex-1 overflow-y-auto">
      <a-table
        row-key="id"
        :columns="columns"
        :data-source="dataSource"
        :loading="loading"
        :pagination="pagination"
        :row-selection="rowSelection"
        :scroll="{ x: 720 }"
        class="member-table"
        @change="handleTableChange"
      >
        <template #bodyCell="{ column, record }">
          <template v-if="column.dataIndex === 'name'">
            <UserHoverCard
              :avatar="record.user?.avatar"
              :title="record.user?.nickname || record.user?.username || '-'"
              :subtitle="record.user?.username ? `@${record.user.username}` : undefined"
              :dept-text="resolveMemberDeptText(record.department_names)"
            >
              <div class="inline-flex items-center gap-3 cursor-pointer max-w-full">
                <a-avatar
                  :src="resolveSpaceIconUrl(record.user?.avatar, AvatarDef)"
                  class="shrink-0"
                  size="small"
                >
                  {{ (record.user?.nickname || record.user?.username || 'U')[0].toUpperCase() }}
                </a-avatar>
                <span class="text-[14px] text-gray-900 font-medium truncate">
                  {{ record.user?.nickname || record.user?.username }}
                </span>
              </div>
            </UserHoverCard>
          </template>

          <template v-else-if="column.dataIndex === 'status'">
            <span class="inline-flex items-center gap-1.5 text-[13px] text-gray-600">
              <span class="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
              正常
            </span>
          </template>

          <template v-else-if="column.dataIndex === 'username'">
            <span class="text-gray-600 text-[13px]">{{ record.user?.username || '-' }}</span>
          </template>

          <template v-else-if="column.dataIndex === 'mobile_or_username'">
            <span class="text-gray-600 text-[13px]">
              {{ record.user?.mobile || record.user?.username || '-' }}
            </span>
          </template>

          <template v-else-if="column.key === 'action'">
            <div class="flex items-center justify-end">
              <a-dropdown trigger="click" placement="bottomRight">
                <a-button type="text" size="small" class="text-gray-500 hover:text-gray-800">
                  <EllipsisOutlined class="text-[16px]" />
                </a-button>
                <template #overlay>
                  <a-menu>
                    <a-menu-item
                      v-if="tab === 'external'"
                      key="removeExternal"
                      danger
                      @click="handleRemoveExternal(record as SpaceMemberListItem)"
                    >
                      移除
                    </a-menu-item>
                    <a-menu-item
                      v-else
                      key="hardDelete"
                      danger
                      @click="handleHardDelete(record as SpaceMemberListItem)"
                    >
                      彻底删除
                    </a-menu-item>
                  </a-menu>
                </template>
              </a-dropdown>
            </div>
          </template>
        </template>
      </a-table>
    </div>
  </div>
</template>

<script lang="ts" setup>
import { ref, computed, h, watch, onMounted } from 'vue'
import { message, Modal, type TableColumnType } from 'ant-design-vue'
import {
  TeamOutlined,
  EllipsisOutlined,
  ExclamationCircleOutlined,
} from '@ant-design/icons-vue'
import { to } from 'await-to-js'
import { useTable } from 'speed-components-ui/hooks'
import { space as spaceApi } from '@sk/api'
import type { SpaceDepartmentItem, SpaceMemberListItem } from '@sk/types'
import { useSpaceStore } from '#sk-web/store/useSpaceStore'
import { resolveSpaceIconUrl } from '#sk-web/plugins/editorApis'
import AvatarDef from '#sk-web/assets/images/avatar_def.png'
import UserHoverCard from './components/UserHoverCard.vue'
import { useDeptPathMaps } from './composables/useDeptPathMaps'

const props = defineProps<{
  tab: 'external' | 'resigned'
  keyword?: string
  departmentTree: SpaceDepartmentItem[]
}>()

const emit = defineEmits<{
  (e: 'selection-change', keys: string[]): void
}>()

const spaceStore = useSpaceStore()
const selectedRowKeys = ref<string[]>([])

const { resolveMemberDeptText } = useDeptPathMaps(
  computed(() => props.departmentTree),
  computed(() => spaceStore.spaceInfo?.name),
)

const columns = computed<TableColumnType<SpaceMemberListItem>[]>(() => {
  if (props.tab === 'external') {
    return [
      { title: '姓名', dataIndex: 'name', ellipsis: true },
      { title: '帐号状态', dataIndex: 'status', width: 130 },
      { title: '手机号 / 用户名', dataIndex: 'mobile_or_username', width: 180 },
      {
        title: '加入时间',
        dataIndex: 'created_at',
        width: 170,
        customRender: ({ text }) => (text ? new Date(text).toLocaleDateString() : '-'),
      },
      { title: '操作', key: 'action', width: 80, align: 'right' },
    ]
  }
  return [
    { title: '姓名', dataIndex: 'name', ellipsis: true },
    {
      title: '离职时间',
      dataIndex: 'deleted_at',
      width: 180,
      customRender: ({ text }) => (text ? new Date(text).toLocaleString() : '-'),
    },
    { title: '用户名', dataIndex: 'username', width: 180 },
    { title: '操作', key: 'action', width: 80, align: 'right' },
  ]
})

const rowSelection = computed(() => {
  if (props.tab !== 'resigned') return undefined
  return {
    selectedRowKeys: selectedRowKeys.value,
    onChange: (keys: (string | number)[]) => {
      selectedRowKeys.value = keys as string[]
      emit('selection-change', selectedRowKeys.value)
    },
  }
})

const fetchMembers = async (pageParams: { page?: number; page_size?: number }) => {
  return spaceApi.listSpaceMembers({
    ...pageParams,
    tab: props.tab,
    keyword: props.keyword?.trim() || undefined,
  })
}

const tableOptions = computed(() => ({
  autoFetch: false,
  extraParams: {
    tab: props.tab,
    keyword: props.keyword?.trim() || undefined,
  },
}))

const { dataSource, loading, getList, pagination, handleTableChange } = useTable(
  fetchMembers,
  tableOptions,
)

const handleRemoveExternal = (record: SpaceMemberListItem) => {
  Modal.confirm({
    title: '确认移除该外部联系人？',
    icon: h(ExclamationCircleOutlined),
    content: `移除后，${record.user?.nickname || record.user?.username} 将退出该空间并失去所有协作访问权限。`,
    okText: '确认移除',
    okType: 'danger',
    cancelText: '取消',
    async onOk() {
      const [err] = await to(spaceApi.operateMemberResigned(record.id))
      if (err) return
      message.success('已移除外部联系人')
      getList()
    },
  })
}

const handleHardDelete = (record: SpaceMemberListItem) => {
  Modal.confirm({
    title: '确认彻底删除该离职人员记录？',
    icon: h(ExclamationCircleOutlined),
    content: `彻底删除后，${record.user?.nickname || record.user?.username} 在该空间下的所有协同权限记录将被物理清除，且不可恢复。`,
    okText: '彻底删除',
    okType: 'danger',
    cancelText: '取消',
    async onOk() {
      const [err] = await to(spaceApi.batchDeleteResignedMembers([record.id]))
      if (err) return
      message.success('记录已彻底删除')
      selectedRowKeys.value = selectedRowKeys.value.filter((id) => id !== record.id)
      emit('selection-change', selectedRowKeys.value)
      getList()
    },
  })
}

const batchHardDelete = () => {
  if (!selectedRowKeys.value.length) return
  Modal.confirm({
    title: `确认彻底删除选中的 ${selectedRowKeys.value.length} 条离职记录？`,
    icon: h(ExclamationCircleOutlined),
    content: '彻底删除后，这些用户在该空间下的所有协同权限记录将被物理清除，且不可恢复。',
    okText: '确认批量删除',
    okType: 'danger',
    cancelText: '取消',
    async onOk() {
      const [err] = await to(spaceApi.batchDeleteResignedMembers(selectedRowKeys.value))
      if (err) return
      message.success('已批量彻底删除')
      selectedRowKeys.value = []
      emit('selection-change', [])
      getList()
    },
  })
}

watch(
  () => [props.tab, props.keyword],
  () => {
    selectedRowKeys.value = []
    emit('selection-change', [])
    dataSource.value = []
    getList()
  },
)

onMounted(() => {
  getList()
})

defineExpose({
  batchHardDelete,
})
</script>
