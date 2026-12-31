import { defineStore } from 'pinia'
import { ref } from 'vue'
import type { UserInfo } from '@sk/types'
import { user as userApi } from '@sk/api'
import { to } from 'await-to-js'

const createEmptyUser = (): UserInfo => ({
  id: 0,
  username: '',
  email: '',
  nickname: '',
  created_at: '',
  updated_at: '',
})

export const useUserStore = defineStore(
  'user',
  () => {
    const userInfo = ref<UserInfo>(createEmptyUser())
    const sessionChecked = ref(false)

    const getUserInfo = async () => {
      const [err, res] = await to(userApi.getUserInfo())
      sessionChecked.value = true
      if (err || !res?.data) {
        userInfo.value = createEmptyUser()
        return false
      }
      userInfo.value = res.data
      return Boolean(res.data.id)
    }

    const ensureUserInfo = async () => {
      if (sessionChecked.value && userInfo.value.id > 0) {
        return true
      }
      return await getUserInfo()
    }

    const clearUserInfo = () => {
      userInfo.value = createEmptyUser()
      sessionChecked.value = false
    }

    return {
      userInfo,
      sessionChecked,
      getUserInfo,
      ensureUserInfo,
      clearUserInfo,
    }
  },
  {
    persist: true,
  },
)
