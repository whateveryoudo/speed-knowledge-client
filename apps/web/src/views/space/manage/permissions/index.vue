<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { message } from 'ant-design-vue'
import { QuestionCircleOutlined } from '@ant-design/icons-vue'
import { space as spaceApi } from '@sk/api'
import type {
  SpaceMemberPermissionSettings,
  SpaceMemberPermissionSettingsUpdate,
} from '@sk/types'

defineOptions({
  name: 'SpacePermissionSettings',
})

type SettingKey = keyof SpaceMemberPermissionSettings

const loading = ref(false)
const savingKey = ref<SettingKey | null>(null)
const settings = ref<SpaceMemberPermissionSettings>({
  allow_member_create_team: true,
  allow_external_invite_via_link: false,
})

const fetchSettings = async () => {
  loading.value = true
  try {
    const res = await spaceApi.getSpacePermissionSettings()
    if (res.data) {
      settings.value = res.data
    }
  } finally {
    loading.value = false
  }
}

const handleToggle = async (key: SettingKey, checked: boolean | string | number) => {
  const nextChecked = Boolean(checked)
  const prevValue = settings.value[key]
  settings.value[key] = nextChecked
  savingKey.value = key
  try {
    const payload: SpaceMemberPermissionSettingsUpdate = { [key]: nextChecked }
    await spaceApi.updateSpacePermissionSettings(payload)
    message.success('设置已保存')
  } catch {
    settings.value[key] = prevValue
  } finally {
    savingKey.value = null
  }
}

onMounted(() => {
  fetchSettings()
})
</script>

<template>
  <div class="flex flex-col h-full bg-white">
    <h2 class="text-[18px] font-semibold text-[var(--sd-text-primary)] m-0 mb-6 shrink-0">
      权限设置
    </h2>

    <a-spin :spinning="loading">
      <div class="max-w-[760px]">
        <h3 class="text-[15px] font-semibold text-[var(--sd-text-primary)] m-0 mb-6">
          成员角色权限设置
        </h3>

        <!-- 管理员 -->
        <div class="mb-7">
          <div class="text-[var(--sd-text-primary)] mb-1.5">管理员</div>
          <div class="text-[13px] text-[var(--sd-text-caption)]">管理员拥有所有权限</div>
        </div>

        <!-- 成员 -->
        <div class="mb-7">
          <div class="text-[var(--sd-text-primary)] mb-1.5">成员</div>
          <div class="text-[13px] text-[var(--sd-text-caption)] mb-5">
            成员可查看空间下公开、成员可见的内容，可编辑他所在的团队、知识库文档。无法进入空间管理页
          </div>

          <div class="flex flex-col gap-5">
            <div class="flex items-center justify-between gap-6">
              <div class="flex items-center gap-1.5 text-[var(--sd-text-body)]">
                <span>允许团队、知识库通过邀请链接快速添加空间外人员</span>
              </div>
              <a-switch
                :checked="settings.allow_external_invite_via_link"
                :loading="savingKey === 'allow_external_invite_via_link'"
                :disabled="loading"
                @change="(checked) => handleToggle('allow_external_invite_via_link', checked)"
              />
            </div>

            <div class="flex items-center justify-between gap-6">
              <span class="text-[var(--sd-text-body)]">允许成员创建团队</span>
              <a-switch
                :checked="settings.allow_member_create_team"
                :loading="savingKey === 'allow_member_create_team'"
                :disabled="loading"
                @change="(checked) => handleToggle('allow_member_create_team', checked)"
              />
            </div>
          </div>
        </div>

        <!-- 外部联系人 -->
        <div>
          <div class="text-[var(--sd-text-primary)] mb-1.5">外部联系人</div>
          <div class="text-[13px] text-[var(--sd-text-caption)]">
            外部联系人仅可查看自己所在的团队、知识库文档
          </div>
        </div>
      </div>
    </a-spin>
  </div>
</template>
