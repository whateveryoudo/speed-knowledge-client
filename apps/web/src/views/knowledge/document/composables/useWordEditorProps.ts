import { computed, type Ref } from 'vue'
import { apiVersion } from '@sk/api'
import { getCsrfToken } from '@sk/utils'
import type { DocumentItem } from '@sk/types'
import type { UserInfo } from '@sk/types'

/**
 * Word 编辑器 props（含 collaborationConfig）。
 *
 * @see ../COLLABORATION.md
 * computed 仅跟踪 documentInfo.id / knowledge_id；改 name 不会重算。
 * 若 documentInfo 整对象替换导致重算，每次都会 new collaborationConfig 对象 → useCollaboration 全量重建。
 */
export function useWordEditorProps(options: {
  documentInfo: Ref<DocumentItem>
  userInfo: Ref<UserInfo>
  fetchDocContextUsers: (documentId: string, query: string) => Promise<UserInfo[]>
}) {
  const { documentInfo, fetchDocContextUsers } = options
  // 这里不再注入 collaborationConfig，WordEditor.vue内部（用了共用@speed-collaboration/vue3包）
  return computed(() => {
    const baseUrl = import.meta.env.VITE_APP_PROXY_URL + apiVersion
    return {
      ai: {
        doubao: {
          url: baseUrl + '/ai/doubao/stream',
          header: {
            'X-CSRF-TOKEN': getCsrfToken() || '',
          },
          bodyParams: (action: string, content: string, customPrompt: string): Record<string, any> => ({
            action,
            content,
            customPrompt,
          }),
        },
      },
      mentionUserFetch: async (query: string) => {
        return await fetchDocContextUsers(documentInfo.value.id, query)
      },
    }
  })
}
