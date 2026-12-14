<template>
  <a-modal
    :open="visible"
    title="邮箱邀请成员"
    :width="460"
    destroy-on-close
    @cancel="handleClose"
  >
    <a-form
      ref="formRef"
      :model="formData"
      :rules="rules"
      layout="vertical"
      class="pt-3"
    >
      <!-- 邮箱输入 -->
      <a-form-item label="邮箱" name="email">
        <a-input
          ref="emailInputRef"
          v-model:value="formData.email"
          placeholder="请输入受邀人邮箱"
          allow-clear
          @press-enter="() => handleSubmit(false)"
        />
      </a-form-item>

      <!-- 角色选择 -->
      <a-form-item label="分配角色" name="role">
        <a-select v-model:value="formData.role">
          <a-select-option value="member">普通成员</a-select-option>
          <a-select-option value="admin">管理员</a-select-option>
        </a-select>
      </a-form-item>

      <!-- 上级部门 -->
      <a-form-item label="上级部门" name="department_id">
        <a-tree-select
          v-model:value="formData.department_id"
          :tree-data="departmentTree"
          :field-names="{ label: 'name', value: 'id', children: 'children' }"
          placeholder="请选择上级部门"
          allow-clear
          tree-default-expand-all
          class="w-full"
        />
      </a-form-item>
    </a-form>

    <!-- 底部操作按钮 -->
    <template #footer>
      <div class="flex justify-end gap-1 pt-2">
        <a-button @click="handleClose">取消</a-button>
        <a-button
          :loading="submitLoading && !isContinueMode"
          :disabled="submitLoading && isContinueMode"
          @click="() => handleSubmit(false)"
        >
          提交
        </a-button>
        <a-button
          type="primary"
          :loading="submitLoading && isContinueMode"
          :disabled="submitLoading && !isContinueMode"
          @click="() => handleSubmit(true)"
        >
          提交并继续添加
        </a-button>
      </div>
    </template>
  </a-modal>
</template>

<script lang="ts" setup>
import { ref, reactive, watch, nextTick } from 'vue'
import { message } from 'ant-design-vue'
import type { FormInstance, Rule } from 'ant-design-vue/es/form'
import { orgInvitation as orgInvitationApi } from '@sk/api'
import { to } from 'await-to-js'
import type { SpaceDepartmentItem, OrgType } from '@sk/types'

const props = withDefaults(
  defineProps<{
    visible: boolean
    orgType?: OrgType | string
    orgId: string
    defaultDeptId?: string | null
    departmentTree?: SpaceDepartmentItem[]
  }>(),
  {
    orgType: 'space',
    defaultDeptId: null,
    departmentTree: () => [],
  },
)

const emit = defineEmits<{
  (e: 'update:visible', val: boolean): void
  (e: 'success'): void
}>()

const formRef = ref<FormInstance>()
const emailInputRef = ref()
const submitLoading = ref(false)
const isContinueMode = ref(false)

const formData = reactive<{
  email: string
  role: string
  department_id: string | null | undefined
}>({
  email: '',
  role: 'member',
  department_id: undefined,
})

const rules: Record<string, Rule[]> = {
  email: [
    { required: true, message: '请填写邮箱地址', trigger: ['blur', 'change'] },
    { type: 'email', message: '请填写有效的邮箱地址', trigger: ['blur', 'change'] },
  ],
  role: [{ required: true, message: '请选择分配角色', trigger: 'change' }],
}

// 监听弹窗打开状态，初始化表单
watch(
  () => props.visible,
  (val) => {
    if (val) {
      formData.email = ''
      formData.role = 'member'
      // 默认选中当前选中的部门或根部门
      formData.department_id =
        props.defaultDeptId || (props.departmentTree?.[0]?.id ?? undefined)
      nextTick(() => {
        formRef.value?.clearValidate()
        emailInputRef.value?.focus()
      })
    }
  },
  { immediate: true },
)

const handleClose = () => {
  emit('update:visible', false)
}

const handleSubmit = async (continueAdd: boolean = false) => {
  if (!formRef.value) return

  try {
    await formRef.value.validate()
  } catch {
    return
  }

  submitLoading.value = true
  isContinueMode.value = continueAdd

  const [err] = await to(
    orgInvitationApi.createDirectInvite(props.orgType, props.orgId, {
      email: formData.email.trim(),
      role: formData.role,
      department_id: formData.department_id || null,
    }),
  )

  submitLoading.value = false

  if (err) {
    // 全局 axios 响应拦截器已自动弹出后端的错误信息（如“该用户已经是该空间成员”），此处无需重复弹窗
    return
  }

  if (continueAdd) {
    message.success(`已向 ${formData.email} 发送邀请邮件，可继续添加`)
    formData.email = ''
    formRef.value?.resetFields(['email'])
    emit('success')
    nextTick(() => {
      emailInputRef.value?.focus()
    })
  } else {
    message.success(`已向 ${formData.email} 发送邀请邮件`)
    handleClose()
    emit('success')
  }
}
</script>
