<template>
  <div class="flex-1 flex flex-col min-w-0 h-full p-5 overflow-hidden">
    <div class="pb-3 flex items-center justify-between shrink-0">
      <div class="flex items-center gap-2">
        <span class="text-[16px] font-medium text-gray-900">待审批</span>
        <span
          class="inline-flex items-center gap-1 text-[12px] text-gray-500 bg-gray-100 px-2 py-0.5 rounded-full ml-1"
        >
          <TeamOutlined class="text-[11px]" />
          {{ pagination.total || dataSource.length }}
        </span>
      </div>
    </div>

    <div class="flex-1 overflow-y-auto">
      <a-table
        row-key="id"
        :columns="columns"
        :data-source="dataSource"
        :loading="loading"
        :pagination="{
          ...pagination,
          hideOnSinglePage: true,
        }"
        :scroll="{ x: 720 }"
        class="member-table"
        @change="handleTableChange"
      >
        <template #bodyCell="{ column, record }">
          <template v-if="column.dataIndex === 'applicant'">
            <UserHoverCard
              :avatar="record.applicant_user?.avatar"
              :title="record.applicant_user?.nickname || record.applicant_user?.username || '-'"
              :subtitle="record.applicant_user?.username ? `@${record.applicant_user.username}` : undefined"
              :dept-text="resolveDeptPathById(record.department_id, record.department_name)"
            >
              <div class="inline-flex items-center gap-3 cursor-pointer max-w-full">
                <a-avatar
                  :src="resolveSpaceIconUrl(record.applicant_user?.avatar, AvatarDef)"
                  class="shrink-0"
                  size="small"
                >
                  {{ (record.applicant_user?.nickname || record.applicant_user?.username || 'U')[0].toUpperCase() }}
                </a-avatar>
                <span class="text-[14px] text-gray-900 font-medium truncate">
                  {{ record.applicant_user?.nickname || record.applicant_user?.username || '-' }}
                </span>
              </div>
            </UserHoverCard>
          </template>

          <template v-else-if="column.dataIndex === 'invite_role'">
            <span class="text-[13px] text-gray-700 bg-gray-100 px-2 py-0.5 rounded inline-block">
              {{ formatOrgRoleLabel(record.role) }}
            </span>
          </template>

          <template v-else-if="column.dataIndex === 'invite_dept'">
            <span
              v-if="record.department_name"
              class="text-[12px] text-gray-600 bg-gray-100 px-2 py-0.5 rounded inline-block"
            >
              {{ record.department_name }}
            </span>
            <span v-else class="text-gray-400 text-[12px]">空间根目录</span>
          </template>

          <template v-else-if="column.dataIndex === 'apply_message'">
            <span class="text-[13px] text-gray-600" :title="record.apply_message || ''">
              {{ record.apply_message || '-' }}
            </span>
          </template>

          <template v-else-if="column.key === 'action'">
            <div class="flex items-center justify-end gap-2">
              <a-button
                type="link"
                size="small"
                class="px-1!"
                :loading="auditingRequestId === record.id"
                @click="handleAuditRequest(record as OrgJoinRequestItem, 'approved')"
              >
                同意
              </a-button>
              <a-button
                type="link"
                size="small"
                danger
                class="px-1!"
                :loading="auditingRequestId === record.id"
                @click="handleAuditRequest(record as OrgJoinRequestItem, 'rejected')"
              >
                拒绝
              </a-button>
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
import { TeamOutlined, ExclamationCircleOutlined } from '@ant-design/icons-vue'
import { to } from 'await-to-js'
import { useTable } from 'speed-components-ui/hooks'
import { orgInvitation as orgInvitationApi } from '@sk/api'
import {
  SpaceMemberRole,
  type OrgJoinRequestItem,
  type SpaceDepartmentItem,
} from '@sk/types'
import { resolveSpaceIconUrl } from '#sk-web/plugins/editorApis'
import AvatarDef from '#sk-web/assets/images/avatar_def.png'
import UserHoverCard from './components/UserHoverCard.vue'
import { useDeptPathMaps } from './composables/useDeptPathMaps'

const props = defineProps<{
  spaceId: string
  spaceName?: string
  keyword?: string
  departmentIds?: string[]
  departmentTree: SpaceDepartmentItem[]
}>()

const emit = defineEmits<{
  (e: 'update-counts'): void
}>()

const auditingRequestId = ref<string | null>(null)
const { resolveDeptPathById } = useDeptPathMaps(
  computed(() => props.departmentTree),
  computed(() => props.spaceName),
)

const formatOrgRoleLabel = (role?: string) => {
  if (role === SpaceMemberRole.OWNER) return '所有者'
  if (role === SpaceMemberRole.ADMIN) return '管理员'
  return '普通成员'
}

const columns: TableColumnType<OrgJoinRequestItem>[] = [
  { title: '申请人', dataIndex: 'applicant', ellipsis: true },
  { title: '申请角色', dataIndex: 'invite_role', width: 120 },
  { title: '申请部门', dataIndex: 'invite_dept', width: 150 },
  { title: '申请附言', dataIndex: 'apply_message', ellipsis: true },
  {
    title: '申请时间',
    dataIndex: 'created_at',
    width: 170,
    customRender: ({ text }) => (text ? new Date(text).toLocaleString() : '-'),
  },
  { title: '操作', key: 'action', width: 130, align: 'right' },
]

const fetchJoinRequests = async (pageParams: { page?: number; page_size?: number }) => {
  if (!props.spaceId) {
    return {
      success: true,
      errCode: 0,
      errMessage: 'success',
      data: { items: [], total: 0, page: 1, page_size: 10 },
    }
  }
  return orgInvitationApi.listJoinRequests('space', props.spaceId, {
    ...pageParams,
    status: 'pending',
    keyword: props.keyword?.trim() || undefined,
    department_ids: props.departmentIds?.length ? props.departmentIds : undefined,
  })
}

const tableOptions = computed(() => ({
  autoFetch: false,
  extraParams: {
    keyword: props.keyword?.trim() || undefined,
    department_ids: props.departmentIds?.length ? props.departmentIds : undefined,
  },
}))

const { dataSource, loading, getList, pagination, handleTableChange } = useTable(
  fetchJoinRequests,
  tableOptions,
)

const handleAuditRequest = (record: OrgJoinRequestItem, status: 'approved' | 'rejected') => {
  const applicantName =
    record.applicant_user?.nickname || record.applicant_user?.username || '该用户'

  if (status === 'rejected') {
    Modal.confirm({
      title: '确认拒绝该加入申请？',
      icon: h(ExclamationCircleOutlined),
      content: `拒绝后，${applicantName} 本次通过链接发起的加入申请将被驳回。`,
      okText: '确认拒绝',
      okType: 'danger',
      cancelText: '取消',
      async onOk() {
        auditingRequestId.value = record.id
        const [err] = await to(orgInvitationApi.auditJoinRequest(record.id, 'rejected'))
        auditingRequestId.value = null
        if (err) return
        message.success('已拒绝该申请')
        getList(false)
        emit('update-counts')
      },
    })
    return
  }

  Modal.confirm({
    title: '确认同意加入空间？',
    icon: h(ExclamationCircleOutlined),
    content: `同意后，${applicantName} 将正式成为空间成员。`,
    okText: '同意加入',
    cancelText: '取消',
    async onOk() {
      auditingRequestId.value = record.id
      const [err] = await to(orgInvitationApi.auditJoinRequest(record.id, 'approved'))
      auditingRequestId.value = null
      if (err) return
      message.success(`已同意 ${applicantName} 加入空间`)
      getList(false)
      emit('update-counts')
    },
  })
}

watch(
  () => [props.spaceId, props.keyword, props.departmentIds],
  () => {
    if (props.spaceId) {
      getList()
    }
  },
)

onMounted(() => {
  if (props.spaceId) {
    getList()
  }
})
</script>
