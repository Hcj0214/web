<template>
  <div class="log-container">
    <!-- 搜索区域 -->
    <div class="search-area">
      <el-form :inline="true" :model="searchForm">
        <el-form-item label="请求URI">
          <el-input v-model="searchForm.uri" placeholder="请输入请求URI" clearable />
        </el-form-item>
        <el-form-item label="请求方式">
          <el-select v-model="searchForm.method" placeholder="请选择请求方式" clearable style="width: 180px;">
            <el-option label="GET" value="GET" />
            <el-option label="POST" value="POST" />
            <el-option label="PUT" value="PUT" />
            <el-option label="DELETE" value="DELETE" />
          </el-select>
        </el-form-item>
        <el-form-item label="请求参数">
          <el-input v-model="searchForm.params" placeholder="请输入请求参数" clearable />
        </el-form-item>
        <el-form-item label="创建时间">
          <el-date-picker
            v-model="searchForm.timeRange"
            type="datetimerange"
            range-separator="至"
            start-placeholder="开始时间"
            end-placeholder="结束时间"
            format="YYYY-MM-DD HH:mm:ss"
            value-format="YYYY-MM-DD HH:mm:ss"
          />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="handleSearch">
            <el-icon><Search /></el-icon>查询
          </el-button>
          <el-button @click="handleReset">
            <el-icon><Refresh /></el-icon>重置
          </el-button>
          <el-button type="success" @click="handleExport">
            <el-icon><Download /></el-icon>导出
          </el-button>
        </el-form-item>
      </el-form>
    </div>

    <!-- 日志列表 -->
    <el-table :data="logList" border stripe v-loading="loading">
      <el-table-column prop="uri" label="请求URI" min-width="200" align="center" show-overflow-tooltip />
      <el-table-column prop="method" label="请求方式" width="100" align="center" />
      <el-table-column prop="params" label="请求参数" min-width="200" align="center" show-overflow-tooltip />
      <el-table-column prop="ip" label="操作IP" width="140" align="center" />
      <el-table-column prop="userAgent" label="用户代理" min-width="200" align="center" show-overflow-tooltip />
      <el-table-column prop="createTime" label="创建时间" width="180" align="center" sortable />
      <el-table-column fixed="right" label="操作" width="100" align="center">
        <template #default="scope">
          <el-button link type="primary" @click="handleViewDetail(scope.row)">
            查看详情
          </el-button>
        </template>
      </el-table-column>
    </el-table>

    <!-- 分页 -->
    <div class="pagination-area">
      <el-pagination
        v-model:current-page="currentPage"
        v-model:page-size="pageSize"
        :total="total"
        layout="total, prev, pager, next, jumper"
        @current-change="handleCurrentChange"
        prev-text="上一页"
        next-text="下一页"
      >
        <template #total>
          共 {{ total }} 条记录
        </template>
        <template #jumper>
          前往
          <el-input
            v-model="currentPage"
            class="jump-input"
          />
          页
        </template>
      </el-pagination>
    </div>

    <!-- 详情对话框 -->
    <el-dialog
      v-model="detailVisible"
      title="异常详情"
      width="800px"
    >
      <el-descriptions :column="2" border>
        <el-descriptions-item label="请求URI">{{ currentLog.uri }}</el-descriptions-item>
        <el-descriptions-item label="请求方式">{{ currentLog.method }}</el-descriptions-item>
        <el-descriptions-item label="请求参数" :span="2">{{ currentLog.params }}</el-descriptions-item>
        <el-descriptions-item label="操作IP">{{ currentLog.ip }}</el-descriptions-item>
        <el-descriptions-item label="创建时间">{{ currentLog.createTime }}</el-descriptions-item>
        <el-descriptions-item label="用户代理" :span="2">{{ currentLog.userAgent }}</el-descriptions-item>
        <el-descriptions-item v-if="currentLog.originalErrorMessage" label="错误信息" :span="2">
          <pre>{{ currentLog.originalErrorMessage }}</pre>
        </el-descriptions-item>
        <el-descriptions-item v-if="currentLog.originalStackTrace" label="堆栈信息" :span="2">
          <pre>{{ currentLog.originalStackTrace }}</pre>
        </el-descriptions-item>
      </el-descriptions>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from '@vue/runtime-core'
import type { Ref } from '@vue/runtime-core'
import { Search, Refresh, View, Download } from '@element-plus/icons-vue'
import { getErrorLogs, exportErrorLogs, type ErrorLog } from '@/api/logs'
import { ElMessage } from 'element-plus'

// 声明模块，避免隐式any类型
declare module 'vue' {
  export interface GlobalComponents {
    ElTable: typeof import('element-plus')['ElTable']
    ElTableColumn: typeof import('element-plus')['ElTableColumn']
    ElPagination: typeof import('element-plus')['ElPagination']
    ElForm: typeof import('element-plus')['ElForm']
    ElFormItem: typeof import('element-plus')['ElFormItem']
    ElInput: typeof import('element-plus')['ElInput']
    ElSelect: typeof import('element-plus')['ElSelect']
    ElOption: typeof import('element-plus')['ElOption']
    ElDatePicker: typeof import('element-plus')['ElDatePicker']
    ElButton: typeof import('element-plus')['ElButton']
    ElTag: typeof import('element-plus')['ElTag']
    ElIcon: typeof import('element-plus')['ElIcon']
    ElDescriptions: typeof import('element-plus')['ElDescriptions']
    ElDescriptionsItem: typeof import('element-plus')['ElDescriptionsItem']
  }
}

// 搜索表单
const searchForm = reactive({
  uri: '',
  method: '',
  params: '',
  timeRange: []
})

// 加载状态
const loading = ref(false)

// 分页相关
const currentPage = ref(1)
const pageSize = ref(10)
const total = ref(0)

// 详情对话框
const detailVisible = ref(false)
const currentLog = ref({})

// 日志列表数据
const logList = ref([])

// 获取异常类型标签样式
const getTypeTag = (type: string) => {
  const tagMap: { [key: string]: string } = {
    system: 'danger',
    business: 'warning',
    network: 'info'
  }
  return tagMap[type] || 'info'
}

// 获取异常类型文本
const getTypeText = (type: string) => {
  const textMap: { [key: string]: string } = {
    system: '系统异常',
    business: '业务异常',
    network: '网络异常'
  }
  return textMap[type] || type
}

// 获取异常级别标签样式
const getLevelTag = (level: string) => {
  const tagMap: { [key: string]: string } = {
    warning: 'warning',
    error: 'danger',
    fatal: 'danger'
  }
  return tagMap[level] || 'info'
}

// 获取异常级别文本
const getLevelText = (level: string) => {
  const textMap: { [key: string]: string } = {
    warning: '警告',
    error: '错误',
    fatal: '致命'
  }
  return textMap[level] || level
}

// 查看详情
const handleViewDetail = (row: any) => {
  // 这里不需要再做转换，因为row已经是转换后的数据
  currentLog.value = row
  detailVisible.value = true
}

// 获取日志列表
const getLogList = async () => {
  loading.value = true
  
  try {
    // 处理时间范围
    let startTime, endTime;
    if (searchForm.timeRange && searchForm.timeRange.length === 2) {
      startTime = searchForm.timeRange[0]
      endTime = searchForm.timeRange[1]
    }
    
    // 调用API获取数据
    const response = await getErrorLogs({
      page: currentPage.value,
      page_size: pageSize.value,
      request_url: searchForm.uri || undefined,        // 请求URI
      request_method: searchForm.method || undefined,  // 请求方法
      request_params: searchForm.params || undefined,  // 请求参数
      start_time: startTime,
      end_time: endTime
    })
    
    console.log('获取到的原始日志数据类型:', typeof response)
    console.log('获取到的原始日志数据:', response)
    console.log('是否为数组:', Array.isArray(response))
    
    // 尝试提取实际数据
    let actualData: any[] = []
    let totalItems = 0
    
    // 检查response.data是否是数组（优先处理带total的响应）
    if (response && 'data' in response && Array.isArray((response as any).data)) {
      actualData = (response as any).data
      totalItems = (response as any).total || 0
      console.log('从响应中获取总数:', totalItems)
    }
    // 检查response是否是数组（直接返回的数据）
    else if (Array.isArray(response)) {
      actualData = response
      // 如果返回的数据等于页面大小，假设还有更多数据
      if (response.length === pageSize.value) {
        totalItems = currentPage.value * pageSize.value + 1
      } else {
        totalItems = (currentPage.value - 1) * pageSize.value + response.length
      }
      console.log('估算总记录数:', totalItems)
    } 
    // 检查可能的其他格式，尝试提取data.data
    else if (response && typeof response === 'object' && 'data' in response && typeof (response as any).data === 'object' && 'data' in (response as any).data && Array.isArray((response as any).data.data)) {
      actualData = (response as any).data.data
    }
    // 检查可能的其他格式，尝试提取data
    else if (response && typeof response === 'object') {
      console.log('尝试直接访问对象属性:', Object.keys(response as object))
      // 遍历所有属性，看是否有数组
      for (const key in (response as object)) {
        if (Array.isArray((response as any)[key])) {
          console.log(`找到数组属性: ${key}`, (response as any)[key])
          if ((response as any)[key].length > 0 && (response as any)[key][0] && 'request_url' in (response as any)[key][0]) {
            actualData = (response as any)[key]
            break
          }
        }
      }
    }
    
    // 如果找到实际数据，进行处理
    if (actualData && Array.isArray(actualData) && actualData.length > 0) {
      console.log('找到有效数据:', actualData)
      // 转换数据格式
      logList.value = actualData.map(item => ({
        uri: item.request_url,
        method: item.request_method,
        params: item.request_params,
        ip: item.ip_address,
        userAgent: item.user_agent,
        createTime: item.create_time || item.error_time || item.created_at,
        // 保存可能的错误信息
        originalErrorMessage: item.error_message,
        originalStackTrace: item.stack_trace
      }))
      total.value = totalItems
      
      console.log('转换后的日志数据:', logList.value)
    } else {
      // 无法从响应中提取有效数据，设置为空数组
      console.error('无法从响应中提取有效数据:', response)
      logList.value = []
      total.value = 0
      ElMessage.info('未找到符合条件的数据')
    }
  } catch (error) {
    console.error('获取错误日志列表失败', error)
    ElMessage.error('获取错误日志列表失败')
    // 设置为空数组
    logList.value = []
    total.value = 0
  } finally {
    loading.value = false
  }
}

// 搜索方法
const handleSearch = () => {
  currentPage.value = 1
  getLogList()
}

// 重置方法
const handleReset = () => {
  searchForm.uri = ''
  searchForm.method = ''
  searchForm.params = ''
  searchForm.timeRange = []
  currentPage.value = 1
  getLogList()
}

// 分页方法
const handleCurrentChange = (val: number) => {
  currentPage.value = val
  getLogList()
}

// 导出日志
const handleExport = async () => {
  try {
    // 处理时间范围
    let startTime, endTime;
    if (searchForm.timeRange && searchForm.timeRange.length === 2) {
      startTime = searchForm.timeRange[0]
      endTime = searchForm.timeRange[1]
    }
    
    // 显示加载提示
    loading.value = true
    
    // 调用导出API
    const response = await exportErrorLogs({
      request_url: searchForm.uri || undefined,     // 请求URI
      request_method: searchForm.method || undefined, // 请求方法
      request_params: searchForm.params || undefined, // 请求参数
      start_time: startTime,
      end_time: endTime
    })
    
    // 创建Blob对象并下载
    const blob = new Blob([response])
    const link = document.createElement('a')
    link.href = URL.createObjectURL(blob)
    link.download = `异常日志_${new Date().getTime()}.csv`
    link.click()
    URL.revokeObjectURL(link.href)
    
    ElMessage.success('导出成功')
  } catch (error) {
    console.error('导出错误日志失败', error)
    ElMessage.error('导出错误日志失败')
  } finally {
    loading.value = false
  }
}

// 页面加载时获取数据
onMounted(() => {
  getLogList()
})
</script>

<style scoped>
.log-container {
  padding: 20px;
}

.search-area {
  background: #fff;
  padding: 20px;
  border-radius: 8px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.1);
  margin-bottom: 20px;
}

.pagination-area {
  margin-top: 20px;
  background: #fff;
  padding: 16px;
  border-radius: 8px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.1);
  display: flex;
  justify-content: flex-end;
}

:deep(.el-table) {
  border-radius: 8px;
  overflow: hidden;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.1);
}

pre {
  background: #f5f7fa;
  padding: 10px;
  border-radius: 4px;
  margin: 0;
  white-space: pre-wrap;
  word-wrap: break-word;
  font-family: monospace;
}
</style> 