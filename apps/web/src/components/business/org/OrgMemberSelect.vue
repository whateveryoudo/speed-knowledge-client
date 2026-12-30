<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { CloseOutlined, SearchOutlined } from '@ant-design/icons-vue'
import { useDebounceFn } from '@vueuse/core'
import { to } from 'await-to-js'
import { space as spaceApi } from '@sk/api'
import { SpaceMemberRole } from '@sk/types'
import type {
  SpaceDepartmentItem,
  SpaceMemberListItem,
  SpaceMemberUserBrief,
} from '@sk/types'
import UserAvatar from '#sk-web/components/userAvatar/index.vue'
import SubDepartmentIcon from '#sk-web/assets/images/sub_department.svg'

defineOptions({
  name: 'OrgMemberSelect',
})

const props = withDefaults(
  defineProps<{
    userIds: number[]
    deptIds: string[]
    userMap: Record<number, SpaceMemberUserBrief>
    deptMap: Record<string, SpaceDepartmentItem>
    disabledUserIds?: number[]
    disabledLabel?: string
    placeholder?: string
  }>(),
  {
    disabledUserIds: () => [],
    disabledLabel: '已在团队中',
    placeholder: '输入人员名字搜索添加，可搜空间成员或外部联系人',
  },
)

const emit = defineEmits<{
  (e: 'update:userIds', val: number[]): void
  (e: 'update:deptIds', val: string[]): void
  (e: 'cacheUsers', users: SpaceMemberUserBrief[]): void
}>()

const searchOptions = ref<SpaceMemberListItem[]>([])
const searchFetching = ref(false)

const isUserDisabled = (userId?: number) =>
  userId !== undefined && props.disabledUserIds.includes(userId)

const selectedDepts = computed<SpaceDepartmentItem[]>(() =>
  props.deptIds
    .map((id) => props.deptMap[id])
    .filter((d): d is SpaceDepartmentItem => Boolean(d)),
)

const getUserAccountLabel = (userId: number) => {
  const user = props.userMap[userId]
  return user?.username || user?.nickname || String(userId)
}

/**
 * Merge search results with already-selected users from the directory panel
 * so a-select always renders proper labels/tags for every selected user ID.
 */
const mergedSelectOptions = computed<SpaceMemberListItem[]>(() => {
  const seen = new Set<number>()
  const list: SpaceMemberListItem[] = []
  for (const item of searchOptions.value) {
    if (!seen.has(item.user.id)) {
      seen.add(item.user.id)
      list.push(item)
    }
  }
  for (const uid of props.userIds) {
    if (!seen.has(uid) && props.userMap[uid]) {
      seen.add(uid)
      list.push({
        id: `selected-${uid}`,
        role: SpaceMemberRole.MEMBER,
        user: props.userMap[uid],
        created_at: '',
        department_names: [],
      })
    }
  }
  return list
})

const fetchCandidates = async (keyword = '') => {
  searchFetching.value = true
  try {
    const [err, res] = await to(
      spaceApi.listSpaceMembers({
        tab: 'member',
        roles: [
          SpaceMemberRole.OWNER,
          SpaceMemberRole.ADMIN,
          SpaceMemberRole.MEMBER,
          SpaceMemberRole.EXTERNAL,
        ],
        keyword: keyword.trim() || undefined,
        page: 1,
        page_size: 30,
      }),
    )
    if (!err && res?.data?.items) {
      searchOptions.value = res.data.items
      emit(
        'cacheUsers',
        res.data.items.map((item) => item.user),
      )
    }
  } finally {
    searchFetching.value = false
  }
}

const debouncedSearch = useDebounceFn((val: string) => {
  fetchCandidates(val)
}, 250)

const handleUserIdsChange = (val: number[]) => {
  emit('update:userIds', val)
}

const removeSelectedDept = (deptId: string) => {
  emit(
    'update:deptIds',
    props.deptIds.filter((id) => id !== deptId),
  )
}

onMounted(() => {
  fetchCandidates('')
})
</script>

<template>
  <div class="flex-1 min-h-0 overflow-y-auto">
    <!-- Selected department chips -->
    <div v-if="selectedDepts.length > 0" class="flex flex-wrap gap-1.5 px-2 pb-2">
      <span
        v-for="dept in selectedDepts"
        :key="dept.id"
        class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[var(--sd-bg-primary-hover)] text-[13px] text-[var(--sd-text-primary)]"
      >
        <img :src="SubDepartmentIcon" alt="" class="w-4 h-4 object-contain shrink-0" />
        <span class="truncate max-w-[180px]">
          {{ dept.name }}<template v-if="dept.member_count !== undefined">({{ dept.member_count }} 人)</template>
        </span>
        <CloseOutlined
          class="text-[11px] text-[var(--sd-text-caption)] hover:text-[var(--sd-text-primary)] cursor-pointer"
          @click="removeSelectedDept(dept.id)"
        />
      </span>
    </div>

    <a-select
      :value="userIds"
      mode="multiple"
      size="large"
      class="w-full"
      :bordered="false"
      :placeholder="placeholder"
      :filter-option="false"
      allow-clear
      :loading="searchFetching"
      @update:value="handleUserIdsChange"
      @search="debouncedSearch"
    >
      <template #tagRender="{ value, closable, onClose }">
        <span
          class="inline-flex items-center gap-1.5 px-2.5 py-1 mr-1.5 my-0.5 rounded-full bg-[var(--sd-bg-primary-hover)] text-[13px] text-[var(--sd-text-primary)] leading-none"
          @mousedown.prevent
        >
          <UserAvatar
            :src="userMap[value]?.avatar"
            :name="getUserAccountLabel(value)"
            :size="18"
          />
          <span class="truncate max-w-[140px]">{{ getUserAccountLabel(value) }}</span>
          <CloseOutlined
            v-if="closable"
            class="text-[11px] text-[var(--sd-text-caption)] hover:text-[var(--sd-text-primary)] cursor-pointer"
            @click.stop="onClose"
          />
        </span>
      </template>

      <template #suffixIcon>
        <SearchOutlined class="text-[var(--sd-text-caption)]" />
      </template>

      <template #notFoundContent>
        <div class="py-3 text-center text-[13px] text-[var(--sd-text-caption)]">
          <a-spin v-if="searchFetching" size="small" />
          <span v-else>未搜索到空间成员</span>
        </div>
      </template>

      <a-select-option
        v-for="item in mergedSelectOptions"
        :key="item.user.id"
        :value="item.user.id"
        :disabled="isUserDisabled(item.user.id)"
        :label="item.user.nickname || item.user.username || ''"
      >
        <div
          class="flex items-center justify-between gap-2 py-0.5 min-w-0"
          :class="
            isUserDisabled(item.user.id) ? 'opacity-50 cursor-not-allowed select-none' : ''
          "
        >
          <div class="flex items-center gap-2.5 min-w-0">
            <UserAvatar
              :src="item.user.avatar"
              :name="item.user.nickname || item.user.username"
            />
            <span class="font-medium text-[var(--sd-text-primary)] truncate">
              {{ item.user.nickname || item.user.username }}
            </span>
            <span
              v-if="item.user.username"
              class="text-[12px] text-[var(--sd-text-caption)] truncate"
            >
              {{ item.user.username }}
            </span>
          </div>
          <span
            v-if="isUserDisabled(item.user.id)"
            class="text-[11px] text-[var(--sd-text-caption)] shrink-0"
          >
            {{ disabledLabel }}
          </span>
        </div>
      </a-select-option>
    </a-select>
  </div>
</template>
