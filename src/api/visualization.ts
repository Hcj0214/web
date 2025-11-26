import http from './http'
import request from '@/utils/request'
//import request from '@/utils/request'

/**
 * 经验建议接口定义
 * 用于存储和管理农业种植经验建议
 * 包含建议的标题、内容、类型以及创建和更新时间等信息
 * 可用于展示给用户的栽培管理建议和病虫害防治指导
 */
export interface ExperienceAdvice {
  id: number | string              // 建议唯一标识ID
  title: string                    // 建议标题，简明扼要地概括内容
  content: string                  // 建议详细内容，包括具体操作步骤和注意事项
  type: 'planting' | 'pest_control' | 'fertilization' | 'irrigation' | 'harvest'  // 建议类型：种植、病虫害防治、施肥、灌溉、收获
  createTime: string               // 创建时间，ISO8601格式
  updateTime: string               // 更新时间，ISO8601格式
}

/**
 * 产量预估接口定义
 * 用于预测和管理果园产量数据
 * 包含果园和地块信息、作物信息、成熟度和预计收获数据等
 * 可用于生产规划和收益预估
 */
export interface YieldPrediction {
  id: number | string              // 预测记录唯一标识ID
  orchardId: number | string       // 果园ID，关联到具体果园
  orchardName: string              // 果园名称，便于前端直接显示
  areaId: number | string          // 地块ID，关联到具体地块
  areaName: string                 // 地块名称，便于前端直接显示
  crop: string                     // 作物类型，如"猕猴桃"、"苹果"等
  variety: string                  // 品种，如"红富士"、"秦美"等
  maturity: number                 // 成熟度百分比，0-100的数值
  daysToMaturity: number           // 预计成熟天数，距离最佳采摘时间的天数
  predictedYield: number           // 预计总产量(kg)，基于生长状况和历史数据预测
  predictedValue: number           // 预计总产值(元)，基于市场价格和产量预测
  predictionTime: string           // 预测时间，ISO8601格式
  actualYield?: number             // 实际产量，收获后填写
  actualValue?: number             // 实际产值，销售后填写
  notes?: string                   // 备注，其他相关信息
}

/**
 * 实时监控数据接口定义
 * 用于存储设备采集的实时环境数据和土壤数据
 * 包含设备和位置信息、环境指标数据和土壤指标数据
 * 是智能农业系统的核心数据源
 */
export interface MonitoringData {
  // 基础信息
  deviceId: number | string        // 设备唯一标识ID
  deviceName: string               // 设备名称，便于前端直接显示
  orchardId: number | string       // 果园ID，关联到具体果园
  orchardName: string              // 果园名称，便于前端直接显示
  timestamp: string                // 数据采集时间，ISO8601格式
  
  // 环境指标数据
  temperature: number              // 气温(°C)，精确到小数点后1位
  humidity: number                 // 空气湿度(%)，0-100的数值
  windSpeed: number                // 风速(m/s)，精确到小数点后1位
  windDirection?: number           // 风向(°)，0-359的数值，正北为0度
  pressure: number                 // 气压(hPa)，通常为900-1100范围
  rainfall: number                 // 降雨量(mm)，累计降雨量
  co2: number                      // 二氧化碳浓度(ppm)，通常为350-2000范围
  solarRadiation: number           // 太阳辐射(W/m²)，表示光合有效辐射强度
  illumination?: number            // 光照强度(lux)，表示可见光照度
  
  // 土壤指标数据
  soilTemperature: number          // 土壤温度(°C)，精确到小数点后1位
  soilMoisture: number             // 土壤湿度(%)，0-100的数值
  soilPH: number                   // 土壤pH值，通常为3-10范围
  soilEC: number                   // 土壤电导率(mS/cm)，表示土壤盐分含量
  soilNitrogen: number             // 土壤氮含量(mg/kg)，表示土壤中氮元素的浓度
  soilPhosphorus: number           // 土壤磷含量(mg/kg)，表示土壤中磷元素的浓度
  soilPotassium: number            // 土壤钾含量(mg/kg)，表示土壤中钾元素的浓度
}

/**
 * 病虫害检测结果接口定义
 * 用于记录和管理AI识别的病虫害检测结果
 * 包含检测设备信息、位置信息、病虫害类型、图片和处理状态等
 * 可用于病虫害预警和防治指导
 */
export interface PestDetection {
  id: number | string              // 检测记录唯一标识ID
  deviceId: number | string        // 检测设备ID，关联到具体设备
  deviceName: string               // 检测设备名称，便于前端直接显示
  orchardId: number | string       // 果园ID，关联到具体果园
  orchardName: string              // 果园名称，便于前端直接显示
  areaId: number | string          // 地块ID，关联到具体地块
  areaName: string                 // 地块名称，便于前端直接显示
  crop: string                     // 作物类型，如"猕猴桃"、"苹果"等
  pestType: string                 // 病虫害类型，如"褐斑病"、"红蜘蛛"等
  possiblePests: string[]          // 可能的病虫害列表，AI识别的多种可能结果
  severity: 'low' | 'medium' | 'high'  // 严重程度：低、中、高
  confidence: number               // 检测置信度，0-1的数值，表示AI识别的确信程度
  detectionTime: string            // 检测时间，ISO8601格式
  images: string[]                 // 检测图片URL数组，用于前端展示
  location: string                 // 检测位置，描述性文本
  status: 'pending' | 'processing' | 'resolved'  // 处理状态：待处理、处理中、已解决
  treatment?: string               // 处理方案，如已采取的防治措施
  suggestions?: string[]           // 防治建议，针对该病虫害的防治方法列表
  notes?: string                   // 备注，其他相关信息
}

/**
 * 经验建议相关API
 * 提供获取、创建、更新和删除农业种植经验建议的功能
 */

/**
 * 获取经验建议列表
 * @param params 查询参数对象
 * @param params.type 建议类型，用于筛选
 * @param params.start_time 起始时间，筛选创建时间大于等于该时间的建议
 * @param params.end_time 结束时间，筛选创建时间小于等于该时间的建议
 * @param params.skip 分页起始位置，默认为 0
 * @param params.limit 每页返回的记录数，默认为 10
 * @returns 包含总数和建议列表的对象，支持分页和筛选
 */
export function getExperienceAdvice(params?: {
  type?: string
  start_time?: string
  end_time?: string
  skip?: number
  limit?: number
}) {
  return http.get<{
    data: ExperienceAdvice[]
    total: number
    skip: number
    limit: number
  }>('/visualization/advice', params)
}

/**
 * 创建新的经验建议
 * @param data 建议数据对象，包含标题、内容和类型
 * @returns 创建成功后的完整建议对象
 */
export function createExperienceAdvice(data: {
  title: string
  content: string
  type: string
}) {
  return http.post<ExperienceAdvice>('/visualization/advice', data)
}

/**
 * 更新已有的经验建议
 * @param id 建议的唯一标识ID
 * @param data 需要更新的建议数据，可以包含标题、内容和类型
 * @returns 更新后的完整建议对象
 */
export function updateExperienceAdvice(id: number | string, data: {
  title?: string
  content?: string
  type?: string
}) {
  return http.put<ExperienceAdvice>(`/visualization/advice/${id}`, data)
}

/**
 * 删除经验建议
 * @param id 建议的唯一标识ID
 * @returns 删除成功信息
 */
export function deleteExperienceAdvice(id: number | string) {
  return http.delete<{ message: string }>(`/visualization/advice/${id}`)
}

/**
 * 获取建议列表
 * @returns 返回所有建议列表
 */
export function getAdviceList() {
  return http.get<ExperienceAdvice[]>('/visualization/advice')
}

/**
 * 产量预估API
 * 提供获取、创建和更新产量预估数据的功能
 */

/**
 * 获取产量预估列表
 * @param params 查询参数对象
 * @param params.orchardId 果园ID，用于筛选特定果园的数据
 * @param params.areaId 地块ID，用于筛选特定地块的数据
 * @param params.crop 作物类型，用于筛选特定作物的数据
 * @param params.startTime 开始时间，ISO8601格式，用于筛选时间范围
 * @param params.endTime 结束时间，ISO8601格式，用于筛选时间范围
 * @returns 产量预估数据数组，包含满足条件的所有记录
 */
export function getYieldPredictions(params: {
  orchardId?: number | string
  areaId?: number | string
  crop?: string
  startTime?: string
  endTime?: string
}) {
  return http.get<YieldPrediction[]>('/visualization/yield-predictions', params)
}

/**
 * 创建新的产量预估记录
 * @param data 产量预估数据对象，不包含id、预测时间和实际产量/产值（这些会由服务器自动生成或后续更新）
 * @returns 创建成功后的完整产量预估对象，包含服务器生成的id和时间戳
 */
export function createYieldPrediction(data: Omit<YieldPrediction, 'id' | 'predictionTime' | 'actualYield' | 'actualValue'>) {
  return http.post<YieldPrediction>('/visualization/yield-predictions', data)
}

/**
 * 更新已有的产量预估记录
 * @param id 产量预估记录的唯一标识ID
 * @param data 需要更新的数据，可以只包含部分字段，常用于更新实际产量和产值
 * @returns 更新后的完整产量预估对象
 */
export function updateYieldPrediction(id: number | string, data: Partial<YieldPrediction>) {
  return http.put<YieldPrediction>(`/visualization/yield-predictions/${id}`, data)
}

/**
 * 获取产量预估数据
 * @param orchardId 果园ID
 * @returns 产量预估数据
 */
export function getYieldSummary(orchardId: number) {
  return http.get<{
    total_yield: number,    // 预计总产量(kg)
    total_value: number     // 预计总产值(元)
  }>(`/visualization/yield-summary?orchard_id=${orchardId}`)
}

/**
 * 实时监控API
 * 提供获取实时监控数据和统计信息的功能
 */

/**
 * 获取实时监控数据
 * @param params 查询参数对象
 * @param params.orchardId 果园ID，用于筛选特定果园的数据
 * @param params.areaId 地块ID，用于筛选特定地块的数据
 * @param params.deviceId 设备ID，用于筛选特定设备的数据
 * @param params.startTime 开始时间，ISO8601格式，用于筛选时间范围
 * @param params.endTime 结束时间，ISO8601格式，用于筛选时间范围
 * @param params.indicators 需要返回的指标类型数组，可以指定只返回部分指标以减少数据量
 * @returns 监控数据数组，包含满足条件的所有记录
 */
export function getRealTimeMonitoring(params: {
  orchardId?: number | string
  areaId?: number | string
  deviceId?: number | string
  startTime?: string
  endTime?: string
  indicators?: string[]       // 指定需要返回的指标类型
}) {
  return http.get<MonitoringData[]>('/visualization/monitoring', params)
}

/**
 * 获取监控统计数据
 * 汇总当前所有设备和监控点的状态和指标平均值
 * @returns 包含设备统计、各果园指标平均值和异常统计的综合对象
 */
export function getMonitoringStats() {
  return http.get<{
    totalDevices: number       // 设备总数，所有已安装的监控设备数量
    onlineDevices: number      // 在线设备数，当前正常工作的设备数量
    warningDevices: number     // 警告状态设备数，有指标超过警告阈值的设备数量
    dangerDevices: number      // 危险状态设备数，有指标超过危险阈值的设备数量
    
    // 各果园环境和土壤指标的当前平均值，按果园名称索引
    orchardStats: Record<string, {
      // 环境指标
      temperature: number      // 温度(°C)，当前平均气温
      humidity: number         // 湿度(%)，当前平均空气湿度
      windSpeed: number        // 风速(m/s)，当前平均风速
      pressure: number         // 气压(hPa)，当前平均气压
      rainfall: number         // 降雨量(mm)，当日累计降雨量
      co2: number              // CO2浓度(ppm)，当前平均二氧化碳浓度
      solarRadiation: number   // 太阳辐射(W/m²)，当前平均太阳辐射强度
      
      // 土壤指标
      soilTemperature: number  // 土壤温度(°C)，当前平均土壤温度
      soilMoisture: number     // 土壤湿度(%)，当前平均土壤湿度
      soilPH: number           // 土壤pH值，当前平均土壤pH值
      soilEC: number           // 土壤电导率(mS/cm)，当前平均土壤电导率
      soilNitrogen: number     // 土壤氮含量(mg/kg)，当前平均土壤氮含量
      soilPhosphorus: number   // 土壤磷含量(mg/kg)，当前平均土壤磷含量
      soilPotassium: number    // 土壤钾含量(mg/kg)，当前平均土壤钾含量
    }>
    
    // 环境指标异常统计，各类环境指标异常的数量
    environmentAlerts: {
      highTemperature: number  // 高温预警数，温度超过高温阈值的监测点数量
      lowTemperature: number   // 低温预警数，温度低于低温阈值的监测点数量
      highHumidity: number     // 高湿预警数，湿度超过高湿阈值的监测点数量
      lowHumidity: number      // 低湿预警数，湿度低于低湿阈值的监测点数量
      highWindSpeed: number    // 大风预警数，风速超过大风阈值的监测点数量
      highRainfall: number     // 强降雨预警数，降雨量超过强降雨阈值的监测点数量
      highCO2: number          // CO2浓度过高预警数，CO2浓度超过阈值的监测点数量
    }
    
    // 土壤指标异常统计，各类土壤指标异常的数量
    soilAlerts: {
      soilTooWet: number       // 土壤过湿预警数，土壤湿度超过上限阈值的监测点数量
      soilTooDry: number       // 土壤过干预警数，土壤湿度低于下限阈值的监测点数量
      soilPHTooHigh: number    // 土壤pH过高预警数，土壤pH超过上限阈值的监测点数量
      soilPHTooLow: number     // 土壤pH过低预警数，土壤pH低于下限阈值的监测点数量
      soilECTooHigh: number    // 土壤EC过高预警数，土壤电导率超过阈值的监测点数量
      nutrientDeficiency: number // 养分不足预警数，土壤养分低于阈值的监测点数量
    }
  }>('/visualization/monitoring/stats')
}

/**
 * 病虫害检测API
 * 提供获取、创建、更新和处理病虫害检测记录的功能
 */

/**
 * 获取病虫害检测列表
 * @param params 查询参数对象
 * @param params.page 页码，从1开始，用于分页
 * @param params.pageSize 每页数量，用于分页
 * @param params.orchardId 果园ID，筛选特定果园的病虫害记录
 * @param params.areaId 地块ID，筛选特定地块的病虫害记录
 * @param params.deviceId 设备ID，筛选特定设备检测的病虫害记录
 * @param params.crop 作物类型，筛选特定作物的病虫害记录
 * @param params.pestType 病虫害类型，筛选特定类型的病虫害记录
 * @param params.severity 严重程度，筛选特定严重程度的病虫害记录
 * @param params.status 处理状态，筛选特定状态的病虫害记录
 * @param params.startTime 开始时间，ISO8601格式，筛选时间范围
 * @param params.endTime 结束时间，ISO8601格式，筛选时间范围
 * @returns 包含总数和病虫害检测记录列表的对象，支持分页和多条件筛选
 */
export function getPestDetections(params: {
  page?: number
  pageSize?: number
  orchardId?: number | string
  areaId?: number | string
  deviceId?: number | string
  crop?: string
  pestType?: string
  severity?: string
  status?: string
  startTime?: string
  endTime?: string
}) {
  return http.get<{
    total: number
    list: PestDetection[]
  }>('/visualization/pest-detections', params)
}

/**
 * 创建新的病虫害检测记录
 * 通常由AI检测系统自动调用，也可以由用户手动创建
 * @param data 病虫害检测数据对象，不包含id、检测时间和状态（这些会由服务器自动生成）
 * @returns 创建成功后的完整病虫害检测对象，包含服务器生成的id和时间戳
 */
export function createPestDetection(data: Omit<PestDetection, 'id' | 'detectionTime' | 'status'>) {
  return http.post<PestDetection>('/visualization/pest-detections', data)
}

/**
 * 更新已有的病虫害检测记录
 * @param id 病虫害检测记录的唯一标识ID
 * @param data 需要更新的数据，可以只包含部分字段
 * @returns 更新后的完整病虫害检测对象
 */
export function updatePestDetection(id: number | string, data: Partial<PestDetection>) {
  return http.put<PestDetection>(`/visualization/pest-detections/${id}`, data)
}

/**
 * 处理病虫害检测记录
 * 用于标记病虫害的处理状态和添加处理方案
 * @param id 病虫害检测记录的唯一标识ID
 * @param data 处理信息对象，包含状态、处理方案和建议
 * @param data.status 处理状态：'processing'(处理中)或'resolved'(已解决)
 * @param data.treatment 处理方案，描述已采取的防治措施
 * @param data.suggestions 防治建议数组，针对该病虫害的防治方法列表
 * @param data.notes 可选的备注信息
 * @returns 处理后的完整病虫害检测对象
 */
export function processPestDetection(id: number | string, data: {
  status: 'processing' | 'resolved'
  treatment: string
  suggestions: string[]
  notes?: string
}) {
  return http.put<PestDetection>(`/visualization/pest-detections/${id}/process`, data)
}

/**
 * 首页数据统计API
 * 提供首页所需的全部统计数据，包括果园统计、设备状态、产量数据和农事数据
 * 
 * @returns 包含多个统计维度的综合对象
 */
export function getHomePageStats() {
  return http.get<{
    // 果园统计信息，概览园区整体情况
    orchardStats: {
      totalCount: number       // 果园总数，管理的所有果园数量
      totalArea: number        // 果园总面积(亩)，所有果园面积之和
      orchardList: Array<{     // 果园列表，包含每个果园的基本信息
        id: string | number    // 果园ID，唯一标识
        name: string           // 果园名称
        plotCount: number      // 地块数量，果园包含的地块数
        deviceCount: number    // 设备数量，果园部署的设备总数
        area: number           // 果园面积(亩)
      }>
    }
    
    // 设备运行状态，概览所有设备的工作状态
    deviceStats: {
      totalCount: number       // 总设备数，所有已安装的设备数量
      onlineCount: number      // 在线设备数，当前正常工作的设备数量
      offlineCount: number     // 离线设备数，当前无法连接的设备数量
      onlineRate: number       // 在线率(百分比)，在线设备占总设备的百分比
      offlineDevices: Array<{  // 离线设备列表，包含每个离线设备的信息
        id: string | number    // 设备ID，唯一标识
        deviceType: string     // 设备类型，如"环境监测器"、"土壤传感器"等
        deviceId: string       // 设备编号，设备的物理编号
        orchardName: string    // 所属果园，设备部署的果园名称
        plotCode: string       // 所属地块编号，设备部署的地块编号
        lastOnlineTime: string // 最后在线时间，ISO8601格式
      }>
    }
    
    // 园区生产数据，概览各果园的产量情况
    productionStats: {
      orchards: Array<{        // 果园产量数据，按果园分组
        id: string | number    // 果园ID，唯一标识
        name: string           // 果园名称
        yearlyProduction: Array<{ // 年度产量数据，按年份分组
          year: number         // 年份
          yield: number        // 产量(吨)
          growthRate: number   // 增长率(百分比)，相比上一年的增长百分比
        }>
      }>
    }
    
    // 本月农事数据，概览当月的农事任务情况
    monthlyFarmingStats: {
      totalTasks: number       // 本月总任务数，当月所有的农事任务数量
      completedTasks: number   // 已完成任务数，当月已完成的农事任务数量
      pendingTasks: number     // 待处理任务数，当月待处理的农事任务数量
      tasksByType: Record<string, number>  // 按类型统计的任务数量，键为任务类型，值为数量
      tasksByDate: Record<string, Array<{  // 按日期分组的任务，键为日期(YYYY-MM-DD)，值为任务数组
        type: string           // 任务类型，如"施肥"、"喷药"等
        time: string           // 任务时间，ISO8601格式
        location: string       // 任务地点，描述任务执行的位置
        worker: string         // 任务执行人，负责执行该任务的工作人员
        status: string         // 任务状态，如"待处理"、"进行中"、"已完成"等
        description?: string   // 任务描述，可选的详细信息
      }>>
    }
  }>('/visualization/homepage/statsall')
}

/**
 * 获取离线设备详情
 * 获取当前离线的设备列表，支持按果园筛选和限制返回数量
 * 
 * @param params 查询参数对象
 * @param params.limit 限制返回数量，控制结果集大小
 * @param params.orchard_id 按果园筛选，只返回指定果园的离线设备
 * @returns 包含离线设备列表的数组
 */
export function getOfflineDevices(params?: {
  limit?: number              // 限制返回数量，可用于获取TOP N的设备
  orchard_id?: number         // 按果园筛选，只返回指定果园的离线设备
}) {
  return http.get<Array<{
    id: number,
    name: string,
    operation_status: string,
    last_active_time: string
  }>>('/visualization/devices/offline', params)
}

/**
 * 获取果园产量历史数据
 * 提供果园多年的产量历史数据，用于产量趋势分析
 * 
 * @param params 查询参数对象
 * @param params.orchard_id 果园ID，指定查询哪个果园的产量历史，必填
 * @param params.start_date 起始日期，格式为 yyyy-MM-dd，必填
 * @param params.end_date 结束日期，格式为 yyyy-MM-dd，必填
 * @returns 果园产量历史数据数组
 */
export function getOrchardProduction(params: {
  orchard_id: number,         // 果园ID，必填
  start_date: string,         // 起始日期，必填
  end_date: string            // 结束日期，必填
}) {
  return http.get<Array<{
    id: number,
    orchard_id: number,
    predicted_yield: number,
    actual_yield: number,
    prediction_time: string
  }>>('/visualization/production/history', params)
}

/**
 * 获取本月农事任务
 * 提供当月或指定月份的农事任务详情
 * 
 * @param params 查询参数对象
 * @param params.orchard_name 果园名称，用于筛选特定果园的任务，必填
 * @param params.month 月份，范围为1-12，必填
 * @returns 月度农事任务列表
 */
export function getMonthlyFarmingTasks(params: {
  orchard_name: string,       // 果园名称，必填
  month: number               // 月份，范围1-12，必填
}) {
  return http.get<Array<{
    id: number,
    orchard_name: string,
    task_type: string,
    execution_time: string,
    status: string
  }>>('/visualization/farming/monthly-tasks', params)
}

/**
 * 获取果园环境监测数据统计信息（大屏）
 * 提供果园环境监测数据的时间序列统计，用于趋势分析和图表展示
 * 
 * @param params 查询参数对象
 * @param params.orchardIds 果园ID列表，指定查询哪些果园的数据
 * @param params.startTime 开始时间，ISO8601格式，查询的时间范围起点
 * @param params.endTime 结束时间，ISO8601格式，查询的时间范围终点
 * @param params.timeGranularity 时间粒度，控制数据聚合的时间间隔
 * @returns 果园环境数据统计信息，按果园分组，包含时间序列数据
 */
export function getOrchardEnvironmentStats(params?: {
  orchardIds?: (number | string)[]  // 果园ID列表，不传则返回所有果园的数据
  startTime?: string                // 开始时间，ISO8601格式
  endTime?: string                  // 结束时间，ISO8601格式
  timeGranularity?: 'hour' | 'day' | 'week' | 'month'  // 时间粒度：小时、天、周、月
}) {
  return http.get<{
    orchards: Array<{              // 果园数据数组
      id: number | string          // 果园ID
      name: string                // 果园名称
      environmentData: {           // 环境数据时间序列
        time: string[]             // 时间点数组，ISO8601格式的时间字符串数组
        temperature: number[]      // 温度数据数组，与时间点一一对应
        humidity: number[]         // 湿度数据数组，与时间点一一对应
        windSpeed: number[]        // 风速数据数组，与时间点一一对应
        pressure: number[]         // 气压数据数组，与时间点一一对应
        rainfall: number[]         // 降雨量数据数组，与时间点一一对应
        co2: number[]              // CO2浓度数据数组，与时间点一一对应
        solarRadiation: number[]   // 太阳辐射数据数组，与时间点一一对应
      }
    }>
  }>('/visualization/orchard-environment-stats', params)
}

/**
 * 获取果园土壤监测数据统计信息
 * 提供果园土壤监测数据的时间序列统计，用于趋势分析和图表展示
 * 
 * @param params 查询参数对象
 * @param params.orchardIds 果园ID列表，指定查询哪些果园的数据
 * @param params.startTime 开始时间，ISO8601格式，查询的时间范围起点
 * @param params.endTime 结束时间，ISO8601格式，查询的时间范围终点
 * @param params.timeGranularity 时间粒度，控制数据聚合的时间间隔
 * @returns 果园土壤数据统计信息，按果园分组，包含时间序列数据
 */
export function getOrchardSoilStats(params?: {
  orchardIds?: (number | string)[]  // 果园ID列表，不传则返回所有果园的数据
  startTime?: string                // 开始时间，ISO8601格式
  endTime?: string                  // 结束时间，ISO8601格式
  timeGranularity?: 'hour' | 'day' | 'week' | 'month'  // 时间粒度：小时、天、周、月
}) {
  return http.get<{
    orchards: Array<{              // 果园数据数组
      id: number | string          // 果园ID
      name: string                // 果园名称
      soilData: {                  // 土壤数据时间序列
        time: string[]             // 时间点数组，ISO8601格式的时间字符串数组
        soilTemperature: number[]  // 土壤温度数据数组，与时间点一一对应
        soilMoisture: number[]     // 土壤湿度数据数组，与时间点一一对应
        soilPH: number[]           // 土壤pH数据数组，与时间点一一对应
        soilEC: number[]           // 土壤EC数据数组，与时间点一一对应
        soilNitrogen: number[]     // 土壤氮含量数据数组，与时间点一一对应
        soilPhosphorus: number[]   // 土壤磷含量数据数组，与时间点一一对应
        soilPotassium: number[]    // 土壤钾含量数据数组，与时间点一一对应
      }
    }>
  }>('/visualization/orchard-soil-stats', params)
}

/**
 * 获取单个果园详细监测数据
 * 提供单个果园的综合监测数据，包括环境数据、土壤数据、地块详情和预警信息
 * 
 * @param orchardId 果园ID，指定查询哪个果园的详细数据
 * @param params 查询参数对象
 * @param params.startTime 开始时间，ISO8601格式，查询的时间范围起点
 * @param params.endTime 结束时间，ISO8601格式，查询的时间范围终点
 * @param params.timeGranularity 时间粒度，控制数据聚合的时间间隔
 * @param params.includeEnvironment 是否包含环境数据，控制返回内容
 * @param params.includeSoil 是否包含土壤数据，控制返回内容
 * @param params.includeAlerts 是否包含预警数据，控制返回内容
 * @returns 果园详细监测数据，包含果园基本信息、环境和土壤的时间序列数据、地块详情和预警信息
 */
export function getOrchardMonitoringDetail(orchardId: number | string, params?: {
  startTime?: string                // 开始时间，ISO8601格式
  endTime?: string                  // 结束时间，ISO8601格式
  timeGranularity?: 'hour' | 'day' | 'week' | 'month'  // 时间粒度：小时、天、周、月
  includeEnvironment?: boolean      // 是否包含环境数据，默认true
  includeSoil?: boolean             // 是否包含土壤数据，默认true
  includeAlerts?: boolean           // 是否包含预警数据，默认true
}) {
  return http.get<{
    orchard: {                     // 果园基本信息
      id: number | string          // 果园ID
      name: string                // 果园名称
      location: string            // 果园位置，描述果园的地理位置
      areaCount: number           // 地块数量，果园包含的地块数量
      deviceCount: number         // 设备数量，果园部署的设备数量
    }
    
    // 环境数据，按时间序列组织
    environmentData: {
      time: string[]              // 时间点数组，ISO8601格式的时间字符串数组
      temperature: number[]       // 温度数据数组，与时间点一一对应
      humidity: number[]          // 湿度数据数组，与时间点一一对应
      windSpeed: number[]         // 风速数据数组，与时间点一一对应
      pressure: number[]          // 气压数据数组，与时间点一一对应
      rainfall: number[]          // 降雨量数据数组，与时间点一一对应
      co2: number[]               // CO2浓度数据数组，与时间点一一对应
      solarRadiation: number[]    // 太阳辐射数据数组，与时间点一一对应
    }
    
    // 土壤数据，按时间序列组织
    soilData: {
      time: string[]              // 时间点数组，ISO8601格式的时间字符串数组
      soilTemperature: number[]   // 土壤温度数据数组，与时间点一一对应
      soilMoisture: number[]      // 土壤湿度数据数组，与时间点一一对应
      soilPH: number[]            // 土壤pH数据数组，与时间点一一对应
      soilEC: number[]            // 土壤EC数据数组，与时间点一一对应
      soilNitrogen: number[]      // 土壤氮含量数据数组，与时间点一一对应
      soilPhosphorus: number[]    // 土壤磷含量数据数组，与时间点一一对应
      soilPotassium: number[]     // 土壤钾含量数据数组，与时间点一一对应
    }
    
    // 地块详情，包含每个地块的最新监测数据
    areas: Array<{
      id: number | string         // 地块ID
      name: string               // 地块名称
      location: string           // 地块位置，描述地块的地理位置
      deviceCount: number        // 设备数量，地块部署的设备数量
      latestData: {              // 最新监测数据
        environment: {           // 环境数据
          timestamp: string      // 时间戳，ISO8601格式，数据采集时间
          temperature: number    // 温度(°C)
          humidity: number       // 湿度(%)
          windSpeed: number      // 风速(m/s)
          pressure: number       // 气压(hPa)
          rainfall: number       // 降雨量(mm)
          co2: number            // CO2浓度(ppm)
          solarRadiation: number // 太阳辐射(W/m²)
        }
        soil: {                  // 土壤数据
          timestamp: string      // 时间戳，ISO8601格式，数据采集时间
          soilTemperature: number // 土壤温度(°C)
          soilMoisture: number   // 土壤湿度(%)
          soilPH: number         // 土壤pH值
          soilEC: number         // 土壤电导率(mS/cm)
          soilNitrogen: number   // 土壤氮含量(mg/kg)
          soilPhosphorus: number // 土壤磷含量(mg/kg)
          soilPotassium: number  // 土壤钾含量(mg/kg)
        }
      }
    }>
    
    // 预警信息列表
    alerts: Array<{
      id: number | string        // 预警ID
      timestamp: string          // 时间戳，ISO8601格式，预警生成时间
      areaId: number | string    // 地块ID，关联到具体地块
      areaName: string          // 地块名称，便于前端直接显示
      deviceId: number | string  // 设备ID，关联到具体设备
      deviceName: string        // 设备名称，便于前端直接显示
      indicatorType: 'environment' | 'soil'  // 指标类型：环境指标或土壤指标
      indicator: string          // 具体指标名称，如"temperature"、"soilMoisture"等
      value: number              // 实际值，触发预警的指标实际值
      threshold: number          // 阈值，预警的触发阈值
      severity: 'warning' | 'danger'  // 严重程度：警告(一般)或危险(严重)
      status: 'active' | 'resolved'   // 状态：活跃(未解决)或已解决
      resolvedTime?: string      // 解决时间，ISO8601格式，预警解决的时间点，仅status为resolved时有值
    }>
  }>(`/visualization/orchard/${orchardId}/monitoring-detail`, params)
}

/**
 * 果园详细信息接口定义
 * 包含果园的基本信息和特征
 * 用于3D地图展示和信息卡片显示
 */
export interface OrchardInfo {
  id: number | string         // 果园ID
  name: string               // 果园名称
  location: string           // 果园位置，详细地址
  altitude: number           // 海拔高度(m)
  area: number               // 面积(亩)
  coordinates: {             // 地理坐标
    latitude: number         // 纬度
    longitude: number        // 经度
  }
  terrain: string            // 地形特征描述，如"山地丘陵"、"缓坡台地"等
  soilType: string           // 土壤类型，如"红壤"、"黄壤"等
  soilCharacteristics: string // 土壤特性描述，如"富含有机质"、"土层深厚"等
  plantingScale: string      // 种植规模描述，如"500亩优质猕猴桃"
  features: string           // 特色描述，如"贵州省重点示范基地，采用智能灌溉系统"
  establishedTime: string    // 建园时间，ISO8601格式
  mainProducts: string[]     // 主要产品列表
  description?: string       // 可选的附加描述
  images?: string[]          // 果园图片URL数组
}

/**
 * 视频监控信息接口定义
 * 包含视频设备和流信息
 */
export interface VideoStream {
  id: number | string         // 视频流ID
  orchardId: number | string  // 所属果园ID
  orchardName: string        // 所属果园名称
  deviceId: number | string   // 设备ID
  deviceName: string         // 设备名称
  location: string           // 设备位置描述
  streamUrl: string          // 视频流URL
  streamType: 'rtsp' | 'rtmp' | 'hls' | 'http' // 流类型
  resolution: string         // 分辨率，如"1920x1080"
  status: 'online' | 'offline' // 设备状态
  lastOnlineTime: string     // 最后在线时间，ISO8601格式
  previewImage?: string      // 预览图片URL
}

/**
 * 获取果园详细信息
 * 提供果园的基本信息、地理特征、土壤特性和种植规模等详情
 * 
 * @param orchardId 果园ID，指定查询哪个果园的详细信息
 * @returns 包含果园详细信息的对象
 */
export function getOrchardInfo(orchardId: number | string) {
  return http.get<OrchardInfo>(`/visualization/orchard/${orchardId}/info`)
}

/**
 * 获取果园所有视频流列表
 * 提供指定果园的所有视频监控设备和流信息
 * 
 * @param orchardId 果园ID，指定查询哪个果园的视频流
 * @returns 视频流数组，包含果园内所有视频监控设备的流信息
 */
export function getOrchardVideoStreams(orchardId: number | string) {
  return http.get<VideoStream[]>(`/visualization/orchard/${orchardId}/video-streams`)
}

/**
 * 获取单个视频流详情
 * 提供特定视频监控设备的详细信息和流URL
 * 
 * @param streamId 视频流ID，指定查询哪个视频流的详情
 * @returns 包含视频流详细信息的对象
 */
export function getVideoStreamDetail(streamId: number | string) {
  return http.get<VideoStream>(`/visualization/video-stream/${streamId}`)
}

/**
 * 获取园区任务统计数据
 * @returns 返回各园区的任务统计信息
 */
export function getOrchardTaskStats() {
  return http.get<Array<{
    orchard: string
    task_type_counts: {
      灌溉: number
      施肥: number
      修剪: number
      病虫害处理: number
      采摘: number
    }
  }>>('/farming/stats/by-orchard')
}

/**
 * 获取果园最新监控数据
 * @param orchardId 果园ID
 * @returns 最新的监控数据
 */
export function getLatestMonitoring(orchardId: number | string) {
  return http.get<{
    temperature: number      // 温度(°C)
    humidity: number        // 湿度(%)
    soilMoisture: number   // 土壤湿度(%)
    illumination: number   // 光照(lux)
    co2: number           // CO2浓度(ppm)
    windSpeed: number     // 风速(m/s)
  }>(`/visualization/monitoring/latest?orchard_id=${orchardId}`)
}

/**
 * 成熟度预测数据接口
 */
export interface MaturityPrediction {
  orchard_id: number
  plot_id: number
  crop: string
  variety: string
  maturity: number
  days_to_maturity: number
  prediction_time: string
  mp_id: number
  orchard_name: string
  area_name: string
}

/**
 * 获取成熟度预测数据
 * @param orchardId 果园ID
 */
export const getMaturityPredictions = (orchardId: number) => {
  return http.get<MaturityPrediction[]>(`/maturity-predictions?orchard_id=${orchardId}`)
}

// 获取今日大气数据
export const getTodayAtmosphereData = (plotCode: string) => {
  return request({
    url: '/api/atmosphere/today',
    method: 'get',
    params: {
      plot_code: plotCode
    }
  })
}

// 获取最近30天大气数据
export const getLast30DaysAtmosphere = (plotCode: string) => {
  return request({
    url: '/api/atmosphere/last-30-days',
    method: 'get',
    params: { plot_code: plotCode }
  })
}

// 获取近7天土壤数据
export const getLast7DaysSoilData = (plotCode: string) => {
  return request({
    url: '/api/soil/last-7-days',
    method: 'get',
    params: { plot_code: plotCode }
  })
}

// 获取月度土壤NPK数据
export const getMonthlySoilNPK = (plotCode: string) => {
  return request({
    url: '/api/soil/npk/monthly',
    method: 'get',
    params: { plot_code: plotCode }
  })
}

/**
 * 获取环境日平均数据
 * @param params 查询参数
 * @param params.start_time 开始时间
 * @param params.end_time 结束时间
 * @param params.orchard_id 果园ID，默认为1
 * @param params.data_type 数据类型，限制为 'temperature' 或 'humidity'
 * @returns 环境日平均数据
 */
export interface EnvironmentDataResponse {
  success: boolean
  data: Array<{
    date: string
    value: number
  }>
  message?: string
}

export const getDailyAverageEnvironmentData = (params: {
  start_time: string
  end_time: string
  orchard_id?: number
  data_type: 'temperature' | 'humidity'
}) => {
  return http.get<EnvironmentDataResponse>('/environment/daily_average/', {
    start_time: params.start_time,
    end_time: params.end_time,
    orchard_id: params.orchard_id || 1,
    data_type: params.data_type
  })
}