<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import {
  ApartmentOutlined,
  LeftOutlined,
  RightOutlined,
  UserSwitchOutlined,
} from '@ant-design/icons-vue'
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
  name: 'OrgDirPanel',
})

type RightPanelMode = 'quick' | 'org' | 'external'

const props = withDefaults(
  defineProps<{
    visible: boolean
    userIds: number[]
    deptIds: string[]
    disabledUserIds?: number[]
    disabledLabel?: string
  }>(),
  {
    disabledUserIds: () => [],
    disabledLabel: '已在团队中',
  },
)

const emit = defineEmits<{
  (e: 'update:userIds', val: number[]): void
  (e: 'update:deptIds', val: string[]): void
  (e: 'cacheUsers', users: SpaceMemberUserBrief[]): void
  (e: 'cacheDepts', depts: SpaceDepartmentItem[]): void
}>()

const rightMode = ref<RightPanelMode>('quick')
const deptTree = ref<SpaceDepartmentItem[]>([])
const deptStack = ref<SpaceDepartmentItem[]>([])
const dirMembers = ref<SpaceMemberListItem[]>([])
const dirLoading = ref(false)

const currentDept = computed<SpaceDepartmentItem | null>(
  () => deptStack.value[deptStack.value.length - 1] || null,
)
const childDepts = computed<SpaceDepartmentItem[]>(() => currentDept.value?.children || [])

const isUserDisabled = (userId?: number) =>
  userId !== undefined && props.disabledUserIds.includes(userId)

/** Collect all descendant department IDs (excluding root) for deduplicating chips. */
const collectDescendantDeptIds = (dept: SpaceDepartmentItem): string[] => {
  const ids: string[] = []
  for (const child of dept.children || []) {
    ids.push(child.id, ...collectDescendantDeptIds(child))
  }
  return ids
}

const fetchDirectMembers = async (deptId: string) => {
  dirLoading.value = true
  try {
    const [err, res] = await to(
      spaceApi.listSpaceMembers({
        tab: 'member',
        department_id: deptId,
        is_direct: true,
        roles: [SpaceMemberRole.OWNER, SpaceMemberRole.ADMIN, SpaceMemberRole.MEMBER],
        page: 1,
        page_size: 100,
      }),
    )
    if (!err && res?.data?.items) {
      dirMembers.value = res.data.items
      emit(
        'cacheUsers',
        res.data.items.map((item) => item.user),
      )
    } else {
      dirMembers.value = []
    }
  } finally {
    dirLoading.value = false
  }
}

const openOrgDirectory = async () => {
  rightMode.value = 'org'
  if (deptTree.value.length === 0) {
    dirLoading.value = true
    const [err, res] = await to(spaceApi.getDepartmentTree())
    dirLoading.value = false
    if (!err && res?.data) {
      deptTree.value = res.data
    }
  }
  const root = deptTree.value[0]
  if (root) {
    deptStack.value = [root]
    await fetchDirectMembers(root.id)
  } else {
    deptStack.value = []
    dirMembers.value = []
  }
}

const openExternalDirectory = async () => {
  rightMode.value = 'external'
  deptStack.value = []
  dirLoading.value = true
  try {
    const [err, res] = await to(
      spaceApi.listSpaceMembers({
        tab: 'external',
        page: 1,
        page_size: 100,
      }),
    )
    if (!err && res?.data?.items) {
      dirMembers.value = res.data.items
      emit(
        'cacheUsers',
        res.data.items.map((item) => item.user),
      )
    } else {
      dirMembers.value = []
    }
  } finally {
    dirLoading.value = false
  }
}

const enterSubDept = async (dept: SpaceDepartmentItem) => {
  deptStack.value.push(dept)
  await fetchDirectMembers(dept.id)
}

const jumpToBreadcrumbDept = async (index: number) => {
  const target = deptStack.value[index]
  if (!target || index === deptStack.value.length - 1) return
  deptStack.value = deptStack.value.slice(0, index + 1)
  await fetchDirectMembers(target.id)
}

const backToQuickPanel = () => {
  rightMode.value = 'quick'
}

// Whether the current directory view is locked because an ancestor department is already selected
const isCurrentDeptLockedByAncestor = computed(() => {
  if (rightMode.value !== 'org') return false
  return deptStack.value.some((d) => props.deptIds.includes(d.id))
})

const isDeptChecked = (deptId: string) =>
  isCurrentDeptLockedByAncestor.value || props.deptIds.includes(deptId)

const toggleDeptSelection = (dept: SpaceDepartmentItem) => {
  if (isCurrentDeptLockedByAncestor.value) return
  emit('cacheDepts', [dept])
  if (props.deptIds.includes(dept.id)) {
    emit(
      'update:deptIds',
      props.deptIds.filter((id) => id !== dept.id),
    )
  } else {
    // Remove redundant descendant department chips when selecting a parent department
    const descendantSet = new Set(collectDescendantDeptIds(dept))
    emit('update:deptIds', [
      ...props.deptIds.filter((id) => !descendantSet.has(id)),
      dept.id,
    ])
  }
}

// Select-all state for eligible members and sub-departments in the current directory view
const selectableDirMembers = computed(() =>
  dirMembers.value.filter((item) => !isUserDisabled(item.user.id)),
)

const selectableChildDepts = computed(() =>
  rightMode.value === 'org' ? childDepts.value : [],
)

const hasSelectableInCurrentView = computed(
  () => selectableDirMembers.value.length > 0 || selectableChildDepts.value.length > 0,
)

const isAllDirSelected = computed(() => {
  if (isCurrentDeptLockedByAncestor.value) return true
  if (!hasSelectableInCurrentView.value) return false
  const allMembersSelected = selectableDirMembers.value.every((item) =>
    props.userIds.includes(item.user.id),
  )
  const allDeptsSelected = selectableChildDepts.value.every((dept) =>
    props.deptIds.includes(dept.id),
  )
  return allMembersSelected && allDeptsSelected
})

const isIndeterminateDir = computed(() => {
  if (isCurrentDeptLockedByAncestor.value || isAllDirSelected.value) return false
  const memberSelectedCount = selectableDirMembers.value.filter((item) =>
    props.userIds.includes(item.user.id),
  ).length
  const deptSelectedCount = selectableChildDepts.value.filter((dept) =>
    props.deptIds.includes(dept.id),
  ).length
  return memberSelectedCount + deptSelectedCount > 0
})

const toggleSelectAllDir = (checked: boolean) => {
  if (isCurrentDeptLockedByAncestor.value) return
  const selectableIds = selectableDirMembers.value.map((item) => item.user.id)
  const childDeptIds = selectableChildDepts.value.map((dept) => dept.id)

  if (checked) {
    emit('cacheDepts', selectableChildDepts.value)
    const descendantSet = new Set<string>()
    selectableChildDepts.value.forEach((dept) => {
      collectDescendantDeptIds(dept).forEach((id) => descendantSet.add(id))
    })
    emit('update:userIds', Array.from(new Set([...props.userIds, ...selectableIds])))
    emit(
      'update:deptIds',
      Array.from(
        new Set([...props.deptIds.filter((id) => !descendantSet.has(id)), ...childDeptIds]),
      ),
    )
  } else {
    const removeUserSet = new Set(selectableIds)
    const removeDeptSet = new Set(childDeptIds)
    emit(
      'update:userIds',
      props.userIds.filter((id) => !removeUserSet.has(id)),
    )
    emit(
      'update:deptIds',
      props.deptIds.filter((id) => !removeDeptSet.has(id)),
    )
  }
}

const toggleUserSelection = (item: SpaceMemberListItem) => {
  const uid = item.user.id
  if (isUserDisabled(uid) || isCurrentDeptLockedByAncestor.value) return
  emit('cacheUsers', [item.user])
  if (props.userIds.includes(uid)) {
    emit(
      'update:userIds',
      props.userIds.filter((id) => id !== uid),
    )
  } else {
    emit('update:userIds', [...props.userIds, uid])
  }
}

watch(
  () => props.visible,
  (val) => {
    if (val) {
      rightMode.value = 'quick'
      deptStack.value = []
      dirMembers.value = []
    }
  },
)
</script>

<template>
  <div class="w-1/2 pl-5 pt-4 flex flex-col min-h-0">
    <!-- Quick add menu -->
    <template v-if="rightMode === 'quick'">
      <div class="font-medium text-[var(--sd-text-primary)] mb-3">快捷添加</div>
      <div class="space-y-1">
        <div
          class="flex items-center justify-between px-2 py-2.5 rounded-[6px] cursor-pointer hover:bg-[var(--sd-bg-primary-hover)] transition-colors"
          @click="openOrgDirectory"
        >
          <div class="flex items-center gap-2.5 text-[var(--sd-text-body)]">
            <ApartmentOutlined class="text-[15px] text-[var(--sd-text-caption)]" />
            <span>从组织架构添加</span>
          </div>
          <RightOutlined class="text-[12px] text-[var(--sd-text-caption)]" />
        </div>
        <div
          class="flex items-center justify-between px-2 py-2.5 rounded-[6px] cursor-pointer hover:bg-[var(--sd-bg-primary-hover)] transition-colors"
          @click="openExternalDirectory"
        >
          <div class="flex items-center gap-2.5 text-[var(--sd-text-body)]">
            <UserSwitchOutlined class="text-[15px] text-[var(--sd-text-caption)]" />
            <span>从外部联系人添加</span>
          </div>
          <RightOutlined class="text-[12px] text-[var(--sd-text-caption)]" />
        </div>
      </div>
    </template>

    <!-- Organization directory / External contacts UI -->
    <template v-else>
      <!-- Row 1: always returns to the initial quick-add panel -->
      <div
        class="flex items-center gap-1.5 text-[var(--sd-text-primary)] font-medium cursor-pointer mb-3 shrink-0 w-fit"
        @click="backToQuickPanel"
      >
        <LeftOutlined class="text-[12px]" />
        <span>{{ rightMode === 'org' ? '从组织架构添加' : '从外部联系人添加' }}</span>
      </div>

      <!-- Row 2: breadcrumb for org hierarchy, or section title for external contacts -->
      <div
        v-if="rightMode === 'org' && deptStack.length > 0"
        class="flex items-center flex-wrap gap-1.5 mb-2 shrink-0 text-[14px]"
      >
        <template v-for="(dept, idx) in deptStack" :key="dept.id">
          <span v-if="idx > 0" class="text-[var(--sd-border-primary)]">/</span>
          <span
            :class="
              idx === deptStack.length - 1
                ? 'text-[var(--sd-text-primary)] font-semibold'
                : 'text-[var(--sd-text-caption)] hover:text-[var(--sd-text-primary)] cursor-pointer'
            "
            @click="jumpToBreadcrumbDept(idx)"
          >
            {{ dept.name }}
          </span>
        </template>
      </div>
      <div
        v-else-if="rightMode === 'external'"
        class="text-[14px] font-semibold text-[var(--sd-text-primary)] mb-2 shrink-0"
      >
        外部联系人
      </div>

      <a-spin :spinning="dirLoading" class="flex-1 min-h-0">
        <div class="h-[310px] overflow-y-auto space-y-1 pr-1">
          <!-- Select all on current page -->
          <div
            v-if="hasSelectableInCurrentView"
            class="flex items-center gap-2.5 px-2 py-1.5 rounded-[6px] transition-colors"
            :class="
              isCurrentDeptLockedByAncestor
                ? 'opacity-50 cursor-not-allowed select-none'
                : 'hover:bg-[var(--sd-bg-primary-hover)] cursor-pointer'
            "
            @click="toggleSelectAllDir(!isAllDirSelected)"
          >
            <a-checkbox
              :checked="isAllDirSelected"
              :indeterminate="isIndeterminateDir"
              :disabled="isCurrentDeptLockedByAncestor"
              @click.stop
              @change="(e) => toggleSelectAllDir(Boolean(e.target.checked))"
            />
            <span class="text-[var(--sd-text-body)]">全选（本页面上的人员）</span>
          </div>

          <!-- Sub-departments -->
          <div
            v-for="dept in childDepts"
            :key="dept.id"
            class="flex items-center justify-between gap-2 px-2 py-2 rounded-[6px] transition-colors"
            :class="
              isCurrentDeptLockedByAncestor
                ? 'opacity-50 cursor-not-allowed select-none'
                : 'hover:bg-[var(--sd-bg-primary-hover)] cursor-pointer'
            "
            @click="toggleDeptSelection(dept)"
          >
            <div class="flex items-center gap-2.5 min-w-0">
              <a-checkbox
                :checked="isDeptChecked(dept.id)"
                :disabled="isCurrentDeptLockedByAncestor"
                @click.stop
                @change="() => toggleDeptSelection(dept)"
              />
              <img :src="SubDepartmentIcon" alt="" class="w-[22px] h-[22px] object-contain shrink-0" />
              <span class="text-[var(--sd-text-primary)] truncate">{{ dept.name }}</span>
              <span
                v-if="dept.member_count !== undefined"
                class="text-[12px] text-[var(--sd-text-caption)] shrink-0"
              >
                ({{ dept.member_count }} 人)
              </span>
            </div>
            <span
              class="inline-flex items-center gap-1 text-[13px] text-[var(--sd-text-caption)] hover:text-[var(--sd-text-primary)] cursor-pointer shrink-0 select-none transition-colors"
              @click.stop="enterSubDept(dept)"
            >
              <ApartmentOutlined class="text-[13px]" />
              <span>下级</span>
            </span>
          </div>

          <!-- Direct members of current department -->
          <div
            v-for="item in dirMembers"
            :key="item.id"
            class="flex items-center justify-between gap-2 px-2 py-1.5 rounded-[6px] transition-colors"
            :class="
              isUserDisabled(item.user.id) || isCurrentDeptLockedByAncestor
                ? 'opacity-50 cursor-not-allowed select-none'
                : 'hover:bg-[var(--sd-bg-primary-hover)] cursor-pointer'
            "
            @click="toggleUserSelection(item)"
          >
            <div class="flex items-center gap-2.5 min-w-0">
              <a-checkbox
                :checked="
                  isUserDisabled(item.user.id) ||
                  isCurrentDeptLockedByAncestor ||
                  userIds.includes(item.user.id)
                "
                :disabled="isUserDisabled(item.user.id) || isCurrentDeptLockedByAncestor"
                @click.stop
                @change="() => toggleUserSelection(item)"
              />
              <UserAvatar
                :src="item.user.avatar"
                :name="item.user.nickname || item.user.username"
              />
              <span class="text-[var(--sd-text-primary)] truncate">
                {{ item.user.nickname || item.user.username }}
              </span>
              <span
                v-if="item.user.username"
                class="text-[12px] text-[var(--sd-text-caption)] truncate"
              >
                ({{ item.user.username }})
              </span>
            </div>
            <span
              v-if="isUserDisabled(item.user.id)"
              class="text-[11px] text-[var(--sd-text-caption)] shrink-0"
            >
              {{ disabledLabel }}
            </span>
          </div>

          <div
            v-if="!dirLoading && childDepts.length === 0 && dirMembers.length === 0"
            class="py-8 text-center text-[13px] text-[var(--sd-text-caption)]"
          >
            当前部门暂无成员
          </div>
        </div>
      </a-spin>
    </template>
  </div>
</template>
