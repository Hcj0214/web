<template>
  <div class="login-page">
    <!-- 页面缓存控制，防止回退到该页面 -->
    <div style="display:none">
      <meta http-equiv="Cache-Control" content="no-cache, no-store, must-revalidate" />
      <meta http-equiv="Pragma" content="no-cache" />
      <meta http-equiv="Expires" content="0" />
    </div>
    
    <!-- 顶部标题 -->
    <div class="header">
      <div class="logo-container">
        <img src="@/assets/logo.png" alt="Logo" class="logo">
        <div class="title-container">
          <h1 class="main-title">贵州省山地作物智能服务平台</h1>
          <p class="sub-title">Smart Orchard Management System</p>
        </div>
      </div>
    </div>
    
    <!-- 主要内容区 -->
    <div class="main-content">
      <!-- 登录卡片 -->
      <div class="login-card">
        <!-- 背景图片 -->
        <div class="card-background">
          <img src="@/assets/login-illustration.png" alt="Background" class="background-image">
          <!-- 登录表单 -->
          <div class="login-form-container">
            <h2 class="welcome-title">欢迎来到</h2>
            <h2 class="platform-title">贵州省山地作物智能服务平台</h2>
            <div class="login-tabs">
              <span 
                class="tab" 
                :class="{ active: loginType === 'admin' }"
                @click="setLoginType('admin')"
              >
                <el-icon><User /></el-icon>
                管理员登录
              </span>
              <span 
                class="tab"
                :class="{ active: loginType === 'user' }"
                @click="setLoginType('user')"
              >
                <el-icon><Avatar /></el-icon>
                用户登录
              </span>
            </div>
            <el-form ref="loginFormRef" :model="loginForm" :rules="loginRules" class="login-form">
              <el-form-item prop="phone">
                <input
                  v-model="loginForm.phone"
                  :placeholder="loginType === 'admin' ? '管理员手机号' : '用户手机号'"
                  class="custom-input"
                />
              </el-form-item>
              <el-form-item prop="password">
                <input
                  v-model="loginForm.password"
                  placeholder="密码"
                  :type="passwordVisible ? 'text' : 'password'"
                  class="custom-input"
                />
                <span class="password-toggle" @click="passwordVisible = !passwordVisible">
                  <el-icon>
                    <View v-if="passwordVisible" />
                    <Hide v-else />
                  </el-icon>
                </span>
              </el-form-item>
              <el-form-item prop="captchaCode">
                <div class="captcha-container">
                  <input
                    v-model="loginForm.captchaCode"
                    placeholder="验证码"
                    class="custom-input"
                  />
                  <div class="captcha-image" @click="refreshCaptcha">
                    <img v-if="captchaInfo?.captchaImage" :src="captchaInfo.captchaImage" alt="验证码" />
                    <span v-else>加载中...</span>
                  </div>
                </div>
              </el-form-item>
              <el-button type="primary" class="login-button" :loading="loading" @click="handleLogin">
                登 录
              </el-button>
            </el-form>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, watch, onMounted, computed } from '@vue/runtime-core'
import router from '@/router'
import { User, Lock, Key, View, Hide, Avatar } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import { useUserStore } from '@/stores/user'
import type { LoginParams, UserInfo, CaptchaResponse } from '@/api/user'
import type { Ref } from '@vue/runtime-core'

const route = router.currentRoute
const userStore = useUserStore()

// 登录类型
const loginType = ref('admin')

// 登录表单
const loginForm = ref({
  phone: '',
  password: '',
  captchaCode: '',
})

const loginFormRef = ref()
const passwordVisible = ref(false)
const loading = computed(() => userStore.isLoading)

// 验证规则
const loginRules = {
  phone: [
    { required: true, message: '请输入手机号', trigger: 'blur' },
    { pattern: /^1[3-9]\d{9}$/, message: '请输入正确的手机号', trigger: 'blur' }
  ],
  password: [
    { required: true, message: '请输入密码', trigger: 'blur' },
    { min: 6, message: '密码长度不能小于6位', trigger: 'blur' }
  ],
  captchaCode: [
    { required: true, message: '请输入验证码', trigger: 'blur' }
  ]
}

// 获取验证码
const captchaInfo: Ref<CaptchaResponse | null> = ref(null)
const refreshCaptcha = async () => {
  try {
    captchaInfo.value = await userStore.getCaptcha()
  } catch (error) {
    console.error('获取验证码失败:', error)
    ElMessage.error('获取验证码失败，请刷新重试')
  }
}

// 处理登录
const handleLogin = async () => {
  if (!loginFormRef.value) return
  
  try {
    await loginFormRef.value.validate()
    
    // 检查验证码是否存在
    if (!captchaInfo.value?.captchaId) {
      ElMessage.error('验证码已失效，请刷新验证码')
      await refreshCaptcha()
      return
    }
    
    // 检查验证码输入是否为空
    if (!loginForm.value.captchaCode) {
      ElMessage.error('请输入验证码')
      return
    }
    
    // 直接登录，不再单独验证验证码
    const success = await userStore.login({
      phone: loginForm.value.phone,
      password: loginForm.value.password,
      identity: loginType.value as 'admin' | 'user',
      captchaId: captchaInfo.value.captchaId,
      captchaCode: loginForm.value.captchaCode
    })
    
    if (success) {
      // 登录成功后根据用户角色跳转
      try {
        // 从store中获取用户信息
        const userInfo = userStore.userInfo
        
        // 如果userInfo为null或undefined，使用默认路径
        const redirectPath = userInfo?.role === 'admin' 
          ? '/admin/dashboard' 
          : '/user/dashboard'
        
        console.log('准备跳转到:', redirectPath)
        
        // 不使用Vue Router，直接使用浏览器导航API
        console.log('使用window.location强制跳转')
        // 添加随机参数避免缓存
        const timestamp = new Date().getTime()
        window.location.href = `${window.location.origin}${redirectPath}?t=${timestamp}`
      } catch (error) {
        console.error('处理重定向时出错:', error)
        // 出错时使用默认路径
        window.location.href = `${window.location.origin}/admin/dashboard`
      }
    } else {
      // 登录失败时刷新验证码
      refreshCaptcha()
    }
  } catch (error: any) {
    console.error('登录失败:', error)
    ElMessage.error(error.message || '登录失败，请重试')
    refreshCaptcha()
  }
}

// 获取重定向地址
const redirect = computed(() => {
  return route.query.redirect as string || '/admin/dashboard'
})

// 切换登录类型
const setLoginType = async (type: 'admin' | 'user') => {
  if (loginType.value !== type) {
    loginType.value = type
    passwordVisible.value = false
    
    // 重置表单
    loginForm.value = {
      phone: '',
      password: '',
      captchaCode: ''
    }
    
    // 刷新验证码
    refreshCaptcha()
  }
}

// 组件挂载时
onMounted(async () => {
  // 获取验证码
  await refreshCaptcha()
})

// 监听登录类型变化
watch(loginType, async (newType: 'admin' | 'user') => {
  await setLoginType(newType)
})
</script>

<style lang="scss" scoped>
.login-page {
  min-height: 100vh;
  width: 100%;
  background-color: #00a67c;
  background-image: url('@/assets/login-bg.png');
  background-size: cover;
  background-position: center;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.header {
  padding: 20px;
  display: flex;
  justify-content: flex-start;
  padding-left: 157px;  /* 与图片中的位置对齐 */
}

.logo-container {
  display: flex;
  align-items: center;
}

.logo {
  width: 111px;
  height: 54px;
  margin-right: 15px;
}

.title-container {
  color: white;
}

.main-title {
  font-size: 22px;
  margin: 0;
  font-weight: 600;
  margin-top: 5px;
}

.sub-title {
  font-size: 14px;
  margin: 5px 0 0;
  opacity: 0.8;
}

.main-content {
  flex: 1;
  display: flex;
  justify-content: center;
  align-items: center;
  padding: 0 40px;
}

.login-card {
  width: 1606px;
  height: 813px;
  display: flex;
  border-radius: 20px;
  overflow: hidden;
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.1);
  position: relative;
}

.card-background {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  z-index: 0;
}

.background-image {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.login-form-container {
  position: absolute;
  right: 100px;
  top: 10%;
  width: 500px;
  padding: 50px 40px;
  background: rgba(255, 255, 255, 0);
  border-radius: 20px;
  border: none;
  box-shadow: none;
  z-index: 1;
}

.welcome-title {
  font-size: 28px;
  color: #00a67c;
  margin: 0;
  text-shadow: 0 1px 2px rgba(0, 0, 0, 0.1);
}

.platform-title {
  font-size: 28px;
  color: #00a67c;
  margin: 8px 0 30px;
  text-shadow: 0 1px 2px rgba(0, 0, 0, 0.1);
}

.login-tabs {
  display: flex;
  margin-bottom: 35px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.2);
}

.tab {
  padding: 12px 25px;
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: 8px;
  color: #666;
  font-size: 16px;
  
  &.active {
    color: #00a67c;
    border-bottom: 2px solid #00a67c;
  }
}

.login-form {
  .el-form-item {
    margin-bottom: 30px;
    position: relative;
  }
  
  .custom-input {
    width: 100%;
    height: 45px;
    padding: 0 15px;
    font-size: 15px;
    color: #333;
    background: rgba(255, 255, 255, 0.8);
    border: 1px solid #dcdfe6;
    border-radius: 4px;
    outline: none;
    transition: all 0.3s;
    
    &:focus {
      border-color: #00a67c;
      background: rgba(255, 255, 255, 0.9);
    }
    
    &:hover {
      border-color: #00a67c;
    }
  }
  
  .password-toggle {
    position: absolute;
    right: 10px;
    top: 50%;
    transform: translateY(-50%);
    cursor: pointer;
    color: #909399;
    z-index: 2;
  }
  
  :deep(.custom-checkbox) {
    --el-checkbox-checked-bg-color: #00a67c;
    --el-checkbox-checked-text-color: #00a67c;
    --el-checkbox-checked-border-color: #00a67c;
    --el-checkbox-input-border-color-hover: #00a67c;
    
    .el-checkbox__label {
      color: #666;
    }
  }
}

.captcha-container {
  position: relative;
  display: flex;
  align-items: center;
}

.captcha-image {
  position: absolute;
  right: 10px;
  top: 50%;
  transform: translateY(-50%);
  width: 100px;
  height: 36px;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  overflow: hidden;
  border-radius: 4px;
  
  img {
    max-width: 100%;
    max-height: 100%;
    object-fit: contain;
  }
}

.custom-input {
  padding-right: 110px;
}

.login-button {
  width: 100%;
  height: 50px;
  background: #00a67c;
  border: none;
  font-size: 18px;
  margin-top: 10px;
  
  &:hover {
    background: #008f6c;
  }
}

/* 响应式调整 */
@media (max-width: 1200px) {
  .login-card {
    width: 100%;
    max-width: 1606px;
    height: auto;
    min-height: 600px;
  }
  
  .card-background {
    opacity: 0.1;
  }
  
  .login-form-container {
    position: relative;
    width: 100%;
    max-width: 500px;
    margin: 0 auto;
    right: auto;
    top: 0;
  }
  
  .header {
    padding: 20px;
    justify-content: center;
  }
  
  .logo-container {
    width: 100%;
    max-width: 500px;
  }
}
</style> 