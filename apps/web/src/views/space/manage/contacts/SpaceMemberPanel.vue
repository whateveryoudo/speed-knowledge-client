<template>
  <div class="flex-1 min-h-0 flex w-full">
    <!-- 左栏：部门树 -->
    <DepartmentTree
      :tree-data="departmentTree"
      :selected-id="selectedDeptId"
      @select="onSelectDepartment"
      @add-sub="onAddSubDepartment"
      @edit="onEditDepartment"
      @delete="onDeleteDepartment"
    />

    <!-- 右栏：空间成员列表 -->
    <div class="flex-1 flex flex-col min-w-0 h-full p-5 overflow-hidden">
      <div class="pb-3 flex items-center justify-between shrink-0">
        <div class="flex items-center gap-2">
          <span class="text-[16px] font-medium text-gray-900">
            {{ currentDeptName || '全部成员' }}
          </span>
          <span
            class="inline-flex items-center gap-1 text-[12px] text-gray-500 bg-gray-100 px-2 py-0.5 rounded-full"
          >
            <TeamOutlined class="text-[11px]" />
            {{ activeMemberCount }}
          </span>
        </div>

        <div class="flex items-center gap-3">
          <a-switch v-model:checked="isDirectOnly" size="small" @change="onDirectToggle" />
          <span class="text-[13px] text-gray-500">仅展示部门的直属成员</span>
        </div>
      </div>

      <div class="flex-1 overflow-y-auto">
        <a-table
          row-key="id"
          :columns="columns"
          :data-source="dataSource"
          :loading="loading"
          :pagination="pagination"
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
                :is-self="isSelf(record as SpaceMemberListItem)"
              />
            </template>

            <template v-else-if="column.dataIndex === 'role'">
              <span
                v-if="record.role === SpaceMemberRole.OWNER"
                class="text-[13px] text-gray-700 font-medium px-2 py-0.5 bg-gray-100 rounded inline-block"
              >
                所有者
              </span>
              <a-select
                v-else
                :value="record.role"
                size="small"
                class="w-[80px]"
                :bordered="false"
                @change="(val) => handleRoleChange(record as SpaceMemberListItem, val as SpaceMemberRole)"
              >
                <a-select-option :value="SpaceMemberRole.MEMBER">成员</a-select-option>
                <a-select-option :value="SpaceMemberRole.ADMIN">管理员</a-select-option>
              </a-select>
            </template>

            <template v-else-if="column.dataIndex === 'username'">
              <span class="text-gray-600 text-[13px]">{{ record.user?.username || '-' }}</span>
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
                        v-if="!isSelf(record as SpaceMemberListItem)"
                        key="dept"
                        @click="openAdjustDept(record as SpaceMemberListItem)"
                      >
                        调整部门
                      </a-menu-item>

                      <a-menu-item
                        v-if="isSelf(record as SpaceMemberListItem) && isCurrentOwner"
                        key="transferSelf"
                        @click="openTransferOwnerModal(null)"
                      >
                        转让空间所有权
                      </a-menu-item>

                      <a-menu-item
                        v-if="!isSelf(record as SpaceMemberListItem) && record.role !== SpaceMemberRole.OWNER"
                        key="resign"
                        danger
                        @click="handleResign(record as SpaceMemberListItem)"
                      >
                        操作离职
                      </a-menu-item>

                      <a-menu-item
                        v-if="isSelf(record as SpaceMemberListItem) && record.role !== SpaceMemberRole.OWNER"
                        key="quit"
                        danger
                        @click="handleQuitSpace(record as SpaceMemberListItem)"
                      >
                        退出空间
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

    <!-- 空间成员关联弹窗 -->
    <DepartmentEditModal
      v-model:visible="showDeptEditModal"
      :edit-data="editingDept"
      :parent-dept-id="addSubParentId"
      :department-tree="departmentTree"
      @success="emit('refresh-departments')"
    />

    <AdjustDepartmentModal
      v-model:visible="showAdjustDeptModal"
      :member="adjustingMember"
      :department-tree="departmentTree"
      @success="() => getList()"
    />

    <TransferOwnerModal
      v-model:visible="showTransferOwnerModal"
      :current-user-id="userStore.userInfo?.id"
      :pre-selected-member="transferTargetMember"
      @success="handleTransferSuccess"
    />
  </div>
</template>

<script lang="ts" setup>
import { ref, computed, h, watch } from 'vue'
import { message, Modal, type TableColumnType } from 'ant-design-vue'
import {
  TeamOutlined,
  EllipsisOutlined,
  ExclamationCircleOutlined,
} from '@ant-design/icons-vue'
import { to } from 'await-to-js'
import { useTable } from 'speed-components-ui/hooks'
import { space as spaceApi } from '@sk/api'
import {
  SpaceMemberRole,
  type SpaceDepartmentItem,
  type SpaceMemberListItem,
} from '@sk/types'
import { useUserStore } from '#sk-web/store/useUserStore'
import { useSpaceStore } from '#sk-web/store/useSpaceStore'
import UserHoverCard from '#sk-web/components/userHoverCard/index.vue'
import DepartmentTree from './components/DepartmentTree.vue'
import DepartmentEditModal from './components/DepartmentEditModal.vue'
import AdjustDepartmentModal from './components/AdjustDepartmentModal.vue'
import TransferOwnerModal from './components/TransferOwnerModal.vue'
import { useDeptPathMaps } from './composables/useDeptPathMaps'

const props = defineProps<{
  departmentTree: SpaceDepartmentItem[]
  selectedDeptId: string | null
  selectedDeptNode: SpaceDepartmentItem | null
}>()

const emit = defineEmits<{
  (e: 'update:selectedDeptId', val: string | null): void
  (e: 'update:selectedDeptNode', val: SpaceDepartmentItem | null): void
  (e: 'refresh-departments'): void
}>()

const userStore = useUserStore()
const spaceStore = useSpaceStore()

const isDirectOnly = ref(false)
const activeMemberCount = ref(0)

const currentDeptName = computed(() => props.selectedDeptNode?.name || '')

const { resolveMemberDeptText } = useDeptPathMaps(
  computed(() => props.departmentTree),
  computed(() => spaceStore.spaceInfo?.name),
)

const isSelf = (record: SpaceMemberListItem) => {
  return record.user?.id === userStore.userInfo?.id
}

const isCurrentOwner = computed(() => {
  if (
    spaceStore.spaceInfo?.owner_id &&
    userStore.userInfo?.id &&
    String(spaceStore.spaceInfo.owner_id) === String(userStore.userInfo.id)
  ) {
    return true
  }
  return dataSource.value.some((item) => isSelf(item) && item.role === SpaceMemberRole.OWNER)
})

const selectedRoleFilter = ref<SpaceMemberRole | 'all'>('all')

const roleFilterOptions = [
  { text: '全部', value: 'all' },
  { text: '所有者', value: SpaceMemberRole.OWNER },
  { text: '管理员', value: SpaceMemberRole.ADMIN },
  { text: '成员', value: SpaceMemberRole.MEMBER },
]

const columns = computed<TableColumnType<SpaceMemberListItem>[]>(() => [
  { title: '姓名', dataIndex: 'name', ellipsis: true },
  {
    title: '角色',
    dataIndex: 'role',
    width: 140,
    filters: roleFilterOptions,
    filterMultiple: false,
    filteredValue: [selectedRoleFilter.value],
  },
  { title: '用户名', dataIndex: 'username', width: 180 },
  { title: '操作', key: 'action', width: 80, align: 'right' },
])

const resolvedRolesParam = computed(() =>
  selectedRoleFilter.value === 'all' ? undefined : [selectedRoleFilter.value],
)

const fetchMemberList = async (pageParams: { page?: number; page_size?: number }) => {
  const res = await spaceApi.listSpaceMembers({
    ...pageParams,
    tab: 'member',
    department_id: props.selectedDeptId || undefined,
    is_direct: isDirectOnly.value,
    roles: resolvedRolesParam.value,
  })
  if (res.data?.extra?.active_member_count !== undefined) {
    activeMemberCount.value = res.data.extra.active_member_count
  }
  return res
}

const tableOptions = computed(() => ({
  autoFetch: false,
  extraParams: {
    department_id: props.selectedDeptId || undefined,
    is_direct: isDirectOnly.value,
    roles: resolvedRolesParam.value,
  },
}))

const {
  dataSource,
  loading,
  getList,
  pagination,
  handleTableChange: baseHandleTableChange,
} = useTable<SpaceMemberListItem>(fetchMemberList, tableOptions)

const handleTableChange = (
  pag: Parameters<typeof baseHandleTableChange>[0],
  filters: Record<string, (string | number | boolean)[] | null>,
  sorter: Parameters<typeof baseHandleTableChange>[2],
  extra: Parameters<typeof baseHandleTableChange>[3],
) => {
  const roleVal = filters?.role?.[0]
  selectedRoleFilter.value =
    roleVal && roleVal !== 'all' ? (roleVal as SpaceMemberRole) : 'all'
  baseHandleTableChange(pag, filters, sorter, extra)
}

const onSelectDepartment = (node: SpaceDepartmentItem) => {
  emit('update:selectedDeptId', node.id)
  emit('update:selectedDeptNode', node)
}

const onDirectToggle = () => {
  getList()
}

const handleRoleChange = async (record: SpaceMemberListItem, newRole: SpaceMemberRole) => {
  const [err] = await to(spaceApi.updateMemberRole(record.id, newRole))
  if (err) return
  record.role = newRole
  message.success('角色修改成功')
}

const handleResign = (record: SpaceMemberListItem) => {
  Modal.confirm({
    title: '确认将该成员操作离职？',
    icon: h(ExclamationCircleOutlined),
    content: `操作离职后，${record.user?.nickname || record.user?.username} 将退出空间并移至“已离职人员”列表。`,
    okText: '确定离职',
    okType: 'danger',
    cancelText: '取消',
    async onOk() {
      const [err] = await to(spaceApi.operateMemberResigned(record.id))
      if (err) return
      message.success('离职办理成功')
      getList()
      emit('refresh-departments')
    },
  })
}

const handleQuitSpace = (record: SpaceMemberListItem) => {
  Modal.confirm({
    title: '确认退出该空间？',
    icon: h(ExclamationCircleOutlined),
    content: '退出后你将无法继续访问该空间的内容，如需重新加入需由管理员再次邀请。',
    okText: '确认退出',
    okType: 'danger',
    cancelText: '取消',
    async onOk() {
      const [err] = await to(spaceApi.operateMemberResigned(record.id))
      if (err) return
      message.success('已退出空间')
      window.location.reload()
    },
  })
}

// 转让所有权弹窗
const showTransferOwnerModal = ref(false)
const transferTargetMember = ref<SpaceMemberListItem | null>(null)

const openTransferOwnerModal = (record: SpaceMemberListItem | null) => {
  transferTargetMember.value = record
  showTransferOwnerModal.value = true
}

const handleTransferSuccess = (exitSpace: boolean) => {
  spaceStore.checkSpaceAccess()
  if (exitSpace) {
    message.info('你已转让所有权并退出该空间')
    window.location.reload()
  } else {
    getList()
  }
}

// 部门增删改弹窗
const showDeptEditModal = ref(false)
const editingDept = ref<SpaceDepartmentItem | null>(null)
const addSubParentId = ref<string | null>(null)

const onAddSubDepartment = (parentId: string) => {
  editingDept.value = null
  addSubParentId.value = parentId
  showDeptEditModal.value = true
}

const onEditDepartment = (node: SpaceDepartmentItem) => {
  editingDept.value = node
  addSubParentId.value = null
  showDeptEditModal.value = true
}

const onDeleteDepartment = (node: SpaceDepartmentItem) => {
  Modal.confirm({
    title: `确定删除部门【${node.name}】？`,
    icon: h(ExclamationCircleOutlined),
    content: '删除后，该部门下人员将自动解除关联；若有子部门需先删除子部门。',
    okText: '确定删除',
    okType: 'danger',
    cancelText: '取消',
    async onOk() {
      const [err] = await to(spaceApi.deleteDepartment(node.id))
      if (err) return
      message.success('部门删除成功')
      if (props.selectedDeptId === node.id) {
        emit('update:selectedDeptId', null)
        emit('update:selectedDeptNode', null)
      }
      emit('refresh-departments')
    },
  })
}

// 调整部门弹窗
const showAdjustDeptModal = ref(false)
const adjustingMember = ref<SpaceMemberListItem | null>(null)

const openAdjustDept = (record: SpaceMemberListItem) => {
  adjustingMember.value = record
  showAdjustDeptModal.value = true
}

watch(
  () => props.selectedDeptId,
  (val) => {
    if (val !== undefined) {
      getList()
    }
  },
  { immediate: true },
)

defineExpose({
  refresh: () => getList(),
})
</script>
