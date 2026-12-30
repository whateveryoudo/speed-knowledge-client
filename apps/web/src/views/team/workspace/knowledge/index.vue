<template>
  <div class="flex flex-col gap-6">
    <!-- 管理员玩法 Banner -->
    <div
      class="admin-banner rounded-lg border border-dashed border-[#d9d9d9] bg-white px-5 py-3 text-center text-[13px] text-[var(--sd-text-caption)] flex items-center justify-center gap-3"
    >
      <span>管理员可以添加自定义内容，向全体团队成员展示</span>
      <a href="javascript:void(0)" class="text-[#1677ff] hover:underline flex items-center gap-1">
        了解更多玩法
        <RightOutlined class="text-[10px]" />
      </a>
    </div>

    <!-- 知识库操作头部 -->
    <div class="flex items-center justify-between">
      <h2 class="text-[16px] font-semibold text-[var(--sd-text-grey-900)] m-0">
        知识库
      </h2>

      <div class="flex items-center gap-3">
        <a-input
          v-model:value="searchKeyword"
          placeholder="搜索"
          allow-clear
          class="w-[200px] rounded-md"
          @pressEnter="handleSearch"
          @input="handleSearch"
        >
          <template #prefix>
            <SearchOutlined class="text-[var(--sd-text-caption)]" />
          </template>
        </a-input>

        <!-- 新建下拉按钮 (新建知识库 / 新建分组) -->
        <a-dropdown :trigger="['click']" placement="bottomRight">
          <a-button
            class="rounded-md border border-solid border-[var(--ant-color-success)] text-[var(--ant-color-success)] hover:border-[var(--ant-color-success-hover)] hover:text-[var(--ant-color-success-hover)] hover:bg-[var(--ant-color-success-bg)] flex items-center gap-1.5 px-3 h-[32px] transition-colors"
          >
            <PlusOutlined class="text-[13px]" />
            <DownOutlined class="text-[10px]" />
          </a-button>
          <template #overlay>
            <a-menu class="min-w-[120px]" @click="handleActionMenuClick">
              <a-menu-item key="knowledge" class="py-1.5 text-[13px]">
                新建知识库
              </a-menu-item>
              <a-menu-divider />
              <a-menu-item key="group" class="py-1.5 text-[13px]">
                新建分组
              </a-menu-item>
            </a-menu>
          </template>
        </a-dropdown>

        <!-- 视图模式切换 -->
        <div
          class="flex items-center border border-solid border-[var(--ant-color-border)] rounded-md bg-[var(--ant-color-bg-container)] p-0.5"
        >
          <a-tooltip title="卡片视图">
            <a-button
              type="text"
              size="small"
              class="view-toggle-btn"
              :class="{ 'is-active': viewMode === 'card' }"
              @click="viewMode = 'card'"
            >
              <AppstoreOutlined />
            </a-button>
          </a-tooltip>
          <a-divider type="vertical" class="mx-0.5 h-[14px]" />
          <a-tooltip title="列表视图">
            <a-button
              type="text"
              size="small"
              class="view-toggle-btn"
              :class="{ 'is-active': viewMode === 'list' }"
              @click="viewMode = 'list'"
            >
              <BarsOutlined />
            </a-button>
          </a-tooltip>
        </div>
      </div>
    </div>

    <!-- 通用知识库分组列表（支持卡片/列表、拖拽、重命名、空分组占位等） -->
    <KnowledgeGroupList
      v-if="viewMode === 'card'"
      ref="groupListRef"
      scope-type="team"
      :keyword="searchKeyword"
      :team-id="teamDetail?.id"
      :team-slug="teamSlug"
      @knowledge-created="handleKnowledgeCreated"
    />

    <!-- 列表视图 -->
    <TeamKnowledgeTableList
      v-else
      ref="tableListRef"
      :keyword="searchKeyword"
      :team-id="teamDetail?.id"
    />

    <!-- 新建知识库弹窗 -->
    <AddKnowledge
      :open="openAddKnowledge"
      :defaultTeamId="teamDetail?.id"
      @update:open="(v: boolean) => (openAddKnowledge = v)"
      @ok="handleKnowledgeCreated"
    />
  </div>
</template>

<script setup lang="ts">
import { nextTick, ref, watch } from 'vue'
import {
  AppstoreOutlined,
  BarsOutlined,
  DownOutlined,
  PlusOutlined,
  RightOutlined,
  SearchOutlined,
} from '@ant-design/icons-vue'
import { debounce } from 'lodash-es'
import type { TeamDetail } from '@sk/types'
import AddKnowledge from '../../../dashboard/components/addMenu/AddKnowledge.vue'
import KnowledgeGroupList from '../../../dashboard/components/knowledgeGroupList/index.vue'
import TeamKnowledgeTableList from '../../components/TeamKnowledgeTableList.vue'

defineOptions({
  name: 'TeamWorkspaceKnowledge',
})

defineProps<{
  teamDetail: TeamDetail | null
  teamSlug: string
}>()

const emit = defineEmits<{
  (e: 'refresh-team'): void
}>()

const TEAM_DETAIL_VIEW_MODE_KEY = 'sk_team_detail_view_mode'

const readInitialViewMode = (): 'card' | 'list' => {
  const stored = localStorage.getItem(TEAM_DETAIL_VIEW_MODE_KEY)
  return stored === 'list' ? 'list' : 'card'
}

const groupListRef = ref<InstanceType<typeof KnowledgeGroupList> | null>(null)
const tableListRef = ref<InstanceType<typeof TeamKnowledgeTableList> | null>(null)
const searchKeyword = ref('')
const viewMode = ref<'card' | 'list'>(readInitialViewMode())
const openAddKnowledge = ref(false)

watch(viewMode, (v) => {
  localStorage.setItem(TEAM_DETAIL_VIEW_MODE_KEY, v)
})

const handleSearch = debounce(() => {
  if (viewMode.value === 'card') {
    groupListRef.value?.refresh()
  } else {
    tableListRef.value?.refresh()
  }
}, 300)

const handleActionMenuClick = async ({ key }: { key: string | number }) => {
  if (key === 'knowledge') {
    openAddKnowledge.value = true
  } else if (key === 'group') {
    if (viewMode.value !== 'card') {
      viewMode.value = 'card'
      await nextTick()
    }
    groupListRef.value?.createGroup()
  }
}

const handleKnowledgeCreated = () => {
  groupListRef.value?.refresh()
  tableListRef.value?.refresh()
  emit('refresh-team')
}
</script>

<style scoped>
.view-toggle-btn {
  color: var(--sd-text-caption);
  padding: 2px 6px;
  height: 24px;
}

.view-toggle-btn.is-active {
  background-color: var(--sd-bg-primary-hover);
  color: var(--sd-text-grey-900);
}
</style>
