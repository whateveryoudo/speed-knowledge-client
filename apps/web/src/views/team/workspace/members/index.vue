<script setup lang="ts">
import { computed, h, ref } from 'vue'
import { Modal, message } from 'ant-design-vue'
import type { TableColumnType, TableProps } from 'ant-design-vue'
import {
  DeleteOutlined,
  ExclamationCircleOutlined,
  LogoutOutlined,
  PlusOutlined,
} from '@ant-design/icons-vue'
import { to } from 'await-to-js'
import { useTable } from 'speed-components-ui/hooks'
import { team as teamApi } from '@sk/api'
import { TeamMemberRole } from '@sk/types'
import type { TeamDetail, TeamMemberItem } from '@sk/types'
import { useUserStore } from '#sk-web/store/useUserStore'
import UserHoverCard from '#sk-web/components/userHoverCard/index.vue'
import AddTeamMemberModal from './components/AddTeamMemberModal.vue'

defineOptions({
  name: 'TeamWorkspaceMembers',
})

const props = defineProps<{
  teamDetail: TeamDetail | null
  teamSlug: string
}>()

const emit = defineEmits<{
  (e: 'refresh-team'): void
}>()

const userStore = useUserStore()

const searchKeyword = ref('')
const selectedRoleFilter = ref<TeamMemberRole | 'all'>('all')
const showAddModal = ref(false)

const isTeamAdmin = computed(() => {
  const role = props.teamDetail?.my_role
  return role === TeamMemberRole.OWNER || role === TeamMemberRole.ADMIN
})

const isSelf = (record: TeamMemberItem) => {
  return record.user?.id === userStore.userInfo?.id
}

const roleLabelMap: Record<TeamMemberRole, string> = {
  [TeamMemberRole.OWNER]: '所有者',
  [TeamMemberRole.ADMIN]: '管理员',
  [TeamMemberRole.MEMBER]: '成员',
  [TeamMemberRole.READONLY]: '只读成员',
}

const roleFilterOptions = [
  { text: '全部', value: 'all' },
  { text: '所有者', value: TeamMemberRole.OWNER },
  { text: '管理员', value: TeamMemberRole.ADMIN },
  { text: '成员', value: TeamMemberRole.MEMBER },
  { text: '只读成员', value: TeamMemberRole.READONLY },
]

const columns = computed<TableColumnType<TeamMemberItem>[]>(() => [
  {
    title: '姓名',
    dataIndex: 'name',
    ellipsis: true,
    sorter: (a, b) =>
      (a.user?.nickname || a.user?.username || '').localeCompare(
        b.user?.nickname || b.user?.username || '',
      ),
  },
  {
    title: '部门',
    dataIndex: 'department_names',
    width: 220,
    ellipsis: true,
  },
  {
    title: '角色',
    dataIndex: 'role',
    width: 150,
    filters: roleFilterOptions,
    filterMultiple: false,
    filteredValue: [selectedRoleFilter.value],
  },
  {
    title: '操作',
    key: 'action',
    width: 100,
    align: 'right',
  },
])

const resolvedRolesParam = computed(() =>
  selectedRoleFilter.value === 'all' ? undefined : [selectedRoleFilter.value],
)

const fetchTeamMembers = async (pageParams: { page?: number; page_size?: number }) => {
  return await teamApi.listTeamMembers(props.teamSlug, {
    ...pageParams,
    keyword: searchKeyword.value.trim() || undefined,
    roles: resolvedRolesParam.value,
  })
}

const tableOptions = computed(() => ({
  immediate: true,
  watchParams: true,
  extraParams: {
    teamSlug: props.teamSlug,
    keyword: searchKeyword.value.trim() || undefined,
    roles: resolvedRolesParam.value,
  },
}))

const {
  dataSource,
  loading,
  getList,
  pagination,
  handleTableChange: baseHandleTableChange,
} = useTable(fetchTeamMembers, tableOptions)

const existingUserIds = computed(() =>
  (dataSource.value as TeamMemberItem[]).map((item) => item.user.id),
)

const handleTableChange: NonNullable<TableProps['onChange']> = (
  pag,
  filters,
  sorter,
  extra,
) => {
  const roleVal = filters?.role?.[0]
  selectedRoleFilter.value =
    roleVal && roleVal !== 'all' ? (roleVal as TeamMemberRole) : 'all'
  baseHandleTableChange(pag, filters, sorter, extra)
}

const handleSearch = () => {
  getList()
}

const handleRoleChange = async (record: TeamMemberItem, newRole: TeamMemberRole) => {
  const [err] = await to(teamApi.updateTeamMemberRole(props.teamSlug, record.id, newRole))
  if (err) return
  record.role = newRole
  message.success('角色修改成功')
}

const handleRemoveOrLeave = (record: TeamMemberItem) => {
  const selfFlag = isSelf(record)
  const displayName = record.user?.nickname || record.user?.username || '该成员'
  Modal.confirm({
    title: selfFlag ? '确认退出该团队？' : '确认将该成员移出团队？',
    icon: h(ExclamationCircleOutlined),
    content: selfFlag
      ? '退出后你将无法继续访问该团队下的私有内容。'
      : `移出后，${displayName} 将失去该团队成员权限。`,
    okText: selfFlag ? '确认退出' : '确认移出',
    okType: 'danger',
    cancelText: '取消',
    async onOk() {
      const [err] = await to(teamApi.removeTeamMember(props.teamSlug, record.id))
      if (err) return
      message.success(selfFlag ? '已退出团队' : '已移出团队')
      getList(false)
      emit('refresh-team')
    },
  })
}

const handleAddSuccess = () => {
  getList()
  emit('refresh-team')
}
</script>

<template>
  <div class="bg-white rounded-lg border border-solid border-[var(--sd-border-light)] p-5">
    <!-- 顶部栏 -->
    <div class="flex items-center justify-between gap-4 mb-4 flex-wrap">
      <div class="flex items-center gap-2">
        <span class="text-[16px] font-semibold text-[var(--sd-text-primary)]">成员</span>
        <span
          class="text-[12px] text-[var(--sd-text-caption)] bg-[var(--sd-grey-2)] px-2 py-0.5 rounded-full"
        >
          {{ pagination.total || teamDetail?.member_count || 0 }}
        </span>
      </div>

      <div class="flex items-center gap-3">
        <SearchInput
          v-model:value="searchKeyword"
          placeholder="搜索成员"
          class="w-[220px]"
          @search="handleSearch"
        />
        <a-button
          v-if="isTeamAdmin"
          type="primary"
          class="rounded-[6px]"
          @click="showAddModal = true"
        >
          <template #icon>
            <PlusOutlined />
          </template>
          添加成员
        </a-button>
      </div>
    </div>

    <!-- 成员列表 -->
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
            :dept-text="record.department_names?.join('、') || '-'"
            :is-self="isSelf(record as TeamMemberItem)"
          />
        </template>

        <template v-else-if="column.dataIndex === 'department_names'">
          <span class="text-[13px] text-[var(--sd-text-body)]">
            {{ (record as TeamMemberItem).department_names?.join('、') || '-' }}
          </span>
        </template>

        <template v-else-if="column.dataIndex === 'role'">
          <span
            v-if="record.role === TeamMemberRole.OWNER || !isTeamAdmin"
            class="text-[13px] text-[var(--sd-text-body)]"
          >
            {{ roleLabelMap[record.role as TeamMemberRole] || record.role }}
          </span>
          <a-select
            v-else
            :value="record.role"
            size="small"
            class="w-[100px]"
            :bordered="false"
            @change="(val) => handleRoleChange(record as TeamMemberItem, val as TeamMemberRole)"
          >
            <a-select-option :value="TeamMemberRole.ADMIN">管理员</a-select-option>
            <a-select-option :value="TeamMemberRole.MEMBER">成员</a-select-option>
            <a-select-option :value="TeamMemberRole.READONLY">只读成员</a-select-option>
          </a-select>
        </template>

        <template v-else-if="column.key === 'action'">
          <template v-if="record.role !== TeamMemberRole.OWNER">
            <a-tooltip v-if="isSelf(record as TeamMemberItem)" title="退出团队">
              <a-button
                type="text"
                size="small"
                class="text-[var(--sd-text-caption)] hover:text-[var(--sd-red-6)]"
                @click="handleRemoveOrLeave(record as TeamMemberItem)"
              >
                <template #icon>
                  <LogoutOutlined />
                </template>
              </a-button>
            </a-tooltip>
            <a-tooltip v-else-if="isTeamAdmin" title="移出团队">
              <a-button
                type="text"
                size="small"
                class="text-[var(--sd-text-caption)] hover:text-[var(--sd-red-6)]"
                @click="handleRemoveOrLeave(record as TeamMemberItem)"
              >
                <template #icon>
                  <DeleteOutlined />
                </template>
              </a-button>
            </a-tooltip>
          </template>
        </template>
      </template>
    </a-table>

    <AddTeamMemberModal
      v-model:visible="showAddModal"
      :team-slug="teamSlug"
      :existing-user-ids="existingUserIds"
      @success="handleAddSuccess"
    />
  </div>
</template>
