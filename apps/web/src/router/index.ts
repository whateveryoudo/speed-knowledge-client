import { createRouter, createWebHistory } from 'vue-router'
import { preloadAllEditorsOnIdle } from '#sk-web/plugins/ensureEditors'
import { SpaceMemberRole } from '@sk/types'
import { isLoggedIn } from '@sk/utils'
import { useUserStore } from '#sk-web/store/useUserStore'
const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/',
      name: 'basic',
      redirect: '/dashboard',
      component: () => import('../layouts/BasicLayout.vue'),
      children: [
        {
          path: '/dashboard',
          name: 'dashboard',
          component: () => import('../views/dashboard/index.vue'),
          redirect: '/dashboard/start',
          children: [
            {
              path: 'start',
              component: () => import('../views/dashboard/start/index'),
            },
            {
              path: 'collect',
              component: () => import('../views/collect/index.vue'),
            },
            {
              path: 'knowledge',
              component: () => import('../views/dashboard/knowledgeMain/index.vue'),
            },
            {
              path: 'public-area',
              component: () => import('../views/dashboard/publicArea/index.vue'),
            },
            { path: 'team', component: () => import('../views/team/TeamList.vue') },
            {
              path: 'team/:team_slug',
              component: () => import('../views/team/workspace/index.vue'),
              redirect: (to) => `/dashboard/team/${to.params.team_slug}/knowledge`,
              children: [
                {
                  path: 'knowledge',
                  component: () => import('../views/team/workspace/knowledge/index.vue'),
                },
                {
                  path: 'activities',
                  component: () => import('../views/team/workspace/activities/index.vue'),
                },
                {
                  path: 'topics',
                  component: () => import('../views/team/workspace/topics/index.vue'),
                },
                {
                  path: 'members',
                  component: () => import('../views/team/workspace/members/index.vue'),
                },
              ],
            },
          ],
        },
        {
          path: '/:team_slug/knowledge',
          name: 'knowledge',
          component: () => import('../views/knowledge/index.vue'),
          redirect: '/:team_slug/knowledge/',
          meta: {
            guestEntry: true,
          },
          children: [
            {
              path: '/:team_slug/knowledge/',
              component: () => import('../views/knowledge/Home.vue'),
            },
            {
              path: '/:team_slug/knowledge/:knowledge_slug',
              component: () => import('../views/knowledge/Home.vue'),
            },
            {
              path: '/:team_slug/knowledge/:knowledge_slug/document/:document_slug',
              component: () => import('../views/knowledge/document/index.vue'),
            },
          ],
        },
        {
          path: '/:team_slug/knowledge/:knowledge_slug/manage',
          component: () => import('../views/knowledge/manage/index.vue'),
          children: [
            {
              path: '/:team_slug/knowledge/:knowledge_slug/manage/auth',
              component: () => import('../views/knowledge/manage/AuthManage.vue'),
              meta: {
                menuKey: 'auth',
              },
            },
          ],
        },
        // 邀请链接-知识库
        {
          path: '/:team_slug/:resource_type/:knowledge_slug/invite',
          component: () => import('../views/invite/KnowledgeInvite.vue'),
        },
        // 邀请链接-文档
        {
          path: '/:team_slug/:resource_type/:knowledge_slug/:document_slug/invite',
          component: () => import('../views/invite/DocumentInvite.vue'),
        },
        // 邀请链接-组织（空间/团队）
        {
          path: '/invite/org',
          name: 'orgInvite',
          component: () => import('../views/invite/OrgInvite.vue'),
        },
        {
          path: '/organizations/new',
          name: 'createSpace',
          component: () => import('../views/space/CreateSpace.vue'),
        },
        {
          path: '/space/manage',
          name: 'spaceManage',
          component: () => import('../views/space/manage/index.vue'),
          redirect: '/space/manage/contacts',
          meta: {
            roles: [SpaceMemberRole.OWNER, SpaceMemberRole.ADMIN],
          },
          children: [
            {
              path: 'contacts',
              component: () => import('../views/space/manage/contacts/index.vue'),
            },
            {
              path: 'overview',
              component: () => import('../views/space/manage/components/PlaceholderView.vue'),
              props: { title: '空间总览', description: '空间运行数据概览统计建设中，敬请期待！' },
            },
            {
              path: 'permissions',
              component: () => import('../views/space/manage/permissions/index.vue'),
            },
            {
              path: 'admins',
              component: () => import('../views/space/manage/admins/index.vue'),
            },
            {
              path: 'team',
              component: () => import('../views/space/manage/components/PlaceholderView.vue'),
              props: { title: '团队管理', description: '空间内部多团队跨组管理建设中，敬请期待！' },
            },
            {
              path: 'security',
              component: () => import('../views/space/manage/components/PlaceholderView.vue'),
              props: { title: '安全中心', description: '安全审计日志与访问风控策略建设中，敬请期待！' },
            },
            {
              path: 'cost',
              component: () => import('../views/space/manage/components/PlaceholderView.vue'),
              props: { title: '费用中心', description: '企业账单、订购套餐与用量配额建设中，敬请期待！' },
            },
            {
              path: 'settings',
              component: () => import('../views/space/manage/components/PlaceholderView.vue'),
              props: { title: '空间设置', description: '空间基本信息设置与高级删除设置建设中，敬请期待！' },
            },
            {
              path: 'statistics',
              component: () => import('../views/space/manage/components/PlaceholderView.vue'),
              props: { title: '数据统计', description: '旗舰版深度知识图谱与文档阅读转化率分析建设中，敬请期待！' },
            },
            {
              path: 'trash',
              component: () => import('../views/space/manage/components/PlaceholderView.vue'),
              props: { title: '回收站', description: '空间已删资源深度留存与撤销恢复中心建设中，敬请期待！' },
            },
          ],
        },
      ],
    },
    {
      path: '/login',
      name: 'login',
      component: () => import('../views/login/index.vue'),
    },
  ],
})
const whiteList = ['/login']

const sanitizeRedirect = (raw?: unknown): string => {
  if (typeof raw !== 'string' || !raw || raw.startsWith('/login')) {
    return '/dashboard'
  }
  return raw
}

router.beforeEach(async (to, _from, next) => {
  const userStore = useUserStore()
  const hasSession = isLoggedIn()

  if (to.path === '/login') {
    if (hasSession && (await userStore.ensureUserInfo())) {
      next(sanitizeRedirect(to.query.redirect))
    } else {
      next()
    }
    return
  }

  if (whiteList.includes(to.path) || to.meta.guestEntry) {
    next()
    return
  }

  if (hasSession && (await userStore.ensureUserInfo())) {
    next()
  } else {
    userStore.clearUserInfo()
    next({ path: '/login', query: { redirect: to.fullPath } })
  }
})

router.afterEach((to) => {
  const isLoginPage = to.path === '/login'

  // 用户已登录状态：
  // 1. 若进入非文档页面（工作台、空间设置等）：1.5s 后空闲全量预热；
  // 2. 若冷启动直接进入文档：当前文档绝对优先按需加载，2.5s 后（当前文档已出字并进入阅读状态）在后台静默预热其余全部编辑器。
  if (isLoggedIn() && !isLoginPage) {
    const isDocumentPage = to.path.includes('/document/')
    preloadAllEditorsOnIdle(isDocumentPage ? 2500 : 1500)
  }
})

export default router
