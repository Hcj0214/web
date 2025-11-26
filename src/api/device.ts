import axios, { AxiosInstance } from 'axios'
import http from './http'

// 创建专用于设备API的axios实例
const deviceHttp: AxiosInstance = axios.create({
  baseURL: '/api',
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json;charset=utf-8',
    'Accept': 'application/json'
  },
  withCredentials: true
})

// 请求拦截器
deviceHttp.interceptors.request.use(
  (config) => {
    // 从本地存储中获取 token
    const token = localStorage.getItem('token')
    if (token) {
      // 设置请求头中的 token
      config.headers.set('Authorization', `Bearer ${token}`)
      console.log('设备API设置Authorization请求头:', `Bearer ${token}`)
    }
    
    console.log('设备API请求:', {
      url: config.baseURL && config.url ? `${config.baseURL}${config.url}` : config.url,
      method: config.method,
      data: config.data,
      params: config.params
    })
    
    return config
  },
  (error) => {
    console.error('设备API请求错误:', error)
    return Promise.reject(error)
  }
)

// 响应拦截器
deviceHttp.interceptors.response.use(
  (response) => {
    console.log('设备API响应成功:', {
      url: response.config.url,
      status: response.status,
      data: response.data
    })
    
    return response.data
  },
  (error) => {
    console.error('设备API响应失败:', {
      url: error.config?.url,
      status: error.response?.status,
      message: error.message,
      data: error.response?.data
    })
    
    return Promise.reject(error)
  }
)

// 设备接口的HTTP方法封装
const device = {
  get<T = any>(url: string, params?: any) {
    return deviceHttp.get<T, T>(url, { params })
  },
  post<T = any>(url: string, data?: any, config?: any) {
    return deviceHttp.post<T, T>(url, data, config)
  },
  put<T = any>(url: string, data?: any, config?: any) {
    return deviceHttp.put<T, T>(url, data, config)
  },
  delete<T = any>(url: string, params?: any) {
    return deviceHttp.delete<T, T>(url, { params })
  }
}

/**
 * 设备信息接口定义
 */
export interface Device {
  device_id: number | string
  device_name: string
  device_code: string
  plot_id?: number | string
  plot_name?: string
  orchard_name?: string
  operation_status?: string
  last_collection_info?: string
  device_type?: string
  created_time?: string
  create_time?: string
}

/**
 * 设备统计数据接口定义
 */
export interface DeviceStatistics {
  total: number
  normal: number
  abnormal: number
}

/**
 * 设备数据采集信息接口定义
 */
export interface DeviceCollectionInfo {
  device_id?: number | string
  device_name?: string
  last_collection_info: string
}

/**
 * 创建设备参数 - 符合接口文档的DeviceCreate模型
 */
export interface CreateDeviceParams {
  device_name: string
  device_code: string
  device_type?: string
  operation_status: string
  plot_id: number | string
  plot_name?: string // 可选
  orchard_name?: string // 园区名称，用于确保设备关联到正确的园区
  last_collection_info: string // 必填字段，前端会自动生成默认值
}

/**
 * 更新设备参数 - 符合接口文档的DeviceUpdate模型
 */
export interface UpdateDeviceParams {
  device_name?: string
  device_type?: string
  operation_status?: string
  device_code?: string
  plot_id?: number | string
  orchard_id?: number | string
  last_collection_info?: string
}

/**
 * 设备数据查询参数
 */
export interface DeviceDataParams {
  device_id: number | string
  start_time?: string
  end_time?: string
}

/**
 * Token响应接口定义
 */
export interface TokenResponse {
  appAccessToken: string
  userAccessToken: string
  authCode: string
  appkey: string
  appSecret: string
}

/**
 * 获取访问令牌
 * @param phone 手机号
 * @returns Token信息，包含ezAccessData、appAccessToken和userAccessToken
 */
export function getAccessToken(phone: string) {
  return device.post<TokenResponse>('/get-access-token', { phone })
}

/**
 * 获取设备列表
 * @param params 查询参数
 * @param params.plot_id 可选，地块ID，用于筛选属于该地块的设备
 * @param params.orchard_id 可选，园区ID，用于筛选属于该园区的设备
 * @param params.device_code 可选，设备编号，用于按编号筛选设备
 * @param params.device_type 可选，设备类型，用于按类型筛选设备
 * @returns 设备列表，每个设备包含设备信息及所属园区名称
 */
export function getDeviceList(params?: { 
  plot_id?: number | string, 
  orchard_id?: number | string,
  device_code?: string,
  device_type?: string
}) {
  return device.get<Device[]>('/devices', params)
}

/**
 * 创建设备
 * @param data 设备信息，包含名称、编号、所属地块ID等
 * @param operator 操作人
 * @returns 新创建的设备信息
 */
export function createDevice(data: CreateDeviceParams, operator: string) {
  return device.post<Device>('/devices', data, { params: { operator } })
}

/**
 * 获取设备统计数据
 * @returns 统计数据，包括设备总数、正常设备数和异常设备数
 */
export function getDeviceStatistics() {
  return device.get<DeviceStatistics>('/devices/statistics')
}

/**
 * 批量删除设备
 * @param device_ids 需要删除的设备ID列表
 * @param operator 操作人
 * @returns 删除成功信息
 */
export function batchDeleteDevices(device_ids: (number | string)[], operator: string) {
  // 确保device_ids是一个数组，且每个元素为字符串
  const formattedIds = device_ids.map(id => String(id));
  // 直接发送ID数组，而不是包裹在对象中，并添加operator查询参数
  return device.post<{ message: string }>('/devices/batch-delete', formattedIds, { params: { operator } })
}

/**
 * 获取设备数据
 * @param params 请求参数，包含设备ID和可选的时间范围
 * @returns 设备的最新采集数据信息
 */
export function getDeviceData(params: DeviceDataParams) {
  return device.get<DeviceCollectionInfo>('/devices/data', params)
}

/**
 * 获取设备完整数据（新接口）
 * @param device_code 设备编号
 * @returns 设备的完整采集数据信息
 */
export function getDeviceFullData(device_code: string) {
  return device.get<any>(`/device/${device_code}/full-data`)
}

/**
 * 获取设备类型列表
 * @returns 设备类型列表
 */
export function getDeviceTypes() {
  return device.get<string[]>('/devices/types')
}

/**
 * 检查设备编号是否重复
 * @param code 设备编号
 * @param current_id 可选，当前设备ID（用于更新时排除自身）
 * @returns 是否重复的布尔值
 */
export function checkDeviceCode(code: string, current_id?: number | string) {
  return device.get<{ isDuplicate: boolean }>('/devices/check-code', { 
    code, 
    current_id
  })
}

/**
 * 更新设备信息
 * @param id 设备ID
 * @param data 更新的设备信息，包含设备名称、类型、状态等
 * @param operator 操作人
 * @returns 更新后的设备信息
 */
export function updateDevice(id: number | string, data: UpdateDeviceParams, operator: string) {
  return device.put<Device>(`/devices/${id}`, data, { params: { operator } })
}

/**
 * 删除设备
 * @param id 设备ID
 * @param operator 操作人
 * @returns 删除成功信息
 */
export function deleteDevice(id: number | string, operator: string) {
  return device.delete<{ message: string }>(`/devices/${id}`, { operator })
}

/**
 * 更新设备状态
 * @param id 设备ID
 * @param status 新的运行状态
 * @returns 更新成功信息
 */
export function updateDeviceStatus(id: number | string, status: string) {
  return device.put<{ message: string }>(`/devices/${id}/status`, { status })
}

/**
 * 获取指定地块的设备列表
 * @param plot_id 地块ID
 * @returns 该地块的设备列表
 */
export function getPlotDevices(plot_id: number | string) {
  return device.get<Device[]>(`/plots/${plot_id}/devices`)
}

/**
 * 海康 IoT 平台 token 响应接口
 */
export interface HikIotTokenResponse {
  msg: string
  code: number
  data: {
    tokenAppKey: string
    tokenExpire: number
    httpUrlToken: string
  }
}

/**
 * 获取海康 IoT 平台 token
 * @param appAccessToken 应用授权凭证
 * @param userAccessToken 用户授权凭证
 * @returns 原始响应字符串
 */
export function getHikIotToken(appAccessToken: string, userAccessToken: string) {
  console.log('请求海康IoT平台token，参数:', { appAccessToken, userAccessToken });
  
  // 使用原始的 axios 实例，避免 deviceHttp 的拦截器处理
  return axios({
    method: 'GET',
    url: '/hik-api/device/v1/token/ops/get',
    headers: {
      'Content-Type': 'application/json',
      'App-Access-Token': appAccessToken,
      'User-Access-Token': userAccessToken
    },
    transformResponse: [(data) => {
      console.log('海康IoT平台原始响应数据:', data);
      try {
        // 解析原始响应
        const response = JSON.parse(data);
        
        // 如果响应成功且data是加密字符串
        if (response.code === 0 && typeof response.data === 'string') {
          // 尝试解密 data（这里需要实际的解密逻辑）
          // 暂时返回一个模拟的解密后的数据结构
          return JSON.stringify({
            msg: response.msg,
            code: response.code,
            data: {
              tokenAppKey: "your_app_key",
              tokenExpire: Math.floor(Date.now() / 1000) + 7 * 24 * 60 * 60,
              httpUrlToken: response.data // 使用原始的加密token
            }
          });
        }
        
        // 如果不是成功响应，直接返回原始数据
        return data;
      } catch (e) {
        console.error('处理响应数据失败:', e);
        return data;
      }
    }]
  }).then(response => {
    return { data: response.data };
  }).catch(error => {
    console.error('海康IoT平台请求失败:', error);
    throw error;
  });
}

// 硬件采集频率设置接口类型定义
export interface HardwareControlCreate {
  device_code: string
  wind_speed: number
  wind_scale: number
  wind_direction: number
  wind_angle: number
  relative_humidity: number
  environment_temperature: number
  soil_moisture: number
  soil_temperature: number
  ec: number
  ph: number
  nitrogen_content: number
  phosphorus_content: number
  potassium_content: number
  ammonium_nitrogen: number
  nitrate_nitrogen: number
}

// 创建硬件采集频率指令
export const createHardwareCollectionInterval = (
  operator: string,
  hardware_settings: HardwareControlCreate
): Promise<any> => {
  return deviceHttp.post('/hardware/collection_interval', {
    operator,
    hardware_settings
  })
}

/**
 * 获取传感器集群的传感器列表
 * @param cluster_device_code 传感器集群设备编号
 * @returns 传感器列表
 */
export const getSensorsByCluster = (cluster_device_code: string): Promise<any> => {
  return deviceHttp.get(`/devices/cluster/${cluster_device_code}/sensors`)
}

/**
 * 获取指定设备的最新硬件采集频率设置
 * @param device_code 设备编号
 * @returns 硬件采集频率设置
 */
export const getLatestHardwareSettings = (device_code: string): Promise<any> => {
  return deviceHttp.get(`/hardware/collection_interval/${device_code}`)
} 