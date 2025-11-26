<template>
  <el-container class="layout-container">
    <!-- 顶部导航栏 -->
    <el-header class="main-header">
      <div class="header-left">
        <div class="logo">
          <img src="@/assets/logo.png" alt="Logo" class="logo-img">
          <span class="logo-text">贵州省山地作物智能服务平台</span>
        </div>
        <div class="env-info">
          <el-icon><Sunny /></el-icon>
          <span>{{ currentDateTime }}</span>
        </div>
      </div>
      <div class="header-right">
        <el-space>
         
          <el-button link class="header-btn" @click="toggleFullScreen">
            <el-icon><FullScreen /></el-icon>
          </el-button>
          <el-dropdown trigger="click">
            <span class="user-info">
              <el-avatar :size="32" src="https://cube.elemecdn.com/0/88/03b0d39583f48206768a7534e55bcpng.png" />
              <span>{{ userStore.userInfo?.name || '未登录' }}</span>
              <el-icon class="dropdown-icon"><ArrowDown /></el-icon>
            </span>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item @click="showChangePasswordDialog">
                  <el-icon><User /></el-icon>
                  修改密码
                </el-dropdown-item>
                <el-dropdown-item divided @click="handleLogout">
                  <el-icon><SwitchButton /></el-icon>
                  退出登录
                </el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
        </el-space>
      </div>
    </el-header>

    <el-container class="main-container">
      <!-- 左侧菜单 -->
      <el-aside :width="isCollapse ? '64px' : '200px'" class="main-aside">
        <el-menu
          :default-active="activeMenu"
          class="el-menu-vertical"
          :collapse="isCollapse"
          background-color="#00855a"
          text-color="#ffffff"
          active-text-color="#ffffff"
          :unique-opened="true"
          router
          @select="handleMenuClick"
        >
          <template v-for="menu in filteredMenus" :key="menu.path">
            <!-- 一级菜单 -->
            <el-sub-menu v-if="menu.children?.length" :index="menu.path">
              <template #title>
                <el-icon v-if="menu.meta?.icon">
                  <component :is="menu.meta.icon" />
                </el-icon>
                <span>{{ menu.meta?.title }}</span>
              </template>
              <!-- 二级菜单 -->
              <el-menu-item 
                v-for="child in menu.children" 
                :key="child.path"
                :index="`${menu.path}/${child.path}`"
              >
                <el-icon v-if="child.meta?.icon">
                  <component :is="child.meta.icon" />
                </el-icon>
                <template #title>{{ child.meta?.title }}</template>
              </el-menu-item>
            </el-sub-menu>
            <!-- 没有子菜单的情况 -->
            <el-menu-item v-else :index="menu.path">
              <el-icon><component :is="menu.meta?.icon" /></el-icon>
              <template #title>{{ menu.meta?.title }}</template>
            </el-menu-item>
          </template>
        </el-menu>

        <!-- 版权信息 -->
        <div class="copyright-info" :class="{ collapsed: isCollapse }">
          <div class="copyright-content">
            <div class="contact-info" v-if="!isCollapse">
              <div class="contact-item">
                <el-icon><User /></el-icon>
                <span>联系人：王崎</span>
              </div>
              <div class="contact-item">
                <el-icon><Phone /></el-icon>
                <span>联系电话：15603055556</span>
              </div>
            </div>
            <div class="contact-info" v-else>
              <div class="contact-item">
                <el-icon><Location /></el-icon>
              </div>
              <div class="contact-item">
                <el-icon><User /></el-icon>
              </div>
            </div>
            <div class="copyright-text">
              <div v-if="!isCollapse">
                ©省部共建公共大数据全国重点实验室 SAMLab<br>
              </div>
              <div v-else>
                © 2024
              </div>
            </div>
          </div>
        </div>

        <!-- 添加折叠按钮 -->
        <div class="collapse-btn" @click="toggleCollapse">
          <el-icon>
            <component :is="isCollapse ? 'Expand' : 'Fold'" />
          </el-icon>
        </div>
      </el-aside>

      <!-- 主内容区 -->
      <el-main class="main-content">
        <!-- 标签页导航 -->
        <el-tabs
          v-model="activeTab"
          type="card"
          class="main-tabs"
          @tab-remove="removeTab"
          @tab-click="handleTabClick"
        >
          <el-tab-pane
            v-for="item in visitedViews"
            :key="item.path"
            :label="item.title"
            :name="item.path"
            :closable="item.closable"
          >
            <!-- 路由出口 -->
            <router-view v-slot="{ Component }">
              <keep-alive>
                <component :is="Component" />
              </keep-alive>
            </router-view>
          </el-tab-pane>
        </el-tabs>
      </el-main>
    </el-container>
  </el-container>

  <!-- 修改密码对话框 -->
  <el-dialog
    v-model="passwordDialogVisible"
    title="修改密码"
    width="400px"
    :close-on-click-modal="false"
    :show-close="true"
  >
    <el-form
      ref="passwordFormRef"
      :model="passwordForm"
      :rules="passwordRules"
      label-width="100px"
      status-icon
    >
      <el-form-item label="当前密码" prop="oldPassword">
        <el-input
          v-model="passwordForm.oldPassword"
          type="password"
          show-password
          placeholder="请输入当前密码"
        />
      </el-form-item>
      <el-form-item label="新密码" prop="newPassword">
        <el-input
          v-model="passwordForm.newPassword"
          type="password"
          show-password
          placeholder="请输入新密码"
        />
      </el-form-item>
      <el-form-item label="确认密码" prop="confirmPassword">
        <el-input
          v-model="passwordForm.confirmPassword"
          type="password"
          show-password
          placeholder="请再次输入新密码"
        />
      </el-form-item>
    </el-form>
    <template #footer>
      <span class="dialog-footer">
        <el-button @click="passwordDialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="changePasswordLoading" @click="submitPasswordChange">
          确认修改
        </el-button>
      </span>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted, type Ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import type { RouteLocationNormalizedLoaded, RouteRecordRaw } from 'vue-router'
import { ElMessage, ElMessageBox, type FormInstance } from 'element-plus'
import {
  Monitor,
  ArrowDown,
  Management,
  Setting,
  ChatDotRound,
  User,
  Document,
  TrendCharts,
  Bell,
  SwitchButton,
  Expand,
  Fold,
  Grape,
  Sunny,
  Location,
  FullScreen,
  Key,
  Operation,
  Warning,
  Calendar,
  Odometer
} from '@element-plus/icons-vue'
import { useUserStore } from '@/stores/user'
import { changePassword } from '@/api/user'

interface VisitedView {
  path: string
  title: string
  component: any
  icon?: any
  closable?: boolean
}

interface MenuItem {
  index: string
  title: string
  icon?: any
  children?: {
    index: string
    title: string
    component?: any
  }[]
}

interface TabPaneContext {
  props?: {
    name?: string
  }
}

interface RouteLocation {
  meta: {
    title?: string
  }
}

const route = useRoute()
const router = useRouter()
const isCollapse = ref(false)
const activeTab = ref('')
const visitedViews: Ref<VisitedView[]> = ref([
  {
    title: '控制台',
    path: '/admin/dashboard',
    component: () => import('../views/dashboard/index.vue'),
    icon: Monitor,
    closable: false
  }
])

const activeMenu = computed(() => route.path)

const userStore = useUserStore()
const isAdmin = computed(() => userStore.isAdmin())

const menus = [
  {
    path: '/admin/dashboard',
    name: 'Dashboard',
    meta: { title: '首页', icon: Odometer }
  },
  {
    path: '/visualization',
    name: 'Visualization',
    meta: { title: '综合可视化', icon: 'TrendCharts' }
  },
  {
    path: '/admin/farming',
    name: 'Farming',
    meta: { title: '农事管理', icon: 'Calendar' }
  },
  {
    path: '/admin/device',
    meta: { title: '设备管理', icon: 'Monitor' }
  },
  {
    path: '/admin/field',
    meta: { title: '田间管理', icon: 'Crop' }
  },
  {
    path: '/admin/user',
    meta: { 
      title: '人员管理', 
      icon: 'User'
    }
  },
  {
    path: '/admin/ai-assistant',
    meta: { 
      title: 'AI助手', 
      icon: 'ChatLineSquare'
    }
  },
  {
    path: '/admin/feedback',
    meta: { title: '用户填报和反馈', icon: 'ChatDotRound' }
  },
  {
    path: '/admin/logs',
    meta: { 
      title: '日志管理', 
      icon: 'Tickets',
      roles: ['admin']
    },
    children: [
      {
        path: 'login',
        meta: { 
          title: '登录日志',
          roles: ['admin']
        }
      },
      {
        path: 'operation',
        meta: { 
          title: '操作日志',
          roles: ['admin']
        }
      },
      {
        path: 'error',
        meta: { 
          title: '异常日志',
          roles: ['admin']
        }
      }
    ]
  }
]

// 过滤菜单，只显示有权限的菜单项
const filteredMenus = computed(() => {
  return menus.filter(menu => {
    // 如果菜单需要管理员权限且用户不是管理员，则不显示
    if (menu.meta?.roles && !isAdmin.value) {
      return false
    }
    // 如果有子菜单，也需要过滤
    if (menu.children) {
      menu.children = menu.children.filter(child => {
        return !(child.meta?.roles && !isAdmin.value)
      })
      // 如果过滤后没有子菜单了，也不显示父菜单
      return menu.children.length > 0
    }
    return true
  })
})

const handleMenuClick = (index: string) => {
  const allMenus = menus.reduce((acc: any[], item) => {
    if (item.children) {
      return [...acc, ...item.children]
    }
    return [...acc, item]
  }, [])

  const menuItem = allMenus.find(item => item.path === index)
  if (menuItem) {
    addVisitedView({
      path: menuItem.path,
      title: menuItem.meta?.title || '',
      icon: menuItem.meta?.icon,
      component: menuItem.component,
      closable: true
    })
    router.push(menuItem.path)
  }
}

const handleTabClick = (tab: TabPaneContext) => {
  const path = tab.props?.name as string
  router.push(path)
}

const removeTab = (targetPath: string) => {
  if (visitedViews.value.length <= 1) {
    ElMessage.warning('至少保留一个标签页')
    return
  }
  
  const tabs = visitedViews.value
  let activePath = activeTab.value
  
  if (activePath === targetPath) {
    tabs.forEach((tab: VisitedView, index: number) => {
      if (tab.path === targetPath) {
        const nextTab = tabs[index + 1] || tabs[index - 1]
        if (nextTab) {
          activePath = nextTab.path
        }
      }
    })
  }
  
  visitedViews.value = tabs.filter((tab: VisitedView) => tab.path !== targetPath)
  
  if (activePath && activePath !== targetPath) {
    router.push(activePath)
  }
}

watch(
  () => route.path,
  async (newPath: string) => {
    const currentRoute = router.currentRoute.value as RouteLocation
    const title = currentRoute.meta.title as string || '未命名'
    
    // 查找对应的菜单项以获取图标
    const menuItem = menus.find(item => item.path === newPath)
    
    if (!visitedViews.value.find((v: VisitedView) => v.path === newPath)) {
      // 动态导入组件
      const component = await router.currentRoute.value.matched[1]?.components?.default
      
      visitedViews.value.push({
        title,
        path: newPath,
        component,
        icon: menuItem?.meta?.icon,
        closable: newPath !== '/admin/dashboard'
      })
    }
    activeTab.value = newPath
  },
  { immediate: true }
)

const currentDateTime = ref('')

const updateDateTime = () => {
  const now = new Date()
  const date = now.toLocaleDateString('zh-CN', {
    month: '2-digit',
    day: '2-digit',
    weekday: 'long'
  })
  const time = now.toLocaleTimeString('zh-CN', {
    hour: '2-digit',
    minute: '2-digit'
  })
  currentDateTime.value = `${date} ${time}`
}

onMounted(async () => {
  // 更新日期时间
  updateDateTime()
  setInterval(updateDateTime, 1000)
  
  // 加载用户信息
  console.log('MainLayout组件挂载，获取用户信息...')
  try {
    const token = localStorage.getItem('token')
    console.log('当前token:', token ? '存在' : '不存在')
    
    if (token) {
      const result = await userStore.getUserInfo()
      console.log('获取用户信息结果:', result ? '成功' : '失败')
      console.log('用户信息:', userStore.userInfo)
    } else {
      console.warn('没有token，无法获取用户信息')
      // 如果没有token，重定向到登录页
      router.replace('/login')
    }
  } catch (error) {
    console.error('获取用户信息出错:', error)
  }
})

const currentLang = ref('zh')

const toggleFullScreen = () => {
  if (!document.fullscreenElement) {
    document.documentElement.requestFullscreen()
  } else {
    document.exitFullscreen()
  }
}

const toggleCollapse = () => {
  isCollapse.value = !isCollapse.value
}

const addVisitedView = (view: VisitedView) => {
  if (visitedViews.value.some((v: VisitedView) => v.path === view.path)) return
  visitedViews.value.push(Object.assign({}, view))
}

// 修改密码相关
const passwordDialogVisible = ref(false)
const passwordFormRef = ref<FormInstance>()
const changePasswordLoading = ref(false)
const passwordForm = ref({
  oldPassword: '',
  newPassword: '',
  confirmPassword: ''
})

// 密码验证规则
const validatePass = (rule: any, value: string, callback: any) => {
  if (value === '') {
    callback(new Error('请输入密码'))
  } else {
    if (passwordForm.value.confirmPassword !== '') {
      passwordFormRef.value?.validateField('confirmPassword')
    }
    callback()
  }
}

const validateConfirmPass = (rule: any, value: string, callback: any) => {
  if (value === '') {
    callback(new Error('请再次输入密码'))
  } else if (value !== passwordForm.value.newPassword) {
    callback(new Error('两次输入密码不一致'))
  } else {
    callback()
  }
}

const passwordRules = {
  oldPassword: [{ required: true, message: '请输入当前密码', trigger: 'blur' }],
  newPassword: [
    { required: true, trigger: 'blur', validator: validatePass },
    { min: 6, message: '密码长度不能少于6个字符', trigger: 'blur' }
  ],
  confirmPassword: [
    { required: true, trigger: 'blur', validator: validateConfirmPass }
  ]
}

// 打开修改密码对话框
const showChangePasswordDialog = () => {
  passwordDialogVisible.value = true
  // 重置表单
  passwordForm.value = {
    oldPassword: '',
    newPassword: '',
    confirmPassword: ''
  }
}

// 提交密码修改
const submitPasswordChange = async () => {
  if (!passwordFormRef.value) return
  
  await passwordFormRef.value.validate(async (valid: boolean) => {
    if (valid) {
      changePasswordLoading.value = true
      try {
        await changePassword({
          oldPassword: passwordForm.value.oldPassword,
          newPassword: passwordForm.value.newPassword,
          confirmPassword: passwordForm.value.confirmPassword
        })
        
        // 成功提示
        ElMessage.success('密码修改成功，请重新登录')
        passwordDialogVisible.value = false
        
        // 退出登录，重定向到登录页
        setTimeout(() => {
          handleLogout()
        }, 1500)
      } catch (error: any) {
        console.error('修改密码失败:', error)
        ElMessage.error(error.response?.data?.message || '修改密码失败，请稍后重试')
      } finally {
        changePasswordLoading.value = false
      }
    }
  })
}

// 退出登录
const handleLogout = async () => {
  try {
    await ElMessageBox.confirm('确定要退出登录吗?', '提示', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    })
    
    await userStore.logout()
    // 清除标签页
    visitedViews.value = []
    // 使用replace模式导航到登录页，这样浏览器历史记录中不会保留当前页面
    router.replace('/login')
    ElMessage.success('已退出登录')
  } catch (error) {
    // 用户取消退出或发生错误，不做任何处理
  }
}
</script>

<style scoped>
.layout-container {
  height: 100vh;
  background-color: #f5f7f9;
}

.main-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  height: 60px !important;
  padding: 0 20px;
  background-color: #00855a;
  box-shadow: 0 1px 4px rgba(0,0,0,0.1);
  color: #fff;
}

.logo-text {
  font-size: 20px;
  font-weight: bold;
  color: #fff;
}

.main-container {
  height: calc(100vh - 60px);
}

.main-aside {
  background-color: #00855a;
  transition: width 0.3s;
  box-shadow: 2px 0 8px rgba(0,0,0,0.15);
  position: relative;
}

.el-menu-vertical {
  border: none;
}

.el-menu-vertical:not(.el-menu--collapse) {
  width: 200px;
}

.main-content {
  padding: 20px;
  background-color: #f5f7f9;
}

.logo-container {
  height: 60px;
  display: flex;
  align-items: center;
  padding: 0 16px;
  background-color: #00855a;
  color: #fff;
}

.logo-img {
  width: 40px;
  height: 40px;
  object-fit: contain;
  animation: bounce 2s infinite;
}

.header-top {
  display: flex;
  justify-content: space-between;
  align-items: center;
  height: 48px;
  padding: 0 16px;
  background: linear-gradient(90deg, #00855a 0%, #009b6a 100%);
  color: #fff;
}

.header-left {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
}

.date-time, .weather, .location {
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 4px 8px;
  border-radius: 4px;
  transition: all 0.3s;
}

.date-time:hover, .weather:hover, .location:hover {
  background: rgba(255, 255, 255, 0.1);
}

.header-right {
  display: flex;
  align-items: center;
}

.header-btn {
  display: flex;
  align-items: center;
  gap: 4px;
  color: #fff;
  font-size: 13px;
  padding: 4px 8px;
  border-radius: 4px;
  transition: all 0.3s;
}

.header-btn:hover {
  transform: translateY(-1px);
  background: rgba(255, 255, 255, 0.15);
}

.header-right :deep(.el-divider) {
  background-color: rgba(255, 255, 255, 0.2);
  margin: 0 8px;
  height: 16px;
}

.language-switch, .user-info {
  display: flex;
  align-items: center;
  gap: 4px;
  cursor: pointer;
  font-size: 13px;
  color: #fff;
  padding: 4px 8px;
  border-radius: 4px;
  transition: all 0.3s;
}

.language-switch:hover, .user-info:hover {
  background: rgba(255, 255, 255, 0.1);
  color: #fff;
}

.tabs-container {
  padding: 8px 16px 0;
  background-color: #fff;
  border-bottom: 1px solid #e8f5e9;
  margin-bottom: 20px;
}

.el-aside {
  background-color: #00855a;
  transition: width 0.3s;
  box-shadow: 2px 0 8px rgba(0,0,0,0.15);
}

.el-menu-vertical {
  border-right: none;
  height: calc(100% - 60px);
}

.el-menu-item {
  margin: 4px 8px;
  border-radius: 4px;
  height: 50px;
  line-height: 50px;
  transition: background-color 0.3s;
  border-left: 3px solid transparent;
}

.el-menu-item:hover {
  background-color: #009b6a !important;
  border-left-color: #00b77e;
}

.el-menu-item.is-active {
  background: linear-gradient(90deg, #00b77e 0%, #009b6a 100%) !important;
  color: #ffffff !important;
}

:deep(.el-tabs__nav) {
  border: none !important;
}

:deep(.el-tabs__item) {
  height: 32px;
  line-height: 32px;
  border: none !important;
  background-color: #f5f7f9;
  margin-right: 4px;
  border-radius: 4px;
  transition: all 0.3s;
}

:deep(.el-tabs__item.is-active) {
  background-color: #00855a;
  color: #fff;
}

:deep(.el-tabs__item:hover) {
  color: #00855a;
  transform: translateY(-1px);
}

:deep(.el-tabs__item.is-active:hover) {
  color: #fff;
}

.tab-icon {
  margin-right: 4px;
  font-size: 14px;
}

@keyframes rotate {
  from {
    transform: rotate(0deg);
  }
  to {
    transform: rotate(360deg);
  }
}

.el-menu-item {
  margin: 4px 8px;
  border-radius: 4px;
  height: 50px;
  line-height: 50px;
  transition: background-color 0.3s;
  border-left: 3px solid transparent;
}

.el-menu-item:hover {
  background-color: #009b6a !important;
  border-left-color: #00b77e;
}

.el-menu-item :deep(.el-icon),
:deep(.el-sub-menu__title .el-icon) {
  font-size: 18px;
  margin-right: 10px;
}

.notice-badge {
  margin-right: 20px;
  cursor: pointer;
  font-size: 20px;
  color: #fff;
}

.user-info .el-avatar {
  margin-right: 8px;
  border: 2px solid rgba(255, 255, 255, 0.2);
  transition: border-color 0.3s;
}

:deep(.el-sub-menu__title) {
  margin: 4px 8px;
  border-radius: 4px;
  height: 50px;
  line-height: 50px;
  transition: background-color 0.3s;
  border-left: 3px solid transparent;
}

:deep(.el-sub-menu__title:hover) {
  background-color: #009b6a !important;
  border-left-color: #00b77e;
}

:deep(.el-sub-menu.is-active .el-sub-menu__title) {
  color: #00b77e !important;
}

.el-menu-item + .el-menu-item,
.el-sub-menu + .el-menu-item,
.el-menu-item + .el-sub-menu,
.el-sub-menu + .el-sub-menu {
  margin-top: 4px;
}

.el-menu-item,
:deep(.el-sub-menu__title) {
  position: relative;
  border-left: 3px solid transparent;
  transition: border-color 0.3s, background-color 0.3s;
}

.el-menu-item:hover,
:deep(.el-sub-menu__title:hover) {
  border-left-color: #00b77e;
}

.el-menu-item::after,
:deep(.el-sub-menu__title::after) {
  display: none;
}

:deep(.notice-badge .el-badge__content) {
  background-color: #f56c6c;
}

:deep(.el-dropdown-menu__item) {
  display: flex;
  align-items: center;
  gap: 8px;
}

:deep(.el-dropdown-menu__item .el-icon) {
  margin-right: 4px;
}

.user-info .el-avatar {
  margin-right: 8px;
  border: 2px solid rgba(255, 255, 255, 0.2);
  transition: all 0.3s;
}

.user-info:hover .el-avatar {
  border-color: #00b77e;
}

@keyframes bellShake {
  0% { transform: rotate(0); }
  25% { transform: rotate(10deg); }
  75% { transform: rotate(-10deg); }
  100% { transform: rotate(0); }
}

.notice-badge:hover .el-icon {
  animation: bellShake 0.4s ease-in-out;
}

.content-area {
  background-color: #fff;
  border-radius: 4px;
  padding: 20px;
  min-height: calc(100vh - 240px);
  box-shadow: 0 1px 4px rgba(0,0,0,0.05);
}

.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.3s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

.collapse-btn {
  position: absolute;
  bottom: 20px;
  left: 50%;
  transform: translateX(-50%);
  width: 32px;
  height: 32px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(255, 255, 255, 0.1);
  border-radius: 4px;
  cursor: pointer;
  color: #fff;
  transition: all 0.3s;
  animation: pulse 2s infinite;
}

/* 版权信息样式 */
.copyright-info {
  position: absolute;
  bottom: 70px;
  left: 0;
  right: 0;
  padding: 15px 10px;
  background: rgba(0, 0, 0, 0.2);
  border-top: 1px solid rgba(255, 255, 255, 0.1);
  transition: all 0.3s;
}

.copyright-info.collapsed {
  bottom: 70px;
  padding: 10px 5px;
  text-align: center;
}

.copyright-content {
  color: #fff;
  font-size: 12px;
  line-height: 1.4;
}

.contact-info {
  margin-bottom: 8px;
}

.contact-item {
  display: flex;
  align-items: center;
  margin-bottom: 4px;
  gap: 6px;
}

.contact-item .el-icon {
  font-size: 14px;
  color: rgba(255, 255, 255, 0.8);
  flex-shrink: 0;
}

.contact-item span {
  font-size: 11px;
  color: rgba(255, 255, 255, 0.9);
}

.copyright-text {
  font-size: 10px;
  color: rgba(255, 255, 255, 0.7);
  text-align: center;
  line-height: 1.3;
  margin-top: 5px;
  padding-top: 5px;
  border-top: 1px solid rgba(255, 255, 255, 0.1);
}

/* 折叠状态下的样式调整 */
.copyright-info.collapsed .contact-item {
  justify-content: center;
  margin-bottom: 6px;
}

.copyright-info.collapsed .contact-item .el-icon {
  font-size: 16px;
}

.collapse-btn:hover {
  background: rgba(255, 255, 255, 0.2);
}

.el-menu-item {
  margin: 4px 8px;
  border-radius: 4px;
  height: 50px;
  line-height: 50px;
}

.el-menu-item :deep(.el-icon) {
  font-size: 18px;
  margin-right: 10px;
  width: 24px;
  text-align: center;
}

:deep(.el-menu-item span) {
  font-size: 14px;
  margin-left: 4px;
}

.logo {
  display: flex;
  align-items: center;
  gap: 10px;
  position: relative;
}

.logo-text {
  font-size: 20px;
  font-weight: bold;
  color: #fff;
  letter-spacing: 1px;
}

.env-info {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-left: 40px;
  font-size: 13px;
  color: rgba(255, 255, 255, 0.9);
}

.weather-btn {
  background: rgba(255, 255, 255, 0.1);
  border-radius: 20px;
  padding: 4px 12px;
}

.weather-btn:hover {
  background: rgba(255, 255, 255, 0.2);
  transform: translateY(-1px);
}

.user-info {
  padding: 4px 12px;
  border-radius: 20px;
  transition: all 0.3s;
}

.user-info:hover {
  background: rgba(255, 255, 255, 0.15);
}

.dropdown-icon {
  transition: transform 0.3s;
}

.user-info:hover .dropdown-icon {
  transform: rotate(180deg);
}

@keyframes bounce {
  0%, 100% { transform: translateY(0); }
  50% { transform: translateY(-2px); }
}

.notice-badge:hover .el-icon {
  animation: bellShake 0.4s ease-in-out;
}

@keyframes bellShake {
  0%, 100% { transform: rotate(0); }
  25% { transform: rotate(12deg); }
  75% { transform: rotate(-12deg); }
}

.header-btn {
  transition: all 0.3s;
}

.header-btn:hover {
  transform: translateY(-1px);
  background: rgba(255, 255, 255, 0.15);
}

.collapse-btn {
  animation: pulse 2s infinite;
}

@keyframes pulse {
  0% { box-shadow: 0 0 0 0 rgba(255, 255, 255, 0.4); }
  70% { box-shadow: 0 0 0 10px rgba(255, 255, 255, 0); }
  100% { box-shadow: 0 0 0 0 rgba(255, 255, 255, 0); }
}

/* 标签页内容区域样式 */
:deep(.el-tab-pane) {
  padding: 20px;
  background: #fff;
  border-radius: 4px;
  min-height: calc(100vh - 240px);
  box-shadow: 0 1px 4px rgba(0,0,0,0.05);
}
</style>
