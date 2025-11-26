import http from './http'

/**
 * 园区接口定义
 */
export interface Area {
  orchard_id: number | string   // 园区ID
  orchard_name: string          // 园区名称
  location: string              // 园区位置
  size: number                  // 园区面积
  province: string              // 省份
  city: string                  // 城市
  district: string              // 区县
  address: string              // 详细地址
  contact: string              // 联系人
  latitude: number             // 纬度
  longitude: number            // 经度
  plots?: Plot[]                // 地块列表
}

/**
 * 地块接口定义
 */
export interface Plot {
  plot_id: number | string      // 地块ID
  plot_name: string             // 地块名称
  plot_code: string             // 地块编号
  orchard_id: number | string   // 所属园区ID
  area: number                  // 面积(亩)
  landform_type?: string        // 地理信息
  contact?: string              // 联系人
  phone?: string                // 联系方式
  address?: string              // 详细地址
  createTime?: string           // 创建时间
  images?: string[]             // 地块图片
  devices?: Device[]            // 设备列表
}

/**
 * 设备接口定义
 */
export interface Device {
  id: number | string
  name: string            // 设备名称
  code: string           // 设备编号
  type: string           // 设备类型
  status: string         // 运行状态
  createTime: string     // 创建时间
}

/**
 * 获取园区列表
 * @param params 可选的分页参数
 * @returns 包含园区列表和总数的对象
 */
export function getAreas(params?: {
  page?: number
  page_size?: number
}) {
  return http.get<{
    total: number
    list: Area[]
  }>('/areas', params)
}

/**
 * 获取园区列表（别名，与getAreas功能相同）
 */
export function getAreaList(params?: {
  page?: number
  page_size?: number
}) {
  return http.get<{
    total: number
    list: Area[]
  }>('/areas', params)
}

/**
 * 获取园区详情
 */
export function getAreaDetail(areaId: number | string) {
  return http.get<Area>(`/areas/${areaId}`)
}

/**
 * 创建园区
 */
export function createArea(data: {
  orchard_name: string
  location?: string
  size?: number
  province: string
  city: string
  district: string
  address: string
  contact: string
  latitude: number
  longitude: number
}, operator: string) {
  return http.post<Area>('/areas', data, {
    params: { operator }
  })
}

/**
 * 更新园区
 */
export function updateArea(areaId: number | string, data: {
  orchard_name?: string
  location?: string
  size?: number
  province?: string
  city?: string
  district?: string
  address?: string
  contact?: string
  latitude?: number
  longitude?: number
}, operator: string) {
  return http.put<Area>(`/areas/${areaId}`, data, {
    params: { operator }
  })
}

/**
 * 删除园区
 */
export function deleteArea(areaId: number | string, operator: string) {
  console.log('deleteArea调用，参数:', { areaId, operator })
  return http.delete<{message: string}>(`/areas/${areaId}`, undefined, {
    params: { operator }
  })
}

/**
 * 检查园区名称是否重复
 */
export function checkAreaNameDuplicate(params: {
  name: string
  current_id?: number | string
}) {
  return http.get<{
    isDuplicate: boolean
  }>('/areas/check-name', params)
}

/**
 * 获取地块列表
 */
export function getPlotList(params?: {
  orchard_id?: number | string
  plot_id?: number | string
  db?: any
}) {
  return http.get<Plot[]>('/plots', params)
}

/**
 * 获取地块详情
 */
export function getPlotDetail(plotId: number | string) {
  return http.get<Plot>(`/plots/${plotId}`)
}

/**
 * 创建地块
 */
export function createPlot(plotData: {
  plot_name: string
  plot_code: string
  orchard_id: number | string
  size?: number
  location?: string
  contact?: string
  phone?: string
  address?: string
  images?: string[]
}, operator: string) {
  return http.post<Plot>('/plots', plotData, {
    params: { operator }
  })
}

/**
 * 更新地块
 */
export function updatePlot(plotId: number | string, plotData: {
  plot_name?: string
  plot_code?: string
  orchard_id?: number | string
  size?: number
  location?: string
  contact?: string
  phone?: string
  address?: string
  images?: string[]
}, operator: string) {
  return http.put<Plot>(`/plots/${plotId}`, plotData, {
    params: { operator }
  })
}

/**
 * 删除地块
 */
export function deletePlot(plotId: number | string, operator: string) {
  return http.delete<{message: string}>(`/plots/${plotId}`, { operator })
}

/**
 * 批量删除地块
 */
export function batchDeletePlots(ids: (number | string)[], operator: string) {
  return http.post<{message: string}>('/plots/batch-delete', ids, {
    params: { operator }
  })
}

/**
 * 上传地块图片
 * @param file 文件对象
 * @param plot_id 地块ID
 */
export function uploadPlotImage(file: File, plot_id: string | number) {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('type', 'plot');
  formData.append('id', String(plot_id));
  formData.append('storage_type', 'plot');
  
  return http.post<{
    url: string
  }>(`/upload`, formData, {
    headers: {
      'Content-Type': 'multipart/form-data'
    }
  })
}

/**
 * 获取指定园区的地块列表
 * @param orchard_id 园区ID
 */
export function getAreaPlots(orchard_id: string | number) {
  console.log(`调用 getAreaPlots 函数，参数 orchard_id: ${orchard_id}, 类型: ${typeof orchard_id}`)
  return http.get<Plot[]>(`/areas/${orchard_id}/plots`)
}

/**
 * 获取地块设备列表
 * @param plotId 地块ID
 * @returns 设备列表
 */
export function getPlotDevices(plotId: string | number) {
  return http.get<{
    device_id: number,
    device_type: string,
    status: string
  }[]>(`/plots/${plotId}/devices`)
}

/**
 * 检查地块编号是否重复
 */
export function checkPlotCodeDuplicate(params: {
  code: string
  orchard_id: number | string
}) {
  return http.get<{
    isDuplicate: boolean
  }>('/plots/check-code', params)
}