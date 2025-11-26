import { defineStore } from 'pinia'
import { ref } from '@vue/runtime-core'
import { 
  login, 
  logout, 
  getUserInfo, 
  getCaptcha,
  verifyCaptcha,
  getRememberedInfo,
  saveRememberedInfo,
  clearRememberedInfo,
  refreshToken
} from '@/api/user'
import type { LoginParams, UserInfo } from '@/api/user'
import { ElMessage } from 'element-plus'

// 扩展登录参数，添加记住密码选项
interface ExtendedLoginParams extends LoginParams {
  remember?: boolean;
}

export const useUserStore = defineStore('user', () => {
  // 状态
  const token = ref(localStorage.getItem('token') || '')
  const userInfo = ref(null as UserInfo | null)
  const isLoading = ref(false)
  const captchaId = ref('')

  // getters
  const isLoggedIn = () => !!token.value
  const isAdmin = () => userInfo.value?.role === 'admin'

  // actions
  async function loginAction(params: ExtendedLoginParams) {
    try {
      isLoading.value = true
      console.log('开始登录流程，参数:', { ...params, password: '******' })
      
      // 如果有验证码信息，先验证验证码
      if (params.captchaId && params.captchaCode) {
        try {
          console.log('验证验证码:', { captchaId: params.captchaId })
          await verifyCaptcha(params.captchaId, params.captchaCode)
        } catch (error: any) {
          console.error('验证码验证失败:', error)
          ElMessage.error(error.response?.data?.message || '验证码验证失败')
          return false
        }
      }
      
      // 登录操作
      console.log('发送登录请求...')
      const res = await login(params)
      console.log('登录响应:', { 
        access_token: res.access_token ? '存在' : '不存在', 
        token_type: res.token_type,
        expires_in: res.expires_in,
        userInfo: res.userInfo ? '存在' : '不存在'
      })
      
      token.value = res.access_token
      
      // 保存token到本地存储
      localStorage.setItem('token', res.access_token)
      console.log('Token已保存到localStorage')
      
      // 直接从登录响应中获取用户信息
      userInfo.value = res.userInfo
      console.log('从登录响应中获取用户信息:', userInfo.value)
      
      // 如果登录响应中没有用户信息，再尝试获取
      if (!userInfo.value) {
        console.log('登录响应中没有用户信息，尝试单独获取...')
        await getUserInfoAction()
      }
      
      // 检查用户信息是否成功获取
      console.log('登录完成后的用户信息状态:', userInfo.value ? '已获取' : '未获取')
      
      // 如果选择记住密码，保存登录信息
      if (params.remember) {
        await saveRememberedInfo(params.identity, {
          username: params.phone,
          password: params.password
        })
      } else {
        await clearRememberedInfo(params.identity)
      }
      
      ElMessage.success(`${params.identity === 'admin' ? '管理员' : '用户'}登录成功`)
      return true
    } catch (error: any) {
      console.error('登录失败:', error)
      console.error('错误详情:', error.response?.data || error.message)
      ElMessage.error(error.response?.data?.message || '登录失败，请检查账号和密码')
      return false
    } finally {
      isLoading.value = false
    }
  }

  async function logoutAction() {
    console.log('开始登出操作...')
    try {
      if (token.value) {
        console.log('发送登出请求到后端...')
        await logout()
        console.log('后端登出请求成功')
      } else {
        console.log('没有token，跳过后端登出请求')
      }
    } catch (error) {
      console.error('后端登出请求失败:', error)
    } finally {
      console.log('清除本地存储的token和用户信息')
      localStorage.removeItem('token')
      token.value = ''
      userInfo.value = null
      console.log('登出操作完成')
    }
  }

  async function getUserInfoAction() {
    try {
      console.log('开始获取用户信息...')
      console.log('当前token状态:', token.value ? '已设置' : '未设置')
      
      if (!token.value && localStorage.getItem('token')) {
        console.log('从localStorage恢复token')
        token.value = localStorage.getItem('token') || ''
      }
      
      if (!token.value) {
        console.warn('没有可用的token，无法获取用户信息')
        return false
      }
      
      console.log('发送获取用户信息请求...')
      const res = await getUserInfo()
      console.log('获取用户信息响应:', res)
      
      userInfo.value = res
      console.log('用户信息已更新:', userInfo.value)
      return true
    } catch (error: any) {
      console.error('获取用户信息失败:', error)
      console.error('错误详情:', error.response?.data || error.message)
      if (error.response?.status === 401) {
        console.warn('token已过期或无效，准备登出')
        await logoutAction()
      }
      return false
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
      token.value = result.access_token
      localStorage.setItem('token', result.access_token)
      return true
    } catch (error) {
      console.error('刷新令牌失败:', error)
      clearUserInfoAction() // 令牌刷新失败时清除用户信息
      return false
    }
  }

  async function loadRememberedInfoAction(type: 'admin' | 'user') {
    return await getRememberedInfo(type)
  }

  function clearUserInfoAction() {
    token.value = ''
    userInfo.value = null
    localStorage.removeItem('token')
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