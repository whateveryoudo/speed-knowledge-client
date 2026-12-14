<template>
  <s-full-modal
    title="消息中心"
    class="notification-modal-wrapper"
    :open="visible"
    :footer="false"
    :width="960"
    height="80vh"
    :allow-full-screen="true"
    :draggable="true"
    :mask-closable="true"
    :destroy-on-close="true"
    @cancel="handleCancel"
  >
    <a-flex class="h-full">
      <aside class="left-panel">
        <a-flex vertical class="h-full px-2">
          <div class="px-2 flex-1 overflow-y-auto flex flex-col pt-3">
            <template v-for="item in categoryItems" :key="item?.key">
              <div
                :class="[
                  'menu-item-base justify-between hover:bg-[var(--sd-bg-primary-hover)]',
                  activeCategoryKey === item.key
                    ? 'bg-[var(--sd-bg-primary-hover)] text-[var(--sd-text-primary)]! font-bold'
                    : 'text-[var(--sd-text-caption)]',
                ]"
                @click="handleChangeCategory(item.key)"
              >
                <span class="truncate">{{ item.label }}</span>
                <span v-if="item.count > 0" class="text-[12px]">{{ item.count }}</span>
              </div>
            </template>
          </div>
        </a-flex>
      </aside>

      <main class="right-panel">
        <a-flex vertical class="h-full">
          <a-flex justify="space-between" align="center" class="py-2 pl-8 pr-10">
            <ul class="flex gap-7 h-[40px] leading-[40px]">
              <li
                :class="[
                  'cursor-pointer text-[var(--sd-text-body)] hover:text-[var(--sd-text-primary)] transition-all duration-200 border-solid border-0 border-b-2 border-b-transparent hover:border-b-[var(--sd-text-primary)]',
                  activeTab === 'unread'
                    ? 'text-[var(--sd-text-primary)] border-b-[var(--sd-text-primary)]!'
                    : '',
                ]"
                @click="handleChangeTab('unread')"
              >
                未读
              </li>
              <li
                :class="[
                  'cursor-pointer text-[var(--sd-text-body)] hover:text-[var(--sd-text-primary)] transition-all duration-200 border-solid border-0 border-b-2 border-b-transparent hover:border-b-[var(--sd-text-primary)]',
                  activeTab === 'read'
                    ? 'text-[var(--sd-text-primary)] border-b-[var(--sd-text-primary)]!'
                    : '',
                ]"
                @click="handleChangeTab('read')"
              >
                已读
              </li>
            </ul>
            <a-button
              type="text"
              :disabled="currentListTypeUnreadCount === 0 || activeTab === 'read'"
              size="small"
              class="shadow-btn-wrapper"
              @click="handleAllRead"
            >
              <ClearOutlined />
              全部已读
            </a-button>
          </a-flex>

          <div class="list-wrap" @scroll="handleScroll">
            <SkeletonList
              :class="[loading ? 'px-8 py-4' : '']"
              avatar
              :loading="loading"
              :count="3"
            >
              <div v-for="(item, index) in list" :key="item.id">
                <component
                  :is="getRenderComponent(item.biz_type)"
                  :item="item"
                  :index="index"
                  @change-read-status="handleChangeReadStatus"
                />
              </div>
              <Empty0 v-if="list.length === 0" class="mt-[100px]!" description="暂无消息" />
            </SkeletonList>
            <div v-if="loading && !noMore" class="flex items-center justify-center py-1">
              <a-spin />
            </div>
          </div>
        </a-flex>
      </main>
    </a-flex>
  </s-full-modal>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { notification as notificationApi } from '@sk/api'
import MentionRender from './MentionRender.vue'
import ApplyCollaboratorRender from './ApplyCollaboratorRender.vue'
import OrgInviteRender from './OrgInviteRender.vue'
import {
  notificationBizTypeOptions,
  NotificationListType,
  NotificationBizType,
  type NotificationItem,
  type NotificationUnreadCountMap,
} from '@sk/types'
import { to } from 'await-to-js'
import { useLoadMore } from 'speed-components-ui/hooks'
import { useSystemStore } from '#sk-web/store/useSystemStore'

type CategoryKey = 'all' | NotificationListType
type CategoryItem = {
  key: CategoryKey
  label: string
  count: number
}

const props = defineProps<{
  visible: boolean
}>()

const emit = defineEmits<{
  (e: 'update:visible', value: boolean): void
  (e: 'view', payload: NotificationItem): void
}>()

const systemStore = useSystemStore()
const activeCategoryKey = ref<CategoryKey>('all')
const activeTab = ref<'unread' | 'read'>('unread')

const loadMoreOptions = computed(() => ({
  extraParams: {
    list_type: activeCategoryKey.value === 'all' ? '' : activeCategoryKey.value,
    type: activeTab.value,
  },
}))

const { list, loading, noMore, initLoad, onLoadMore } = useLoadMore(
  notificationApi.getNotificationList,
  loadMoreOptions,
)

const unreadCountMap = ref<NotificationUnreadCountMap>({
  [NotificationListType.MENTION_OR_COMMENT]: 0,
  [NotificationListType.LIKE]: 0,
  [NotificationListType.FOLLOW]: 0,
  [NotificationListType.TODO]: 0,
  [NotificationListType.SYSTEM]: 0,
  [NotificationListType.OTHER]: 0,
})

const unAllReadCount = computed(() => {
  return Object.values(unreadCountMap.value).reduce((acc, curr) => acc + curr, 0)
})

const currentListTypeUnreadCount = computed(() => {
  return activeCategoryKey.value === 'all'
    ? unAllReadCount.value
    : unreadCountMap.value[activeCategoryKey.value as NotificationListType]
})

const categoryItems = computed<CategoryItem[]>(() => [
  {
    key: 'all',
    label: '全部消息',
    count: Object.values(unreadCountMap.value).reduce((acc, curr) => acc + curr, 0),
  },
  ...notificationBizTypeOptions.map((item) => ({
    key: item.value as CategoryKey,
    label: item.label,
    count: unreadCountMap.value[item.value as NotificationListType] || 0,
  })),
])

// 不同类型的通知渲染组件
const getRenderComponent = (bizType: NotificationBizType) => {
  switch (bizType) {
    case NotificationBizType.MENTION:
      return MentionRender
    case NotificationBizType.APPLY_COLLABORATOR:
      return ApplyCollaboratorRender
    case NotificationBizType.ORG_INVITE:
      return OrgInviteRender
    default:
      return null
  }
}

// 滚动加载更多
const handleScroll = (e: Event) => {
  const el = e.target as HTMLElement
  const nearBottom = el.scrollTop + el.clientHeight >= el.scrollHeight - 10
  if (nearBottom && !noMore.value && !loading.value) {
    onLoadMore()
  }
}

const visible = computed(() => props.visible)

const handleCancel = () => {
  emit('update:visible', false)
}

const handleChangeCategory = (key: CategoryKey) => {
  activeCategoryKey.value = key
  getUnreadCountByListType()
  activeTab.value = 'unread'
  initLoad()
}

const handleChangeTab = (tab: 'unread' | 'read') => {
  activeTab.value = tab
  getUnreadCountByListType()
  initLoad()
}

const handleChangeReadStatus = async (id: string) => {
  const [err, res] = await to(notificationApi.changeReadStatus(id))
  if (err) return
  if (res.data) {
    list.value = list.value.filter((item) => item.id !== id)
    await getAllUnreadCount()
  }
}

const handleAllRead = async () => {
  const [err] = await to(
    notificationApi.changeReadStatusByListType(activeCategoryKey.value),
  )
  if (err) return
  await getAllUnreadCount()
  initLoad()
}

// 获取某个分类下的未读消息数量
const getUnreadCountByListType = async () => {
  const [err, res] = await to(
    notificationApi.getUnreadCountByListType(
      activeCategoryKey.value === 'all'
        ? ''
        : (activeCategoryKey.value as NotificationListType),
    ),
  )
  if (err) return
  unreadCountMap.value[activeCategoryKey.value as NotificationListType] = res.data
}

// 获取全部未读通知数量并同步到全局铃铛角标
const getAllUnreadCount = async () => {
  const [err, res] = await to(notificationApi.getAllUnreadCount())
  if (err) return
  unreadCountMap.value = res.data
  const total = Object.values(res.data || {}).reduce<number>(
    (acc, curr) => acc + Number(curr || 0),
    0,
  )
  systemStore.setUnreadNotificationCount(total)
}

watch(
  () => props.visible,
  (newVal) => {
    if (newVal) {
      getAllUnreadCount()
      activeTab.value = 'unread'
      activeCategoryKey.value = 'all'
      initLoad()
    }
  },
  {
    immediate: true,
  },
)
</script>

<style lang="less">
.notification-modal-wrapper {
  .ant-modal-content {
    padding: 0;
    overflow: hidden;
  }
  .ant-modal-header {
    padding: 12px 20px;
    margin-bottom: 0;
    border-bottom: 1px solid var(--ant-color-border-secondary);
  }
  .ant-modal-body {
    padding: 0;
    height: calc(100% - 50px);
  }
}

.left-panel {
  width: 170px;
  flex-shrink: 0;
  border-right: 1px solid var(--ant-color-border-secondary);
}

.right-panel {
  flex: 1;
  min-width: 0;
}

.list-wrap {
  flex: 1;
  overflow-y: auto;
}
</style>
