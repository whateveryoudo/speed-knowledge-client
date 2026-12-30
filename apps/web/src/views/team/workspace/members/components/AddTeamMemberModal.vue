<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { message } from 'ant-design-vue'
import { to } from 'await-to-js'
import { team as teamApi } from '@sk/api'
import { TeamMemberRole } from '@sk/types'
import type { SpaceDepartmentItem, SpaceMemberUserBrief } from '@sk/types'
import OrgMemberSelect from '#sk-web/components/business/org/OrgMemberSelect.vue'
import OrgDirPanel from '#sk-web/components/business/org/OrgDirPanel.vue'

defineOptions({
  name: 'AddTeamMemberModal',
})

const props = defineProps<{
  visible: boolean
  teamSlug: string
  existingUserIds: number[]
}>()

const emit = defineEmits<{
  (e: 'update:visible', val: boolean): void
  (e: 'success'): void
}>()

const selectedUserIds = ref<number[]>([])
const selectedUserMap = ref<Record<number, SpaceMemberUserBrief>>({})
const selectedDeptIds = ref<string[]>([])
const selectedDeptMap = ref<Record<string, SpaceDepartmentItem>>({})
const targetRole = ref<TeamMemberRole>(TeamMemberRole.MEMBER)
const submitting = ref(false)

const handleCacheUsers = (users: SpaceMemberUserBrief[]) => {
  for (const user of users) {
    if (user?.id !== undefined) {
      selectedUserMap.value[user.id] = user
    }
  }
}

const handleCacheDepts = (depts: SpaceDepartmentItem[]) => {
  for (const dept of depts) {
    if (dept?.id) {
      selectedDeptMap.value[dept.id] = dept
    }
  }
}

const hasAnySelection = computed(
  () => selectedUserIds.value.length > 0 || selectedDeptIds.value.length > 0,
)

const selectionSummaryText = computed(() => {
  const deptCount = selectedDeptIds.value.length
  const userCount = selectedUserIds.value.length
  if (deptCount > 0 && userCount > 0) {
    return `已选择 ${deptCount} 个部门、${userCount} 人`
  }
  if (deptCount > 0) {
    return `已选择 ${deptCount} 个部门正式员工`
  }
  return `已选择 ${userCount} 个`
})

watch(
  () => props.visible,
  (val) => {
    if (val) {
      selectedUserIds.value = []
      selectedUserMap.value = {}
      selectedDeptIds.value = []
      selectedDeptMap.value = {}
      targetRole.value = TeamMemberRole.MEMBER
    }
  },
)

const handleConfirm = async () => {
  if (!hasAnySelection.value || !props.teamSlug) return
  submitting.value = true
  try {
    const [err] = await to(
      teamApi.batchAddTeamMembers(props.teamSlug, {
        user_ids: selectedUserIds.value,
        department_ids: selectedDeptIds.value,
        role: targetRole.value,
      }),
    )
    if (err) return
    message.success('添加成员成功')
    emit('update:visible', false)
    emit('success')
  } finally {
    submitting.value = false
  }
}

const handleCancel = () => {
  emit('update:visible', false)
}
</script>

<template>
  <s-full-modal
    :width="740"
    :open="visible"
    title="添加团队成员"
    :footer="false"
    :overflow-y="false"
    :destroy-on-close="true"
    @cancel="handleCancel"
  >
    <div
      class="flex h-[420px] mt-2 border-0 border-t border-solid border-[var(--sd-border-light)]"
    >
      <!-- Left pane: keyword search & selected chips + action footer -->
      <div
        class="w-1/2 pr-5 pt-4 flex flex-col justify-between border-0 border-r border-solid border-[var(--sd-border-light)]"
      >
        <OrgMemberSelect
          v-model:user-ids="selectedUserIds"
          v-model:dept-ids="selectedDeptIds"
          :user-map="selectedUserMap"
          :dept-map="selectedDeptMap"
          :disabled-user-ids="existingUserIds"
          @cache-users="handleCacheUsers"
        />

        <!-- Bottom bar -->
        <div
          class="pt-3 border-0 border-t border-solid border-[var(--sd-border-light)] flex flex-col gap-2 shrink-0"
        >
          <div class="text-[13px] text-[var(--sd-text-caption)] leading-snug">
            {{ selectionSummaryText }}
          </div>
          <div class="flex items-center justify-between gap-3">
            <div class="flex items-center gap-1 text-[13px] text-[var(--sd-text-caption)]">
              <span>添加为:</span>
              <a-select v-model:value="targetRole" size="small" :bordered="false" class="w-[88px]">
                <a-select-option :value="TeamMemberRole.MEMBER">成员</a-select-option>
                <a-select-option :value="TeamMemberRole.READONLY">只读成员</a-select-option>
              </a-select>
            </div>

            <a-button
              type="primary"
              :loading="submitting"
              :disabled="!hasAnySelection"
              @click="handleConfirm"
            >
              添加
            </a-button>
          </div>
        </div>
      </div>

      <!-- Right pane: quick add entry / organization directory drill-down -->
      <OrgDirPanel
        v-model:user-ids="selectedUserIds"
        v-model:dept-ids="selectedDeptIds"
        :visible="visible"
        :disabled-user-ids="existingUserIds"
        @cache-users="handleCacheUsers"
        @cache-depts="handleCacheDepts"
      />
    </div>
  </s-full-modal>
</template>
