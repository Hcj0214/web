import { createRouter, createWebHistory, RouteRecordRaw } from 'vue-router'
import MainLayout from '@/layout/MainLayout.vue'
import { RouteLocationNormalized, NavigationGuardNext } from 'vue-router'
import { useUserStore } from '@/stores/user'  // 假设你有一个用户状态管理

const routes: RouteRecordRaw[] = [
  {
    path: '/',
    redirect: '/login'
  },
  {
    path: '/login',
    name: 'Login',
    component: () => import('@/views/login/index.vue'),
    meta: { title: '登录' }
  },
  {
    path: '/visualization',
    name: 'Visualization',
    component: () => import('@/views/visualization/VisualizationApp.vue'),
    meta: { 
      title: '智慧果园可视化大屏',
      icon: 'TrendCharts'
    }
  },
  {
    path: '/admin',
    component: MainLayout,
    redirect: '/admin/dashboard',
    children: [
      {
        path: 'dashboard',
        name: 'Dashboard',
        component: () => import('@/views/dashboard/index.vue'),
        meta: { title: '首页', icon: 'Odometer' }
      },
      {
        path: 'device',
        name: 'Device',
        component: () => import('@/views/device/index.vue'),
        meta: { title: '设备管理', icon: 'Monitor' }
      },
      {
        path: 'field',
        name: 'Field',
        component: () => import('@/views/field/index.vue'),
        meta: { title: '田间管理', icon: 'Crop' }
      },
      {
        path: 'user',
        name: 'User',
        component: () => import('@/views/user/index.vue'),
        meta: { 
          title: '人员管理', 
          icon: 'User'
        }
      },
      {
        path: 'ai-assistant',
        name: 'AiAssistant',
        component: () => import('@/views/aiAssistant/index.vue'),
        meta: { 
          title: 'AI助手', 
          icon: 'ChatLineSquare'
        }
      },
      {
        path: 'feedback',
        name: 'Feedback',
        component: () => import('@/views/feedback/index.vue'),
        meta: { title: '用户填报和反馈', icon: 'ChatDotRound' }
      },
      {
        path: 'logs',
        name: 'Logs',
        redirect: '/admin/logs/login',
        meta: { 
          title: '日志管理', 
          icon: 'Tickets',
          roles: ['admin']  // 只有管理员可以访问
        },
        children: [
          {
            path: 'login',
            name: 'LoginLog',
            component: () => import('@/views/logs/login.vue'),
            meta: { 
              title: '登录日志',
              roles: ['admin']
            }
          },
          {
            path: 'operation',
            name: 'OperationLog',
            component: () => import('@/views/logs/operation.vue'),
            meta: { 
              title: '操作日志',
              roles: ['admin']
            }
          },
          {
            path: 'error',
            name: 'ErrorLog',
            component: () => import('@/views/logs/error.vue'),
            meta: { 
              title: '异常日志',
              roles: ['admin']
            }
          }
        ]
      },
      {
        path: 'farming',
        name: 'farming',
        component: () => import('@/views/farming/index.vue'),
        meta: {
          title: '农事管理',
          icon: 'farming'
        }
      }
    ]
  },
  {
    path: '/user',
    component: MainLayout,
    redirect: '/user/dashboard',
    children: [
      {
        path: 'dashboard',
        name: 'UserDashboard',
        component: () => import('@/views/dashboard/index.vue'),
        meta: { title: '用户首页', icon: 'Odometer' }
      },
      {
        path: 'device',
        name: 'UserDevice',
        component: () => import('@/views/device/index.vue'),
        meta: { title: '设备查看', icon: 'Monitor' }
      },
      {
        path: 'field',
        name: 'UserField',
        component: () => import('@/views/field/index.vue'),
        meta: { title: '田间查看', icon: 'Crop' }
      },
      {
        path: 'feedback',
        name: 'UserFeedback',
        component: () => import('@/views/feedback/index.vue'),
        meta: { title: '填报和反馈', icon: 'ChatDotRound' }
      }
    ]
  }
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

// 修改路由守卫
router.beforeEach((
  to: RouteLocationNormalized,
  from: RouteLocationNormalized,
  next: NavigationGuardNext
) => {
  const userStore = useUserStore()

  // 如果是访问可视化页面，重定向到可视化 HTML
  if (to.name === 'Visualization') {
    window.open(`${window.location.origin}/visualization.html`, '_blank')
    // 保持在当前页面
    next(false)
    return
  }

  // 获取用户是否已登录
  const isLoggedIn = userStore.isLoggedIn()
  
  // 如果访问的是需要登录的页面，但用户未登录，则重定向到登录页
  if (to.path.startsWith('/admin') && !isLoggedIn) {
    next({ 
      path: '/login', 
      query: { redirect: to.fullPath } // 保存原本要访问的地址，登录成功后可以跳转回去
    })
    return
  }

  // 检查路由是否需要特定角色权限
  if (to.meta.roles) {
    if (!userStore.isAdmin()) {
      next('/admin/dashboard')  // 如果不是管理员，重定向到首页
      return
    }
  }

  // 设置标题
  document.title = (to.meta.title as string) || '智慧果园管理系统'
  next()
})

export default router 
