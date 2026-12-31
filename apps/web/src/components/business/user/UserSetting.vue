<template>
    <a-popover placement="bottomRight" :title="false" :arrow="false">
        <template #content>
            <div class="w-[200px]">
                <a-flex gap="middle" align="center">
                    <img :src="userAvatar" alt="avatar" class="w-[36px] h-[36px] rounded-full object-cover shrink-0" />
                    <a-flex>
                        <p class="text-[var(--sd-text-primary)]">{{ userInfo.nickname || userInfo.username }}</p>
                    </a-flex>
                </a-flex>
                <a-divider class="my-2"></a-divider>
                <!-- TODO:个人信息配置 -->
                <!-- <div v-for="item in menuItems" :key="item.key" @click="menuClick(item.key)"
                    class="flex items-center h-[32px] my-[4px] px-[10px] rounded-[6px] hover:bg-[var(--sd-bg-primary-hover)] transition-[background-color] duration-200 cursor-pointer">
                    <s-icon-font class="mr-3" :icon-render="item.icon" />
                    <span>{{ item.label }}</span>
                </div>
                <a-divider class="my-2"></a-divider> -->
                <div @click="loginOut"
                    class="flex items-center h-[32px] my-[4px] px-[10px] rounded-[6px] hover:bg-[var(--sd-bg-primary-hover)] transition-[background-color] duration-200 cursor-pointer">
                    <LoginOutlined class="mr-3" />
                    <span>退出登录</span>
                </div>
            </div>
        </template>
        <a-button type="text" class="shadow-btn-wrapper">
            <img :src="userAvatar" alt="avatar" class="w-[24px] h-[24px] rounded-full object-cover shrink-0" />
        </a-button>
    </a-popover>
</template>
<script lang="ts" setup>
import AvatarDef from '#sk-web/assets/images/avatar_def.png';
import { useUserStore } from '#sk-web/store/useUserStore';
import { computed, h } from 'vue'
import { SettingOutlined, LoginOutlined } from '@ant-design/icons-vue';
import { storeToRefs } from 'pinia'
import { useRouter, useRoute } from 'vue-router'
import { resolveSpaceIconUrl } from '#sk-web/plugins/editorApis';

const router = useRouter()
const route = useRoute()
const { userInfo } = storeToRefs(useUserStore())

const userAvatar = computed(() =>
    resolveSpaceIconUrl(userInfo.value.avatar, AvatarDef),
)
const menuItems = [
    {
        key: 'setting',
        icon: () => h(SettingOutlined),
        label: '设置',
    }
]
const menuClick = (key: string) => {
    switch (key) {
        case 'setting':
            router.push('/user/setting')
            break
    }
}
import { auth as authApi } from '@sk/api'
import { useUserStore } from '#sk-web/store/useUserStore'

const userStore = useUserStore()
const loginOut = async () => {
    try {
        await authApi.logout()
    } finally {
        userStore.clearUserInfo()
        router.push('/login?redirect=' + encodeURIComponent(route.path))
    }
}
</script>