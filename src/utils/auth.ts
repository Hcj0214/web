import { useUserStore } from '@/stores/user'
import router from '@/router'
import { ElMessage } from 'element-plus'

let refreshTimer: number | null = null

/**
 * 初始化刷新令牌定时器
 * 自动在令牌过期前刷新令牌，保持用户登录状态
 * @param expiresIn 令牌有效期（秒）
 */
export function setupRefreshTokenTimer(expiresIn: number = 3600) {
  // 清除之前的定时器（如果存在）
  clearRefreshTokenTimer()
  
  // 在令牌过期前15分钟刷新
  const refreshInterval = (expiresIn - 15 * 60) * 1000 
  
  // 设置新的定时器
  refreshTimer = window.setInterval(async () => {
    const userStore = useUserStore()
    if (userStore.token) {
      try {
        const success = await userStore.refreshToken()
        if (!success) {
          // 刷新失败，提示用户
          ElMessage.warning('会话已过期，请重新登录')
          clearRefreshTokenTimer()
          router.push('/login')
        }
      } catch (error) {
        console.error('令牌刷新失败:', error)
        ElMessage.error('会话刷新失败，请重新登录')
        clearRefreshTokenTimer()
        userStore.clearUserInfo()
        router.push('/login')
      }
    } else {
      // 没有令牌，清除定时器
      clearRefreshTokenTimer()
    }
  }, refreshInterval)
}

/**
 * 清除刷新令牌定时器
 */
export function clearRefreshTokenTimer() {
  if (refreshTimer !== null) {
    window.clearInterval(refreshTimer)
    refreshTimer = null
  }
}

/**
 * 检查是否已登录
 */
export function checkAuth() {
  const token = localStorage.getItem('token')
  return !!token
}

/**
 * 获取保存的令牌
 */
export function getToken() {
  return localStorage.getItem('token')
}

/**
 * 保存令牌
 */
export function saveToken(token: string) {
  localStorage.setItem('token', token)
}

/**
 * 清除令牌和用户信息
 */
export function clearAuth() {
  localStorage.removeItem('token')
  clearRefreshTokenTimer()
} 