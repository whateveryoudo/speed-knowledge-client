<template>
  <div class="flex flex-col h-full bg-white">
    <!-- 顶部主标题 -->
    <h2 class="text-[18px] font-semibold text-gray-900 m-0 mb-4 shrink-0">通讯录</h2>

    <!-- Tab 栏与操作栏 -->
    <div class="flex items-center justify-between gap-4 pb-4 shrink-0 flex-wrap">
      <div class="w-fit">
        <a-segmented
          v-model:value="activeTab"
          :options="tabOptions"
          @change="(val) => switchTab(val as TabKey)"
        >
          <template #label="{ payload }">
            <span class="inline-flex items-center gap-1.5 px-0.5">
              <span>{{ payload?.label }}</span>
              <span
                v-if="payload?.count && payload.count > 0"
                class="inline-flex items-center justify-center min-w-[18px] h-[18px] px-1.5 text-[11px] leading-none font-medium rounded-full"
                :class="
                  payload.key === 'approval'
                    ? 'bg-[var(--sd-red-6)] text-white'
                    : 'bg-[var(--ant-color-primary)] text-white'
                "
              >
                {{ payload.count > 99 ? '99+' : payload.count }}
              </span>
            </span>
          </template>
        </a-segmented>
      </div>

      <!-- 右侧操作栏 -->
      <div class="flex items-center gap-3">
        <a-tree-select
          v-if="activeTab === 'invite' || activeTab === 'approval'"
          v-model:value="flatDeptIds"
          :tree-data="departmentTree"
          :field-names="{ label: 'name', value: 'id', children: 'children' }"
          placeholder="筛选部门"
          multiple
          tree-checkable
          :max-tag-count="1"
          allow-clear
          tree-default-expand-all
          class="w-[210px]"
        />

        <SearchInput
          v-if="activeTab !== 'member'"
          v-model:value="searchInputValue"
          :placeholder="searchPlaceholder"
          class="w-[220px]"
          @search="handleSearch"
        />

        <!-- 空间成员操作栏 -->
        <template v-if="activeTab === 'member'">
          <a-button class="rounded-[6px]" @click="handleExport">导出</a-button>
          <a-dropdown placement="bottomRight">
            <a-button type="primary" class="rounded-[6px]">添加成员</a-button>
            <template #overlay>
              <a-menu class="min-w-[170px] rounded-[8px] py-1 shadow-md">
                <a-menu-item key="link" class="py-2 px-3 text-[13px]" @click="showInviteModal = true">
                  <div class="flex items-center gap-2">
                    <LinkOutlined class="text-[14px]" />
                    <span>链接邀请成员</span>
                  </div>
                </a-menu-item>
                <a-menu-item
                  key="email"
                  class="py-2 px-3 text-[13px]"
                  @click="showEmailInviteModal = true"
                >
                  <div class="flex items-center gap-2">
                    <MailOutlined class="text-[14px]" />
                    <span>邮箱邀请成员</span>
                  </div>
                </a-menu-item>
                <a-menu-item
                  key="batch"
                  class="py-2 px-3 text-[13px]"
                  @click="message.info('批量导入功能正在开发中')"
                >
                  <div class="flex items-center gap-2">
                    <ImportOutlined class="text-[14px]" />
                    <span>批量导入</span>
                  </div>
                </a-menu-item>
              </a-menu>
            </template>
          </a-dropdown>
        </template>

        <!-- 待加入邀请操作栏 -->
        <template v-else-if="activeTab === 'invite'">
          <a-button type="primary" class="rounded-[6px]" @click="showEmailInviteModal = true">
            <template #icon>
              <MailOutlined />
            </template>
            邮箱邀请成员
          </a-button>
        </template>

        <!-- 外部联系人操作栏 -->
        <template v-else-if="activeTab === 'external'">
          <a-button type="primary" class="rounded-[6px]" @click="handleAddExternal">
            <template #icon>
              <PlusOutlined />
            </template>
            添加外部联系人
          </a-button>
        </template>

        <!-- 已离职人员操作栏 -->
        <template v-else-if="activeTab === 'resigned' && resignedSelectedKeys.length > 0">
          <a-button
            danger
            class="rounded-[6px]"
            @click="externalResignedRef?.batchHardDelete()"
          >
            批量彻底删除 ({{ resignedSelectedKeys.length }})
          </a-button>
        </template>
      </div>
    </div>

    <!-- 主体区域：按 Tab 分发到对应子面板 -->
    <div
      class="flex-1 min-h-0 flex border border-solid border-[var(--sd-border-primary)] rounded-[8px] overflow-hidden bg-white"
    >
      <SpaceMemberPanel
        v-if="activeTab === 'member'"
        ref="memberPanelRef"
        :department-tree="departmentTree"
        v-model:selected-dept-id="selectedDeptId"
        v-model:selected-dept-node="selectedDeptNode"
        @refresh-departments="fetchDepartmentTree"
      />

      <DirectInviteTable
        v-else-if="activeTab === 'invite'"
        ref="directInviteRef"
        :space-id="spaceStore.spaceInfo?.id || ''"
        :space-name="spaceStore.spaceInfo?.name"
        :keyword="appliedKeyword"
        :department-ids="flatDeptIds"
        :department-tree="departmentTree"
        @update-counts="fetchPendingCounts"
      />

      <JoinApprovalTable
        v-else-if="activeTab === 'approval'"
        :space-id="spaceStore.spaceInfo?.id || ''"
        :space-name="spaceStore.spaceInfo?.name"
        :keyword="appliedKeyword"
        :department-ids="flatDeptIds"
        :department-tree="departmentTree"
        @update-counts="fetchPendingCounts"
      />

      <ExternalResignedTable
        v-else
        ref="externalResignedRef"
        :tab="activeTab"
        :keyword="appliedKeyword"
        :department-tree="departmentTree"
        @selection-change="(keys) => (resignedSelectedKeys = keys)"
      />
    </div>

    <!-- 邀请与添加弹窗 -->
    <AddMemberModal
      v-model:visible="showAddMemberModal"
      :department-tree="departmentTree"
      @success="handleAddMemberSuccess"
    />

    <OrgInviteModal
      v-model:visible="showInviteModal"
      org-type="space"
      :org-id="spaceStore.spaceInfo?.id || ''"
      :org-name="spaceStore.spaceInfo?.name"
      :default-dept-id="selectedDeptId"
      :department-tree="departmentTree"
    />

    <OrgDirectInviteModal
      v-model:visible="showEmailInviteModal"
      org-type="space"
      :org-id="spaceStore.spaceInfo?.id || ''"
      :default-dept-id="activeTab === 'member' ? selectedDeptId : (flatDeptIds[0] ?? null)"
      :department-tree="departmentTree"
      @success="handleDirectInviteSuccess"
    />
  </div>
</template>

<script lang="ts" setup>
import { ref, computed, onMounted, reactive, watch } from 'vue'
import { message } from 'ant-design-vue'
import {
  PlusOutlined,
  LinkOutlined,
  MailOutlined,
  ImportOutlined,
} from '@ant-design/icons-vue'
import { to } from 'await-to-js'
import { space as spaceApi, orgInvitation as orgInvitationApi } from '@sk/api'
import type { SpaceDepartmentItem, OrgPendingCountsResponse } from '@sk/types'
import { useSpaceStore } from '#sk-web/store/useSpaceStore'
import SpaceMemberPanel from './SpaceMemberPanel.vue'
import DirectInviteTable from './DirectInviteTable.vue'
import JoinApprovalTable from './JoinApprovalTable.vue'
import ExternalResignedTable from './ExternalResignedTable.vue'
import AddMemberModal from './components/AddMemberModal.vue'
import OrgInviteModal from '#sk-web/components/business/org/OrgInviteModal.vue'
import OrgDirectInviteModal from '#sk-web/components/business/org/OrgDirectInviteModal.vue'

defineOptions({
  name: 'SpaceContactsPage',
})

type TabKey = 'member' | 'invite' | 'approval' | 'external' | 'resigned'

const spaceStore = useSpaceStore()

const activeTab = ref<TabKey>('member')
const searchInputValue = ref('')
const appliedKeyword = ref('')
const flatDeptIds = ref<string[]>([])
const resignedSelectedKeys = ref<string[]>([])

const departmentTree = ref<SpaceDepartmentItem[]>([])
const selectedDeptId = ref<string | null>(null)
const selectedDeptNode = ref<SpaceDepartmentItem | null>(null)

const memberPanelRef = ref<InstanceType<typeof SpaceMemberPanel> | null>(null)
const directInviteRef = ref<InstanceType<typeof DirectInviteTable> | null>(null)
const externalResignedRef = ref<InstanceType<typeof ExternalResignedTable> | null>(null)

const showInviteModal = ref(false)
const showEmailInviteModal = ref(false)
const showAddMemberModal = ref(false)

const pendingCounts = reactive<OrgPendingCountsResponse>({
  direct_invite_count: 0,
  join_request_count: 0,
})

const tabOptions = computed(() => {
  const options = [
    {
      value: 'member' as TabKey,
      payload: { key: 'member' as TabKey, label: '空间成员', count: 0 },
    },
  ]

  if (spaceStore.isSpaceAdmin) {
    options.push(
      {
        value: 'invite' as TabKey,
        payload: {
          key: 'invite' as TabKey,
          label: '待加入邀请',
          count: pendingCounts.direct_invite_count,
        },
      },
      {
        value: 'approval' as TabKey,
        payload: {
          key: 'approval' as TabKey,
          label: '待审批',
          count: pendingCounts.join_request_count,
        },
      },
    )
  }

  options.push(
    {
      value: 'external' as TabKey,
      payload: { key: 'external' as TabKey, label: '外部联系人', count: 0 },
    },
    {
      value: 'resigned' as TabKey,
      payload: { key: 'resigned' as TabKey, label: '已离职人员', count: 0 },
    },
  )

  return options
})

const searchPlaceholder = computed(() => {
  if (activeTab.value === 'invite') return '搜索受邀邮箱'
  if (activeTab.value === 'approval') return '搜索申请人姓名/用户名'
  if (activeTab.value === 'external') return '搜索外部联系人'
  return '搜索已离职人员'
})

const fetchPendingCounts = async () => {
  const spaceId = spaceStore.spaceInfo?.id
  if (!spaceId || !spaceStore.isSpaceAdmin) return
  const [err, res] = await to(orgInvitationApi.getPendingCounts('space', spaceId))
  if (!err && res?.data) {
    pendingCounts.direct_invite_count = res.data.direct_invite_count ?? 0
    pendingCounts.join_request_count = res.data.join_request_count ?? 0
  }
}

const fetchDepartmentTree = async () => {
  const [err, res] = await to(spaceApi.getDepartmentTree())
  if (err) return
  departmentTree.value = res?.data || []
  if (!selectedDeptId.value && departmentTree.value.length > 0) {
    const root = departmentTree.value[0]
    selectedDeptId.value = root.id
    selectedDeptNode.value = root
  }
}

const switchTab = (tab: TabKey) => {
  activeTab.value = tab
  searchInputValue.value = ''
  appliedKeyword.value = ''
  flatDeptIds.value = []
  resignedSelectedKeys.value = []
}

const handleSearch = (val?: string) => {
  appliedKeyword.value = (val ?? searchInputValue.value).trim()
}

const handleDirectInviteSuccess = () => {
  fetchPendingCounts()
  directInviteRef.value?.refresh()
}

const handleAddMemberSuccess = () => {
  memberPanelRef.value?.refresh()
  fetchDepartmentTree()
}

const handleAddExternal = () => {
  message.info('添加外部联系人功能待开发')
}

const handleExport = () => {
  message.info('导出通讯录功能建设中')
}

watch(
  () => spaceStore.spaceInfo?.id,
  (spaceId) => {
    if (spaceId) {
      fetchPendingCounts()
    }
  },
  { immediate: true },
)

onMounted(() => {
  fetchDepartmentTree()
})
</script>

<style lang="less" scoped>
:deep(.member-table .ant-table) {
  min-height: 450px;
}
</style>
