<script setup lang="ts">
import { ref, watch } from 'vue'
import { message } from 'ant-design-vue'
import { SearchOutlined } from '@ant-design/icons-vue'
import { useDebounceFn } from '@vueuse/core'
import { space as spaceApi } from '@sk/api'
import { SpaceMemberRole } from '@sk/types'
import type { SpaceMemberListItem } from '@sk/types'
import { to } from 'await-to-js'
import UserAvatar from '#sk-web/components/userAvatar/index.vue'

defineOptions({
  name: 'AddAdminModal',
})

const props = defineProps<{
  visible: boolean
}>()

const emit = defineEmits<{
  (e: 'update:visible', val: boolean): void
  (e: 'success'): void
}>()

const selectedMemberIds = ref<string[]>([])
const options = ref<SpaceMemberListItem[]>([])
const fetching = ref(false)
const submitting = ref(false)
const searchKeyword = ref('')

const fetchCandidates = async (keyword = '') => {
  fetching.value = true
  try {
    const [err, res] = await to(
      spaceApi.listSpaceMembers({
        tab: 'member',
        roles: [SpaceMemberRole.MEMBER],
        keyword: keyword.trim() || undefined,
        page: 1,
        page_size: 20,
      }),
    )
    if (!err && res?.data?.items) {
      options.value = res.data.items
    }
  } finally {
    fetching.value = false
  }
}

const debouncedSearch = useDebounceFn((val: string) => {
  searchKeyword.value = val
  fetchCandidates(val)
}, 250)

watch(
  () => props.visible,
  (val) => {
    if (val) {
      selectedMemberIds.value = []
      searchKeyword.value = ''
      fetchCandidates('')
    }
  },
)

const handleConfirm = async () => {
  if (selectedMemberIds.value.length === 0) return
  submitting.value = true
  try {
    for (const memberId of selectedMemberIds.value) {
      const [err] = await to(spaceApi.updateMemberRole(memberId, SpaceMemberRole.ADMIN))
      if (err) return
    }
    message.success('添加管理员成功')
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
  <a-modal
    :open="visible"
    title="添加管理员"
    width="480px"
    ok-text="添加"
    cancel-text="取消"
    :confirm-loading="submitting"
    :ok-button-props="{ disabled: selectedMemberIds.length === 0 }"
    destroy-on-close
    @ok="handleConfirm"
    @cancel="handleCancel"
  >
    <div class="pt-3 pb-2">
      <a-select
        v-model:value="selectedMemberIds"
        mode="multiple"
        size="large"
        class="w-full"
        placeholder="请输入姓名或用户名搜索空间成员"
        :filter-option="false"
        allow-clear
        :loading="fetching"
        @search="debouncedSearch"
      >
        <template #suffixIcon>
          <SearchOutlined class="text-[var(--sd-text-caption)]" />
        </template>

        <template #notFoundContent>
          <div class="py-3 text-center text-[13px] text-[var(--sd-text-caption)]">
            <a-spin v-if="fetching" size="small" />
            <span v-else>未搜索到结果</span>
          </div>
        </template>

        <a-select-option
          v-for="item in options"
          :key="item.id"
          :value="item.id"
          :label="item.user?.nickname || item.user?.username || ''"
        >
          <div class="flex items-center gap-2.5 py-0.5 min-w-0">
            <UserAvatar
              :src="item.user?.avatar"
              :name="item.user?.nickname || item.user?.username"
            />
            <span class="font-medium text-[var(--sd-text-primary)] truncate">
              {{ item.user?.nickname || item.user?.username }}
            </span>
            <span
              v-if="item.user?.username"
              class="text-[12px] text-[var(--sd-text-caption)] truncate"
            >
              {{ item.user.username }}
            </span>
          </div>
        </a-select-option>
      </a-select>
    </div>
  </a-modal>
</template>
