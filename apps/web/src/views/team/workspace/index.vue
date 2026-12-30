<template>
  <div class="team-workspace-container flex flex-col h-full bg-[#fbfbfb]">
    <!-- 顶部团队导航头 -->
    <div
      class="team-header-bar flex items-center justify-between px-6 py-3 bg-white border-0 border-b border-solid border-[var(--sd-border-light)] shrink-0"
    >
      <!-- 左侧：团队信息与 Tab 切换 -->
      <div class="flex items-center gap-6">
        <div class="flex items-center gap-2">
          <TeamAvatar :icon="teamDetail?.icon" :size="32" />
          <span class="text-[16px] font-semibold text-[var(--sd-text-grey-900)]">
            {{ teamDetail?.name || '团队' }}
          </span>
          <LockOutlined
            v-if="teamDetail?.visibility !== TeamVisibility.PUBLIC"
            class="text-[12px] text-[var(--sd-text-caption)]"
          />
          <button
            type="button"
            class="star-btn border-none bg-transparent cursor-pointer text-[var(--sd-text-caption)] hover:text-[#faad14] p-0 flex items-center"
            @click="isStarred = !isStarred"
          >
            <StarFilled v-if="isStarred" class="text-[#faad14] text-[15px]" />
            <StarOutlined v-else class="text-[15px]" />
          </button>
        </div>

        <!-- 顶部子路由 Tab 导航（无背景，仅高亮文字） -->
        <div class="team-nav-tabs flex items-center gap-1">
          <button
            v-for="tab in tabs"
            :key="tab.key"
            type="button"
            :class="[
              'tab-btn px-3 py-1.5 text-[14px] border-none bg-transparent cursor-pointer transition-colors',
              activeTab === tab.key
                ? 'text-[var(--sd-text-primary)] font-medium'
                : 'text-[var(--sd-text-caption)] hover:text-[var(--sd-text-grey-900)]',
            ]"
            @click="switchTab(tab.key)"
          >
            {{ tab.label }}
          </button>
        </div>
      </div>

      <!-- 右侧：设置按钮 -->
      <div class="flex items-center gap-2">
        <a-dropdown :trigger="['click']" placement="bottomRight">
          <a-button type="text" class="setting-btn">
            <template #icon>
              <SettingOutlined class="text-[16px] text-[var(--sd-text-caption)]" />
            </template>
          </a-button>
          <template #overlay>
            <a-menu>
              <a-menu-item key="edit" @click="openEditModal = true">
                编辑团队信息
              </a-menu-item>
              <a-menu-item key="back" @click="router.push('/dashboard/team')">
                返回团队列表
              </a-menu-item>
            </a-menu>
          </template>
        </a-dropdown>
      </div>
    </div>

    <!-- 主体子路由内容滚动区 -->
    <div class="flex-1 overflow-y-auto p-6 w-full">
      <router-view v-slot="{ Component }">
        <component
          :is="Component"
          :key="teamSlug"
          :team-detail="teamDetail"
          :team-slug="teamSlug"
          @refresh-team="fetchTeamDetail"
        />
      </router-view>
    </div>

    <!-- 编辑团队弹窗 -->
    <EditTeamModal v-model:open="openEditModal" :team="teamDetail" @success="fetchTeamDetail" />
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import {
  LockOutlined,
  SettingOutlined,
  StarFilled,
  StarOutlined,
} from '@ant-design/icons-vue'
import to from 'await-to-js'
import { team as teamApi } from '@sk/api'
import { TeamVisibility, type TeamDetail } from '@sk/types'
import EditTeamModal from '../components/EditTeamModal.vue'
import TeamAvatar from '../components/TeamAvatar.vue'

defineOptions({
  name: 'TeamWorkspace',
})

type ActiveTabKey = 'knowledge' | 'activities' | 'topics' | 'members'

const route = useRoute()
const router = useRouter()

const teamSlug = computed(() => route.params.team_slug as string)
const teamDetail = ref<TeamDetail | null>(null)
const isStarred = ref(false)
const openEditModal = ref(false)

const tabs: { key: ActiveTabKey; label: string }[] = [
  { key: 'knowledge', label: '知识库' },
  { key: 'activities', label: '动态' },
  { key: 'topics', label: '话题' },
  { key: 'members', label: '成员' },
]

const validTabKeys = new Set<ActiveTabKey>(tabs.map((t) => t.key))

const activeTab = computed<ActiveTabKey>(() => {
  const seg = route.path.split('/').pop()
  if (seg && validTabKeys.has(seg as ActiveTabKey)) {
    return seg as ActiveTabKey
  }
  return 'knowledge'
})

const switchTab = (key: ActiveTabKey) => {
  if (activeTab.value === key || !teamSlug.value) return
  router.push(`/dashboard/team/${teamSlug.value}/${key}`)
}

const fetchTeamDetail = async () => {
  if (!teamSlug.value) return
  const [error, res] = await to(teamApi.getTeamDetail(teamSlug.value))
  if (!error && res.data) {
    teamDetail.value = res.data
  }
}

watch(teamSlug, (newSlug) => {
  if (newSlug) {
    fetchTeamDetail()
  }
})

onMounted(() => {
  fetchTeamDetail()
})
</script>
