import { computed, type Ref } from 'vue'
import type { SpaceDepartmentItem } from '@sk/types'

/**
 * 根据部门树构建 ID -> 完整路径 与 名称 -> 完整路径 映射，供用户悬浮卡片使用
 */
export function useDeptPathMaps(
  departmentTree: Ref<SpaceDepartmentItem[]>,
  fallbackSpaceName: Ref<string | undefined>,
) {
  const deptPathMaps = computed(() => {
    const byId = new Map<string, string>()
    const byName = new Map<string, string>()
    const walk = (nodes: SpaceDepartmentItem[], parentPath: string) => {
      for (const node of nodes) {
        const fullPath = parentPath ? `${parentPath}-${node.name}` : node.name
        byId.set(node.id, fullPath)
        byName.set(node.name, fullPath)
        if (node.children?.length) {
          walk(node.children, fullPath)
        }
      }
    }
    walk(departmentTree.value, '')
    return { byId, byName }
  })

  const resolveDeptPathById = (deptId?: string | null, fallbackName?: string | null) => {
    if (deptId && deptPathMaps.value.byId.has(deptId)) {
      return deptPathMaps.value.byId.get(deptId) || ''
    }
    return fallbackName || fallbackSpaceName.value || '-'
  }

  const resolveMemberDeptText = (departmentNames?: string[]) => {
    const names = departmentNames || []
    if (!names.length) {
      return fallbackSpaceName.value || '-'
    }
    return names.map((name) => deptPathMaps.value.byName.get(name) || name).join('、')
  }

  return {
    resolveDeptPathById,
    resolveMemberDeptText,
  }
}
