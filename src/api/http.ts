import axios, { AxiosInstance, AxiosResponse, InternalAxiosRequestConfig } from 'axios'
import { ElMessage } from 'element-plus'
import router from '@/router'

// 创建axios实例
const service: AxiosInstance = axios.create({
  baseURL: '/api', // 使用代理地址
  timeout: 30000, // 将超时时间从15000ms增加到30000ms，解决验证码请求超时问题
  headers: {
    'Content-Type': 'application/json;charset=utf-8',
    'Accept': 'application/json',
    'Access-Control-Allow-Origin': '*'
  },
  withCredentials: true // 允许发送凭证
})

// 请求拦截器
service.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    // 在发送请求之前做些什么
    console.log('发送请求:', config.url, '参数:', config.params || config.data)
    // 可以在这里添加token等身份验证
    const token = localStorage.getItem('token')
    if (token) {
      // 设置请求头中的 token
      config.headers.set('Authorization', `Bearer ${token}`)
      console.log('设置Authorization请求头:', `Bearer ${token}`)
    } else {
      console.warn('没有找到token，请求将在未授权状态下进行')
    }
    
    // 开发环境下打印请求信息
    console.log('API请求:', {
      url: config.baseURL && config.url ? `${config.baseURL}${config.url}` : config.url,
      full_url: config.baseURL && config.url ? `${config.baseURL}${config.url}${config.params ? '?' + new URLSearchParams(config.params).toString() : ''}` : config.url,
      method: config.method,
      data: config.data,
      params: config.params,
      headers: config.headers
    })
    
    return config
  },
  (error) => {
    console.error('请求拦截器错误:', error)
    return Promise.reject(error)
  }
)

// 响应拦截器
service.interceptors.response.use(
  (response: AxiosResponse) => {
    // 详细记录API响应
    console.log('API响应成功:', {
      url: response.config.url,
      status: response.status,
      statusText: response.statusText,
      data: response.data
    })
    
    // 直接返回响应数据，无需额外解析
    const res = response.data
    console.log('接收响应:', response.config.url, '响应数据:', res)
    return res
  },
  (error) => {
    console.error('API响应失败:', {
      url: error.config?.url,
      status: error.response?.status,
      statusText: error.response?.statusText,
      message: error.message,
      data: error.response?.data
    })
    
    if (error.response) {
      switch (error.response.status) {
        case 400:
          ElMessage.error(error.response.data.message || '请求参数错误')
          break
        case 401:
          ElMessage.error('登录已过期，请重新登录')
          
          // 清除登录信息
          localStorage.removeItem('token')
          
          // 跳转到登录页
          router.push('/login')
          break
        case 403:
          ElMessage.error('没有操作权限')
          break
        case 404:
          // 检查是否跳过404错误提示
          if (!error.config?.skipErrorMessage) {
            ElMessage.error('请求的资源不存在')
          }
          break
        case 500:
          ElMessage.error('服务器错误，请稍后重试')
          break
        default:
          ElMessage.error(error.response.data.message || '未知错误')
      }
    } else if (error.message.includes('timeout')) {
      ElMessage.error('请求超时，请稍后重试')
    } else if (error.message.includes('Network Error')) {
      ElMessage.error('网络错误，请检查网络连接')
    } else {
      ElMessage.error(error.message || '未知错误')
    }
    
    return Promise.reject(error)
  }
)

// 请求方法封装
export const http = {
  get<T = any>(url: string, params?: any, config?: any) {
    // 过滤掉undefined的参数
    const cleanParams = params ? Object.fromEntries(
      Object.entries(params).filter(([_, v]) => v !== undefined)
    ) : undefined;
    console.log('清理后的请求参数:', cleanParams);
    return service.get<T, T>(url, { params: cleanParams, ...config })
  },
  post<T = any>(url: string, data?: any, config?: any) {
    return service.post<T, T>(url, data, config)
  },
  put<T = any>(url: string, data?: any, config?: any) {
    return service.put<T, T>(url, data, config)
  },
  delete<T = any>(url: string, params?: any, config?: any) {
    const cleanParams = params ? Object.fromEntries(
      Object.entries(params).filter(([_, v]) => v !== undefined)
    ) : undefined;
    return service.delete<T, T>(url, { params: cleanParams, ...config })
  }
}

export default http 