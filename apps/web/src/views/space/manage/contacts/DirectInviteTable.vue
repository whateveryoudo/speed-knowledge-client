<template>
  <div class="flex-1 flex flex-col min-w-0 h-full p-5 overflow-hidden">
    <div class="pb-3 flex items-center justify-between shrink-0">
      <div class="flex items-center gap-2">
        <span class="text-[16px] font-medium text-gray-900">待加入邀请</span>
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
          <template v-if="column.dataIndex === 'invitee'">
            <UserHoverCard
              :avatar="record.invitee_user?.avatar"
              :title="
                record.invitee_user?.nickname ||
                record.invitee_user?.username ||
                record.invitee_email ||
                '-'
              "
              :subtitle="record.invitee_user ? record.invitee_email : '尚未注册平台账号'"
              :dept-text="resolveDeptPathById(record.department_id, record.department_name)"
            >
              <div class="inline-flex items-center gap-3 cursor-pointer max-w-full">
                <a-avatar
                  :src="resolveSpaceIconUrl(record.invitee_user?.avatar, AvatarDef)"
                  class="shrink-0"
                  size="small"
                >
                  {{ (record.invitee_user?.nickname || record.invitee_email || 'U')[0].toUpperCase() }}
                </a-avatar>
                <div class="flex items-center gap-1.5 min-w-0">
                  <span class="text-[14px] text-gray-900 font-medium truncate">
                    {{ record.invitee_email }}
                  </span>
                  <span
                    v-if="record.invitee_user"
                    class="text-[11px] text-[var(--ant-color-primary)] bg-[var(--ant-color-primary-bg)] px-1.5 py-0.2 rounded shrink-0"
                  >
                    已注册
                  </span>
                  <span
                    v-else
                    class="text-[11px] text-[var(--sd-text-caption)] bg-[var(--sd-grey-2)] px-1.5 py-0.2 rounded shrink-0"
                  >
                    未注册
                  </span>
                </div>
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

          <template v-else-if="column.dataIndex === 'inviter'">
            <span class="text-[13px] text-gray-600">
              {{ record.inviter?.nickname || record.inviter?.username || '-' }}
            </span>
          </template>

          <template v-else-if="column.dataIndex === 'invite_status'">
            <div class="flex flex-col gap-0.5">
              <span
                v-if="record.is_expired"
                class="inline-flex items-center gap-1.5 text-[13px] text-[var(--ant-color-warning)]"
              >
                <span class="w-1.5 h-1.5 rounded-full bg-[var(--ant-color-warning)]"></span>
                待重发
              </span>
              <span
                v-else
                class="inline-flex items-center gap-1.5 text-[13px] text-[var(--ant-color-info)]"
              >
                <span class="w-1.5 h-1.5 rounded-full bg-[var(--ant-color-info)]"></span>
                待确认
              </span>
              <span class="text-[11px] text-gray-400">
                {{ formatInviteTimeHint(record as OrgDirectInviteItem) }}
              </span>
            </div>
          </template>

          <template v-else-if="column.key === 'action'">
            <div class="flex items-center justify-end gap-2">
              <a-button
                type="link"
                size="small"
                class="px-1!"
                :loading="resendingInviteId === record.id"
                @click="handleResendInvite(record as OrgDirectInviteItem)"
              >
                重发
              </a-button>
              <a-button
                type="link"
                size="small"
                danger
                class="px-1!"
                @click="handleCancelInvite(record as OrgDirectInviteItem)"
              >
                撤销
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
  type OrgDirectInviteItem,
  type SpaceDepartmentItem,
} from '@sk/types'
import { transformDatatimeToRecentText } from '@sk/utils'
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

const resendingInviteId = ref<string | null>(null)
const { resolveDeptPathById } = useDeptPathMaps(
  computed(() => props.departmentTree),
  computed(() => props.spaceName),
)

const formatOrgRoleLabel = (role?: string) => {
  if (role === SpaceMemberRole.OWNER) return '所有者'
  if (role === SpaceMemberRole.ADMIN) return '管理员'
  return '普通成员'
}

const formatInviteTimeHint = (record: OrgDirectInviteItem) => {
  if (record.is_expired) {
    return '链接已超 7 天失效'
  }
  const sentText = transformDatatimeToRecentText(record.updated_at || record.created_at)
  return sentText ? `${sentText}发出` : '-'
}

const columns: TableColumnType<OrgDirectInviteItem>[] = [
  { title: '被邀请邮箱', dataIndex: 'invitee', ellipsis: true },
  { title: '分配角色', dataIndex: 'invite_role', width: 120 },
  { title: '预分配部门', dataIndex: 'invite_dept', width: 160 },
  { title: '邀请人', dataIndex: 'inviter', width: 140 },
  { title: '状态 / 发送时间', dataIndex: 'invite_status', width: 170 },
  { title: '操作', key: 'action', width: 130, align: 'right' },
]

const fetchDirectInvites = async (pageParams: { page?: number; page_size?: number }) => {
  if (!props.spaceId) {
    return {
      success: true,
      errCode: 0,
      errMessage: 'success',
      data: { items: [], total: 0, page: 1, page_size: 10 },
    }
  }
  return orgInvitationApi.listDirectInvites('space', props.spaceId, {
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
  fetchDirectInvites,
  tableOptions,
)

const handleResendInvite = async (record: OrgDirectInviteItem) => {
  resendingInviteId.value = record.id
  const [err] = await to(orgInvitationApi.resendDirectInvite(record.id))
  resendingInviteId.value = null
  if (err) return
  message.success(`已向 ${record.invitee_email} 重新发送邀请邮件`)
  getList(false)
}

const handleCancelInvite = (record: OrgDirectInviteItem) => {
  Modal.confirm({
    title: '确认撤销该邀请？',
    icon: h(ExclamationCircleOutlined),
    content: `撤销后，${record.invitee_email} 将无法再通过此前发送的邀请链接加入空间。`,
    okText: '确认撤销',
    okType: 'danger',
    cancelText: '取消',
    async onOk() {
      const [err] = await to(orgInvitationApi.cancelDirectInvite(record.id))
      if (err) return
      message.success('已撤销邀请')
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

defineExpose({
  refresh: () => getList(),
})
</script>
