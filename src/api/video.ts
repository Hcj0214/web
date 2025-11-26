import axios from 'axios'

// 创建专用于视频流的axios实例
const videoHttp = axios.create({
  baseURL: '/api',
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json;charset=utf-8',
    'Accept': 'application/json'
  },
  withCredentials: true
})

// 添加请求拦截器
videoHttp.interceptors.request.use(
  (config) => {
    // 从本地存储中获取 token
    const token = localStorage.getItem('token')
    if (token) {
      // 设置请求头中的 token
      config.headers.set('Authorization', `Bearer ${token}`)
    }
    
    return config
  },
  (error) => Promise.reject(error)
)

// 添加响应拦截器
videoHttp.interceptors.response.use(
  (response) => response.data,
  (error) => Promise.reject(error)
)

// 添加查询参数到URL
export const appendParamsToUrl = (url: string, params: Record<string, any>) => {
  const urlObj = new URL(url)
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null) {
      urlObj.searchParams.append(key, String(value))
    }
  })
  return urlObj.toString()
}

// 视频流参数接口
export interface VideoStreamParams {
  quality?: 'high' | 'medium' | 'low'
  format?: 'hls' | 'mp4' | 'flv'
  access_token?: string
}

/**
 * 获取视频流
 * @param source 视频源，可以是URL或视频ID
 * @param params 可选参数
 * @returns 视频流URL
 */
export const getVideoStream = async (source: string, params?: VideoStreamParams): Promise<string> => {
  // 检查source是否已经是完整URL
  if (source.startsWith('http://') || source.startsWith('https://') || source.startsWith('rtmp://')) {
    return params ? appendParamsToUrl(source, params) : source
  }
  
  // 否则视为视频ID，需要通过API获取URL
  try {
    const response = await videoHttp.get(`/video/stream/${source}`)
    // 处理不同格式的响应数据
    let videoUrl = '';
    if (typeof response === 'string') {
      videoUrl = response;
    } else if (response && typeof response === 'object') {
      videoUrl = response.url || response.streamUrl || response.videoUrl || '';
    }
    return params ? appendParamsToUrl(videoUrl, params) : videoUrl
  } catch (error) {
    console.error('获取视频流失败:', error)
    throw error
  }
}

/**
 * 获取视频缩略图
 * @param videoId 视频ID
 * @returns 缩略图URL
 */
export const getVideoPreview = async (videoId: string): Promise<string> => {
  try {
    const response = await videoHttp.get(`/video/preview/${videoId}`)
    // 处理不同格式的响应数据
    let previewUrl = '';
    if (typeof response === 'string') {
      previewUrl = response;
    } else if (response && typeof response === 'object') {
      previewUrl = response.url || response.previewUrl || response.thumbnailUrl || '';
    }
    return previewUrl
  } catch (error) {
    console.error('获取视频缩略图失败:', error)
    throw error
  }
} 