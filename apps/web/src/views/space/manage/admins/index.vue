<script setup lang="ts">
import { computed, h, ref } from 'vue'
import { Modal, message } from 'ant-design-vue'
import type { TableColumnType } from 'ant-design-vue'
import { ExclamationCircleOutlined } from '@ant-design/icons-vue'
import { space as spaceApi } from '@sk/api'
import { SpaceMemberRole } from '@sk/types'
import type { SpaceMemberListItem } from '@sk/types'
import { to } from 'await-to-js'
import { useTable } from 'speed-components-ui/hooks'
import { useUserStore } from '#sk-web/store/useUserStore'
import UserHoverCard from '#sk-web/components/userHoverCard/index.vue'
import AddAdminModal from './components/AddAdminModal.vue'

defineOptions({
  name: 'SpaceAdminSettings',
})

const userStore = useUserStore()
const showAddModal = ref(false)

const isSelf = (record: SpaceMemberListItem) => {
  return record.user?.id === userStore.userInfo?.id
}

const columns: TableColumnType<SpaceMemberListItem>[] = [
  {
    title: '姓名',
    dataIndex: 'name',
    ellipsis: true,
    sorter: (a, b) =>
      (a.user?.nickname || a.user?.username || '').localeCompare(
        b.user?.nickname || b.user?.username || '',
      ),
  },
  { title: '用户名', dataIndex: 'username', width: 220 },
  { title: '角色', dataIndex: 'role', width: 160 },
  { title: '操作', key: 'action', width: 120, align: 'right' },
]

const fetchAdminList = async (pageParams: { page?: number; page_size?: number }) => {
  return await spaceApi.listSpaceMembers({
    ...pageParams,
    tab: 'member',
    roles: [SpaceMemberRole.OWNER, SpaceMemberRole.ADMIN],
  })
}

const tableOptions = computed(() => ({
  immediate: true,
  extraParams: {
    roles: [SpaceMemberRole.OWNER, SpaceMemberRole.ADMIN],
  },
}))

const { dataSource, loading, getList, pagination, handleTableChange } = useTable(
  fetchAdminList,
  tableOptions,
)

const canRemoveAdmin = (record: SpaceMemberListItem) => {
  return record.role !== SpaceMemberRole.OWNER && !isSelf(record)
}

const handleRemoveAdmin = (record: SpaceMemberListItem) => {
  const displayName = record.user?.nickname || record.user?.username || '该成员'
  Modal.confirm({
    title: '确认移除管理员权限？',
    icon: h(ExclamationCircleOutlined),
    content: `移除后，${displayName} 将变为普通成员，不再拥有空间管理后台权限。`,
    okText: '确认移除',
    okType: 'danger',
    cancelText: '取消',
    async onOk() {
      const [err] = await to(spaceApi.updateMemberRole(record.id, SpaceMemberRole.MEMBER))
      if (err) return
      message.success('已移除管理员权限')
      getList()
    },
  })
}
</script>

<template>
  <div class="flex flex-col h-full bg-white">
    <div class="flex items-center justify-between gap-4 mb-6 shrink-0">
      <h2 class="text-[18px] font-semibold text-[var(--sd-text-primary)] m-0">管理员设置</h2>
      <a-button class="rounded-[6px]" @click="showAddModal = true">添加</a-button>
    </div>

    <div class="flex-1 min-h-0 overflow-y-auto">
      <a-table
        row-key="id"
        :columns="columns"
        :data-source="dataSource"
        :loading="loading"
        :pagination="pagination"
        @change="handleTableChange"
      >
        <template #bodyCell="{ column, record }">
          <template v-if="column.dataIndex === 'name'">
            <UserHoverCard
              :avatar="record.user?.avatar"
              :title="record.user?.nickname || record.user?.username || '-'"
              :subtitle="record.user?.username ? `@${record.user.username}` : undefined"
              :is-self="isSelf(record as SpaceMemberListItem)"
            />
          </template>

          <template v-else-if="column.dataIndex === 'username'">
            <span class="text-[13px] text-[var(--sd-text-caption)]">
              {{ record.user?.username || '-' }}
            </span>
          </template>

          <template v-else-if="column.dataIndex === 'role'">
            <span class="text-[var(--sd-text-body)]">
              {{ record.role === SpaceMemberRole.OWNER ? '所有者' : '管理员' }}
            </span>
          </template>

          <template v-else-if="column.key === 'action'">
            <a-button
              v-if="canRemoveAdmin(record as SpaceMemberListItem)"
              type="link"
              size="small"
              class="px-0"
              @click="handleRemoveAdmin(record as SpaceMemberListItem)"
            >
              删除
            </a-button>
          </template>
        </template>
      </a-table>
    </div>

    <AddAdminModal v-model:visible="showAddModal" @success="getList" />
  </div>
</template>
