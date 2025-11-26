import { defineStore } from 'pinia'
import { ref } from 'vue'

export const useLogStore = defineStore('log', () => {
  // 登录日志列表
  const loginLogs = ref([
    {
      id: 1,
      username: 'yk',
      type: 'login',
      status: 'success',
      ip: '117.187.228.93',
      userAgent: 'Mozilla/5.0 (Wind...)',
      createTime: '2025-02-18 10:33:35'
    },
    {
      id: 2,
      username: 'yk',
      type: 'login',
      status: 'success',
      ip: '117.187.228.93',
      userAgent: 'Mozilla/5.0 (Wind...)',
      createTime: '2025-02-17 16:53:20'
    },
    {
      id: 3,
      username: 'yk',
      type: 'login',
      status: 'success',
      ip: '117.187.228.85',
      userAgent: 'Mozilla/5.0 (Wind...)',
      createTime: '2025-02-17 14:49:36'
    },
    {
      id: 4,
      username: 'yk',
      type: 'logout',
      status: 'success',
      ip: '117.187.228.93',
      userAgent: 'Mozilla/5.0 (Wind...)',
      createTime: '2025-02-17 11:16:51'
    },
    {
      id: 5,
      username: 'yk',
      type: 'login',
      status: 'fail',
      ip: '117.188.245.186',
      userAgent: 'Mozilla/5.0 (Wind...)',
      createTime: '2025-02-16 11:58:24'
    }
  ])

  // 操作日志列表
  const operationLogs = ref([
    {
      id: 1,
      username: 'admin',
      type: 'add',
      module: 'user',
      description: '新增用户：zhangsan',
      ip: '192.168.1.1',
      operateTime: '2024-03-18 10:00:00',
      params: JSON.stringify({
        username: 'zhangsan',
        role: 'user',
        status: 'normal'
      }, null, 2)
    },
    {
      id: 2,
      username: 'admin',
      type: 'update',
      module: 'device',
      description: '修改设备状态：温湿度传感器1',
      ip: '192.168.1.1',
      operateTime: '2024-03-18 09:30:00',
      params: JSON.stringify({
        deviceId: 1,
        status: 'normal'
      }, null, 2)
    },
    {
      id: 3,
      username: 'admin',
      type: 'update',
      module: 'field',
      description: '更新地块信息：一号地块',
      ip: '192.168.1.1',
      operateTime: '2024-03-18 08:45:00',
      params: JSON.stringify({
        plotId: 1,
        name: '一号地块',
        area: 15.5
      }, null, 2)
    }
  ])

  // 异常日志列表
  const errorLogs = ref([
    {
      id: 1,
      uri: '/smart-orchard/sys/log/operation/export',
      method: 'GET',
      params: '{"token":"542c7a..."}',
      ip: '117.187.228.93',
      userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
      createTime: '2025-02-18 15:05:40'
    },
    {
      id: 2,
      uri: '/smart-orchard/sys/log/operation/export',
      method: 'GET',
      params: '{"token":"542c7a..."}',
      ip: '117.187.228.93',
      userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
      createTime: '2025-02-18 15:05:34'
    },
    {
      id: 3,
      uri: '/smart-orchard/so/BigScreen/meteorologicSummary',
      method: 'GET',
      params: '{"_t":"173968410..."}',
      ip: '117.187.228.84',
      userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
      createTime: '2025-02-16 13:35:05'
    },
    {
      id: 4,
      uri: '/smart-orchard/so/BigScreen/meteorologicSummary',
      method: 'GET',
      params: '{"_t":"173968350..."}',
      ip: '117.187.228.84',
      userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
      createTime: '2025-02-16 13:25:05'
    },
    {
      id: 5,
      uri: '/smart-orchard/so/BigScreen/meteorologicSummary',
      method: 'GET',
      params: '{"_t":"173968290..."}',
      ip: '117.187.228.84',
      userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
      createTime: '2025-02-16 13:15:05'
    },
    {
      id: 6,
      uri: '/smart-orchard/so/BigScreen/meteorologicSummary',
      method: 'GET',
      params: '{"_t":"173968228..."}',
      ip: '117.187.228.84',
      userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
      createTime: '2025-02-16 13:04:45'
    },
    {
      id: 7,
      uri: '/smart-orchard/so/BigScreen/meteorologicSummary',
      method: 'GET',
      params: '{"_t":"173968168..."}',
      ip: '117.187.228.99',
      userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
      createTime: '2025-02-16 12:54:45'
    },
    {
      id: 8,
      uri: '/smart-orchard/so/BigScreen/meteorologicSummary',
      method: 'GET',
      params: '{"_t":"173968108..."}',
      ip: '117.187.228.99',
      userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
      createTime: '2025-02-16 12:44:46'
    },
    {
      id: 9,
      uri: '/smart-orchard/so/BigScreen/meteorologicSummary',
      method: 'GET',
      params: '{"_t":"173968048..."}',
      ip: '117.187.228.99',
      userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
      createTime: '2025-02-16 12:34:46'
    }
  ])

  // 获取登录日志列表
  const getLoginLogs = (params: any) => {
    const { username, type } = params
    return loginLogs.value.filter(log => {
      const usernameMatch = !username || log.username.includes(username)
      const typeMatch = !type || log.type === type
      return usernameMatch && typeMatch
    })
  }

  // 获取操作日志列表
  const getOperationLogs = (params: any) => {
    const { username, module, timeRange } = params
    return operationLogs.value.filter(log => {
      const usernameMatch = !username || log.username.includes(username)
      const moduleMatch = !module || log.module === module
      const timeMatch = !timeRange?.length || (
        log.operateTime >= timeRange[0] && 
        log.operateTime <= timeRange[1]
      )
      return usernameMatch && moduleMatch && timeMatch
    })
  }

  // 获取异常日志列表
  const getErrorLogs = (params: any) => {
    const { uri, method, params: requestParams, ip, userAgent, timeRange } = params
    return errorLogs.value.filter(log => {
      const uriMatch = !uri || log.uri.includes(uri)
      const methodMatch = !method || log.method === method
      const paramsMatch = !requestParams || log.params.includes(requestParams)
      const ipMatch = !ip || log.ip.includes(ip)
      const userAgentMatch = !userAgent || log.userAgent.includes(userAgent)
      const timeMatch = !timeRange?.length || (
        log.createTime >= timeRange[0] && 
        log.createTime <= timeRange[1]
      )
      return uriMatch && methodMatch && paramsMatch && ipMatch && userAgentMatch && timeMatch
    })
  }

  // 添加登录日志
  const addLoginLog = (log: any) => {
    loginLogs.value.unshift({
      id: Date.now(),
      ...log,
      createTime: new Date().toLocaleString('zh-CN', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false
      }).replace(/\//g, '-')
    })
  }

  // 添加操作日志
  const addOperationLog = (log: any) => {
    operationLogs.value.unshift({
      id: Date.now(),
      ...log,
      operateTime: new Date().toLocaleString('zh-CN', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false
      }).replace(/\//g, '-')
    })
  }

  // 添加异常日志
  const addErrorLog = (log: any) => {
    errorLogs.value.unshift({
      id: Date.now(),
      ...log,
      time: new Date().toLocaleString('zh-CN', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false
      }).replace(/\//g, '-')
    })
  }

  return {
    loginLogs,
    operationLogs,
    errorLogs,
    getLoginLogs,
    getOperationLogs,
    getErrorLogs,
    addLoginLog,
    addOperationLog,
    addErrorLog
  }
}) 