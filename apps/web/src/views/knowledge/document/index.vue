<template>
  <a-flex v-if="!documentError" vertical class="h-full">
    <a-flex
      justify="space-between"
      align="center"
      class="fixed bg-[#fff] z-10 right-0 top-0 h-[52px] pl-[14px] pr-[50px] border-b-solid border-b-[1px] border-b-[var(--sd-border-light)]"
      :style="{ left: showKnowledgeLeftPanel ? `${knowledgeSidebarWidth}px` : '0' }"
    >
      <span>
        <s-toggle-input
          v-if="canEditDoc"
          :text="documentInfo?.name || defaultTitle"
          :updateText="toggleInputChange"
        />
        <span v-else class="font-medium">{{ documentInfo?.name || defaultTitle }}</span>
      </span>
      <a-space>
        <CollaboratingPersonAvatars
          v-if="currentDocState?.mode === 'edit' && canEditDoc"
          :collaborators="collaborating_persons"
        />
        <CollaboratorAddPopver v-if="canShareDoc" />
        <a-tooltip v-if="canCollectDoc" title="收藏" class="mr-2">
          <a-button
            type="text"
            class="shadow-btn-wrapper"
            @click="handleCollect(documentInfo.has_collected, { identifier: documentInfo.id, resource_type: CollectResourceType.DOCUMENT, onSuccess: () => { documentInfo.has_collected = !documentInfo.has_collected; } })"
          >
            <StarFilled v-if="documentInfo.has_collected" style="font-size: 18px;color: var(--sd-yellow-6);" />
            <StarOutlined v-else style="font-size: 18px;" />
          </a-button>
        </a-tooltip>
        <DocumentShare v-if="canShareDoc" />
        <a-button v-if="currentDocState.mode !== 'edit' && canEditDoc" type="primary" @click="changeToEdit">编辑</a-button>
        <template v-if="currentDocState.mode === 'edit' && canEditDoc">
          <a-tooltip title="文档会自动更新到阅读页">
            <a-button @click="setPreviewMode">保存</a-button>
          </a-tooltip>
        </template>
      </a-space>
    </a-flex>

    <div class="pt-[52px]">
      <SkeletonList
        :loading="!knowledgeStore.showEditor"
        :style="!knowledgeStore.showEditor ? { padding: '20px 50px' } : {}"
      >
        <WordEditor
          v-if="isWordDocument && knowledgeStore.showEditor"
          :editor-key="editorKey"
          :content-json="documentContentJson"
          :editable="currentDocState.mode === 'edit' && canEditDoc"
          :title="documentInfo.name"
          :document-id="documentInfo.id"
          :knowledge-id="documentInfo.knowledge_id"
          :collaboration-url="collaborationBaseUrl"
          :collaboration-token="collaborationToken"
          :header-style="wordHeaderStyle"
          :main-style="wordMainStyle"
          :editor-props="wordEditorProps"
          @update:title="onWordTitleUpdate"
          @update:collaborators="handleCollaboratorsChange"
        />
        <SheetEditor
          v-else-if="isSheetDocument && knowledgeStore.showEditor"
          :editor-key="editorKey"
          :document-id="documentInfo.id"
          :knowledge-id="documentInfo.knowledge_id"
          :editable="currentDocState.mode === 'edit' && canEditDoc"
          :sheet-snapshot="documentSheetSnapshot"
          :collaboration-url="collaborationBaseUrl"
          :collaboration-token="collaborationToken"
          @update:collaborators="handleCollaboratorsChange"
        />
        <BoardEditor
          v-else-if="isBoardDocument && knowledgeStore.showEditor"
          :editor-key="editorKey"
          :document-id="documentInfo.id"
          :knowledge-id="documentInfo.knowledge_id"
          :editable="currentDocState.mode === 'edit' && canEditDoc"
          :board-snapshot="documentBoardSnapshot"
          :collaboration-url="collaborationBaseUrl"
          :collaboration-token="collaborationToken"
          @update:collaborators="handleCollaboratorsChange"
        />
        <MindEditor
          v-else-if="isMindDocument && knowledgeStore.showEditor"
          :editor-key="editorKey"
          :document-id="documentInfo.id"
          :knowledge-id="documentInfo.knowledge_id"
          :editable="currentDocState.mode === 'edit' && canEditDoc"
          :mind-snapshot="documentBoardSnapshot"
          :collaboration-url="collaborationBaseUrl"
          :collaboration-token="collaborationToken"
          @update:collaborators="handleCollaboratorsChange"
        />
      </SkeletonList>
    </div>

    <a-flex class="w-[1000px] mx-auto text-[var(--sd-grey-7)]" v-if="isWordDocument && currentDocState.mode === 'preview'">
      <a-space :size="10">
        <a-tooltip :title="`更新时间于 ${dayjs(documentInfo.content_updated_at).format('YYYY-MM-DD HH:mm:ss')}`">
          <ClockCircleOutlined />
          {{ transformDatatimeToRecentText(documentInfo.content_updated_at) }}
        </a-tooltip>
        <a-tooltip :title="`文档浏览次数 ${documentInfo.view_count}`">
          <ReadOutlined />
          {{ documentInfo.view_count }}
        </a-tooltip>
      </a-space>
    </a-flex>
  </a-flex>
  <not-found v-else :title="documentError.errMessage" />
</template>

<script lang="ts" setup>
import { computed, defineAsyncComponent, onMounted, ref, watch } from 'vue'
import { DocumentType } from '@sk/types'
import { ensureTiptap, ensureSheet, ensureBoard, preloadAllEditorsOnIdle } from '#sk-web/plugins/ensureEditors'
import { storeToRefs } from 'pinia'
import { useSystemStore } from '#sk-web/store/useSystemStore'
import { useKnowledgeStore } from '#sk-web/store/useKnowledgeStore'
import { useUserStore } from '#sk-web/store/useUserStore'
import { StarOutlined, StarFilled } from '@ant-design/icons-vue'
import { transformDatatimeToRecentText, isLoggedIn } from '@sk/utils'
import CollaboratingPersonAvatars from '#sk-web/components/collaboratingPersons/index.vue'
import { useCollect } from '../hooks/useCollect'
import { CollectResourceType, DocumentAbility } from '@sk/types'
import { CollaboratorAddPopver, DocumentShare } from '../components/documentCollaborator'
import { usePersonSearch } from '#sk-web/components/personSearch/usePersonSearch'
import dayjs from 'dayjs'
import { useDocumentCollaborators } from './composables/useDocumentCollaborators'
import { useWordEditorProps } from './composables/useWordEditorProps'
import { useAbility } from '#sk-web/hooks/useAbility'

const WordEditor = defineAsyncComponent(async () => {
  await ensureTiptap()
  return import('./editors/WordEditor.vue')
})

const SheetEditor = defineAsyncComponent(async () => {
  await ensureSheet()
  return import('./editors/SheetEditor.vue')
})

const BoardEditor = defineAsyncComponent(async () => {
  await ensureBoard()
  return import('./editors/BoardEditor.vue')
})

const MindEditor = defineAsyncComponent(async () => {
  await ensureBoard()
  return import('./editors/MindEditor.vue')
})

const { knowledgeSidebarWidth } = storeToRefs(useSystemStore())
const knowledgeStore = useKnowledgeStore()
const {
  documentInfo,
  currentDocState,
  documentContentJson,
  documentSheetSnapshot,
  documentBoardSnapshot,
  showKnowledgeLeftPanel,
  documentError,
} = storeToRefs(knowledgeStore)
const { userInfo } = storeToRefs(useUserStore())
const { collaborating_persons, handleCollaboratorsChange, resetCollaborators } = useDocumentCollaborators()
const { handleCollect } = useCollect()
const { fetchDocContextUsers } = usePersonSearch()
const { canRef } = useAbility()
const canEditDoc = canRef(DocumentAbility.DOC_EDIT)
const canShareDoc = canRef(DocumentAbility.DOC_SHARE)
const canCollectDoc = computed(() => isLoggedIn())

const isWordDocument = computed(() => documentInfo.value.type === DocumentType.WORD)
const isSheetDocument = computed(() => documentInfo.value.type === DocumentType.SHEET)
const isBoardDocument = computed(() => documentInfo.value.type === DocumentType.BOARD)
const isMindDocument = computed(() => documentInfo.value.type === DocumentType.MIND)
const defaultTitle = computed(() => {
  if (isSheetDocument.value) return '无标题表格'
  if (isBoardDocument.value) return '无标题画板'
  if (isMindDocument.value) return '无标题思维导图'
  return '无标题文档'
})
const editorKey = computed(() => `${documentInfo.value.id}-${documentInfo.value.type}-${currentDocState.value.mode}`)
import { auth as authApi } from '@sk/api'
import { to } from 'await-to-js'
const collaborationBaseUrl = import.meta.env.VITE_APP_COLLABORATE_URL as string
const collaborationToken = ref('')

const refreshCollaborationTicket = async () => {
  const [err, res] = await to(authApi.createWsTicket())
  if (!err && res?.data?.ticket) {
    collaborationToken.value = res.data.ticket
  }
}

const wordEditorProps = useWordEditorProps({
  documentInfo,
  userInfo,
  fetchDocContextUsers,
})

const wordHeaderStyle = computed(() => ({
  position: 'fixed' as const,
  top: '52px',
  left: `${knowledgeSidebarWidth.value}px`,
  right: '0',
  zIndex: 200,
}))

const wordMainStyle = computed(() => ({
  paddingTop: '40px',
}))

const toggleInputChange = (state: { text: string; flag: boolean }) => {
  knowledgeStore.handleUpdateDocumentName(documentInfo.value.id, state.text, 'outer', () => {
    state.flag = false
  })
}

const onWordTitleUpdate = (val: string) => {
  knowledgeStore.handleUpdateDocumentName(documentInfo.value.id, val, 'editor')
}

const changeToEdit = async () => {
  await refreshCollaborationTicket()
  knowledgeStore.updateNode(documentInfo.value.id, { mode: 'edit' })
}

const setPreviewMode = () => {
  knowledgeStore.updateNode(documentInfo.value.id, { mode: 'preview' })
  knowledgeStore.initDocumentDetail(false)
}

watch(
  () => currentDocState.value.id,
  (val: string) => {
    if (val) {
      resetCollaborators()
      knowledgeStore.initDocumentDetail()
      refreshCollaborationTicket()
    }
  },
  { immediate: true },
)

onMounted(() => {
  // 冷启动直达文档渲染后，闲时自动预加载其余全部编辑器
  preloadAllEditorsOnIdle(2500)
})
</script>

<style lang="less" scoped></style>
