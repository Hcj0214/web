import http from './http'

// 操作日志接口类型定义
export interface OperationLog {
  id?: number
  operator?: string
  op_type?: string
  op_module?: string
  op_description?: string
  ip_address?: string
  op_time?: string
  params?: string
  // 原始字段名，兼容旧版
  username?: string
  module?: string
  description?: string
  op_ip?: string
  [key: string]: any
}

// 登录日志接口类型定义
export interface LoginLog {
  users_name: string
  login_type: string
  login_state: string
  login_ip: string
  login_time: string
  user_agent?: string
  ll_id?: number
}

// 错误日志接口类型定义
export interface ErrorLog {
  id: number
  username: string
  module: string
  request_url: string
  request_method: string
  request_params?: string
  ip_address: string
  user_agent: string
  error_time: string
  error_message: string
  stack_trace?: string
  created_at?: string
}

// 获取操作日志列表
export const getOperationLogs = (params: {
  page: number
  page_size: number
  username?: string
  op_module?: string
  op_type?: string
  start_time?: string
  end_time?: string
}) => {
  console.log('调用getOperationLogs API，参数:', params);
  // 创建新的参数对象，确保不包含undefined值
  const cleanParams = Object.fromEntries(
    Object.entries(params).filter(([_, v]) => v !== undefined)
  );
  console.log('清理后的参数:', cleanParams);
  
  return http.get<{
    data: OperationLog[],
    total: number
  } | OperationLog[]>('/logs/operation', cleanParams)
}

// 获取登录日志列表
export const getLoginLogs = (params: {
  page: number
  page_size: number
  username?: string
  status?: string
  start_time?: string
  end_time?: string
}) => {
  console.log('调用getLoginLogs API，参数:', params);
  // 创建新的参数对象，确保不包含undefined值
  const cleanParams = Object.fromEntries(
    Object.entries(params).filter(([_, v]) => v !== undefined)
  );
  console.log('清理后的登录日志参数:', cleanParams);
  
  return http.get<{
    data: LoginLog[]
    total: number
  } | LoginLog[]>('/logs/login', cleanParams)
}

// 获取错误日志列表
export const getErrorLogs = (params: {
  page: number
  page_size: number
  username?: string
  module?: string
  request_url?: string
  request_method?: string
  request_params?: string
  start_time?: string
  end_time?: string
}) => {
  console.log('调用getErrorLogs API，参数:', params);
  // 创建新的参数对象，确保不包含undefined值
  const cleanParams = Object.fromEntries(
    Object.entries(params).filter(([_, v]) => v !== undefined)
  );
  console.log('清理后的错误日志参数:', cleanParams);
  
  return http.get<{
    data: ErrorLog[]
    total: number
  } | ErrorLog[]>('/logs/error', cleanParams)
}

// 导出操作日志
export const exportOperationLogs = (params: {
  username?: string
  op_module?: string
  op_type?: string
  start_time?: string
  end_time?: string
}) => {
  console.log('调用exportOperationLogs API，参数:', params);
  // 创建新的参数对象，确保不包含undefined值
  const cleanParams = Object.fromEntries(
    Object.entries(params).filter(([_, v]) => v !== undefined)
  );
  console.log('清理后的导出参数:', cleanParams);
  
  // 设置响应类型为blob，用于文件下载
  return http.get('/logs/operation/export', {
    ...cleanParams,
    responseType: 'blob'
  })
}

// 导出登录日志
export const exportLoginLogs = (params: {
  username?: string
  status?: string
  start_time?: string
  end_time?: string
}) => {
  // 设置响应类型为blob，用于文件下载
  return http.get('/logs/login/export', {
    ...params,
    responseType: 'blob'
  })
}

// 导出错误日志
export const exportErrorLogs = (params: {
  username?: string
  module?: string
  request_url?: string
  request_method?: string
  request_params?: string
  start_time?: string
  end_time?: string
}) => {
  console.log('调用exportErrorLogs API，参数:', params);
  // 创建新的参数对象，确保不包含undefined值
  const cleanParams = Object.fromEntries(
    Object.entries(params).filter(([_, v]) => v !== undefined)
  );
  console.log('清理后的错误日志导出参数:', cleanParams);
  
  // 设置响应类型为blob，用于文件下载
  return http.get('/logs/error/export', {
    ...cleanParams,
    responseType: 'blob'
  })
}

// 清空指定类型的日志
export const clearLogs = (log_type: 'operation' | 'login' | 'error', params?: {
  start_time?: string
  end_time?: string
}) => {
  return http.delete<{message: string}>(`/logs/${log_type}/clear`, params)
}