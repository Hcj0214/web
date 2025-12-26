import axios from 'axios'
import type { AxiosInstance, AxiosRequestConfig, AxiosResponse } from 'axios'
import { ElMessage } from 'element-plus'

// 创建 axios 实例
const service: AxiosInstance = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '', // 从环境变量获取基础URL
  timeout: 15000, // 请求超时时间
  paramsSerializer: (params) => {
    // 自定义参数序列化，不进行编码
    return Object.entries(params)
      .map(([key, value]) => `${key}=${value}`)
      .join('&')
  }
})

// 请求拦截器
service.interceptors.request.use(
  (config) => {
    // 可以在这里添加 token 等认证信息
    return config
  },
  (error) => {
    console.error('Request error:', error)
    return Promise.reject(error)
  }
)

// 响应拦截器
service.interceptors.response.use(
  (response: AxiosResponse) => {
    // 如果是下载文件，直接返回响应数据
    if (response.config.responseType === 'blob') {
      return response.data
    }
    
    // 处理普通响应
    const res = response.data
    if (res.code && res.code !== 200) {
      ElMessage.error(res.message || '请求失败')
      return Promise.reject(new Error(res.message || '请求失败'))
    }
    return res
  },
  (error) => {
    const status = error.response?.status
    const url = error.config?.url || ''
    // 今日大气数据接口 402 由调用方自行处理（提示暂无数据），避免重复弹错
    if (status === 402 && url.includes('/atmosphere/today')) {
      return Promise.reject(error)
    }
    console.error('Response error:', error)
    ElMessage.error(error.message || '请求失败')
    return Promise.reject(error)
  }
)

// 导出请求函数
const request = <T = any>(config: AxiosRequestConfig): Promise<T> => {
  return service(config)
}

export default request 
