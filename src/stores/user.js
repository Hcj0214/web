import { defineStore } from 'pinia'
import { ref } from 'vue'
import { 
  login, 
  logout, 
  getUserInfo, 
  getCaptcha,
  getRememberedInfo,
  saveRememberedInfo,
  clearRememberedInfo,
  refreshToken
} from '@/api/user'
import { ElMessage } from 'element-plus'
import { setupRefreshTokenTimer, clearRefreshTokenTimer } from '@/utils/auth'

export const useUserStore = defineStore('user', () => {
  // 状态
  const token = ref(localStorage.getItem('token') || '')
  const userInfo = ref(null)
  const isLoading = ref(false)
  const captchaId = ref('')

  // getters
  const isLoggedIn = () => !!token.value
  const isAdmin = () => userInfo.value?.role === 'admin'

  // actions
  async function loginAction(params) {
    try {
      isLoading.value = true
      
      // 检查验证码参数是否存在
      if (!params.captchaId || !params.captchaCode) {
        ElMessage.error('请输入验证码');
        return false;
      }
      
      // 验证参数不能为空
      if (!params.captchaId.trim() || !params.captchaCode.trim()) {
        ElMessage.error('验证码ID或验证码不能为空');
        return false;
      }
      
      // 直接登录操作，不再单独验证验证码
      const res = await login(params)
      
      // 检查响应内容
      console.log('登录响应:', res)
      
      // 保存token
      if (res.access_token) {
        token.value = res.access_token
        // 保存token到本地存储
        localStorage.setItem('token', res.access_token)
      } else if (res.token) {
        token.value = res.token
        // 保存token到本地存储
        localStorage.setItem('token', res.token)
      } else {
        throw new Error('登录响应中未包含有效的令牌')
      }
      
      // 如果响应中包含用户信息，直接保存
      if (res.userInfo) {
        userInfo.value = res.userInfo
      } else {
        // 否则尝试获取用户信息
        try {
          await getUserInfoAction()
        } catch (error) {
          console.error('获取用户信息失败:', error)
          // 即使获取用户信息失败，也继续流程，后续通过userInfo判断是否需要重新登录
        }
      }
      
      // 设置令牌刷新定时器（默认1小时过期，或者使用响应中的过期时间）
      setupRefreshTokenTimer(res.expires_in || 3600)
      
      // 如果选择记住密码，保存登录信息
      if (params.remember) {
        await saveRememberedInfo(params.identity, {
          username: params.phone,
          password: params.password
        })
      } else {
        await clearRememberedInfo(params.identity)
      }
      
      ElMessage.success(res.message || `${params.identity === 'admin' ? '管理员' : '用户'}登录成功`)
      
      // 延迟一下，确保消息显示后再执行跳转
      setTimeout(() => {
        // 如果使用管理员身份登录
        if (params.identity === 'admin') {
          window.location.href = `${window.location.origin}/admin/dashboard`;
        } else {
          window.location.href = `${window.location.origin}/user/dashboard`;
        }
      }, 1000);
      
      return true
    } catch (error) {
      console.error('登录失败:', error)
      // 登录失败时，判断是否是验证码错误
      if (error.response?.status === 401 && error.response?.data?.detail === "Invalid or expired captcha") {
        ElMessage.error('验证码无效或已过期，请重新获取');
      } else {
        ElMessage.error(error.response?.data?.message || '登录失败，请检查账号和密码')
      }
      return false
    } finally {
      isLoading.value = false
    }
  }

  async function logoutAction() {
    try {
      await logout()
      clearUserInfoAction()
      // 清除令牌刷新定时器
      clearRefreshTokenTimer()
      ElMessage.success('退出登录成功')
      return true
    } catch (error) {
      console.error('退出登录失败:', error)
      return false
    }
  }

  async function getUserInfoAction() {
    try {
      const userInfoData = await getUserInfo()
      userInfo.value = userInfoData
      return userInfoData
    } catch (error) {
      console.error('获取用户信息失败:', error)
      return null
    }
  }

  async function getCaptchaAction() {
    try {
      const captchaResponse = await getCaptcha()
      captchaId.value = captchaResponse.captchaId // 保存验证码ID
      return captchaResponse
    } catch (error) {
      console.error('获取验证码失败:', error)
      return null
    }
  }
  
  async function refreshTokenAction() {
    try {
      const result = await refreshToken()
      token.value = result.token
      localStorage.setItem('token', result.token)
      
      // 重新设置令牌刷新定时器
      setupRefreshTokenTimer(result.expiresIn || 3600)
      
      return true
    } catch (error) {
      console.error('刷新令牌失败:', error)
      clearUserInfoAction() // 令牌刷新失败时清除用户信息
      return false
    }
  }

  async function loadRememberedInfoAction(type) {
    return await getRememberedInfo(type)
  }

  function clearUserInfoAction() {
    token.value = ''
    userInfo.value = null
    localStorage.removeItem('token')
    // 清除令牌刷新定时器
    clearRefreshTokenTimer()
  }

  return { 
    token,
    userInfo,
    isLoading,
    captchaId,
    isLoggedIn,
    isAdmin,
    login: loginAction,
    logout: logoutAction,
    getUserInfo: getUserInfoAction,
    getCaptcha: getCaptchaAction,
    refreshToken: refreshTokenAction,
    loadRememberedInfo: loadRememberedInfoAction,
    clearUserInfo: clearUserInfoAction
  }
}) 