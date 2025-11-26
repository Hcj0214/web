<template>
  <div class="log-container">
    <!-- 搜索区域 -->
    <div class="search-area">
      <el-form :inline="true" :model="searchForm">
        <el-form-item label="用户名">
          <el-input v-model="searchForm.username" placeholder="请输入用户名" clearable />
        </el-form-item>
        <el-form-item label="状态">
          <el-select v-model="searchForm.status" placeholder="请选择状态" clearable style="width: 180px;">
            <el-option label="成功" value="成功" />
            <el-option label="失败" value="失败" />
          </el-select>
        </el-form-item>
        <el-form-item label="时间范围">
          <el-date-picker
            v-model="dateRange"
            type="daterange"
            range-separator="至"
            start-placeholder="开始日期"
            end-placeholder="结束日期"
            value-format="YYYY-MM-DD"
            style="width: 340px;"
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
    <el-table 
      :data="logList" 
      border 
      stripe 
      v-loading="loading"
      highlight-current-row
    >
      <el-table-column prop="users_name" label="用户名" align="center" min-width="100" />
      <el-table-column prop="login_type" label="操作类型" align="center" min-width="100">
        <template #default="scope">
          {{ scope.row.login_type === '登录' ? '登录' : '退出' }}
        </template>
      </el-table-column>
      <el-table-column prop="login_state" label="状态" align="center" min-width="100">
        <template #default="scope">
          <el-tag :type="scope.row.login_state === '成功' ? 'success' : 'danger'">
            {{ scope.row.login_state }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="login_ip" label="操作IP" align="center" min-width="140" />
      <el-table-column prop="user_agent" label="User-Agent" align="center" min-width="200" show-overflow-tooltip />
      <el-table-column prop="login_time" label="操作时间" align="center" min-width="160" sortable />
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
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from '@vue/runtime-core'
import { Search, Refresh, Download } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import { getLoginLogs, exportLoginLogs } from '@/api/logs'
import type { LoginLog } from '@/api/logs'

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
  }
}

// 定义日志列表项的接口
interface LogItem {
  users_name: string
  login_type: string
  login_state: string
  login_ip: string
  user_agent: string
  login_time: string
}

// 搜索表单
const searchForm = reactive({
  username: '',
  status: '',
  startTime: '',
  endTime: ''
})

// 日期范围选择器
const dateRange = ref(null)

// 加载状态
const loading = ref(false)

// 分页相关
const currentPage = ref(1)
const pageSize = ref(10)
const total = ref(0)

// 日志列表数据
const logList = ref([])

// 获取日志列表
const getLogList = async () => {
  loading.value = true
  console.log('开始获取日志列表...')
  
  try {
    // 处理日期范围
    let startTime, endTime;
    if (dateRange.value && dateRange.value.length === 2) {
      startTime = `${dateRange.value[0]}T00:00:00`
      endTime = `${dateRange.value[1]}T23:59:59`
    }

    const params = {
      page: currentPage.value,
      page_size: pageSize.value,
      username: searchForm.username || undefined,
      status: searchForm.status || undefined,
      start_time: startTime,
      end_time: endTime
    }
    console.log('请求URL: /logs/login')
    console.log('请求参数:', JSON.stringify(params, null, 2))

    // 调用API获取数据
    const response = await getLoginLogs(params)
    console.log('API响应数据:', JSON.stringify(response, null, 2))
    
    // 检查响应数据结构
    if (response && typeof response === 'object' && 'data' in response && Array.isArray(response.data)) {
      // 使用 response.data 中的数组数据和总数
      const paginatedResponse = response as { data: any[]; total: number }
      logList.value = paginatedResponse.data
      total.value = paginatedResponse.total || 0
      console.log('设置到表格的数据:', JSON.stringify(logList.value, null, 2))
      console.log('总记录数:', total.value)
    } else if (response && Array.isArray(response)) {
      // 如果直接返回数组，说明可能没有分页信息，需要特殊处理
      logList.value = response
      // 如果返回的数据等于页面大小，假设还有更多数据
      if (response.length === pageSize.value) {
        total.value = currentPage.value * pageSize.value + 1 // 至少还有一条数据
      } else {
        total.value = (currentPage.value - 1) * pageSize.value + response.length
      }
      console.log('设置到表格的数据:', JSON.stringify(logList.value, null, 2))
      console.log('估算总记录数:', total.value)
    } else {
      console.warn('API响应数据格式不正确:', response)
      logList.value = []
      total.value = 0
    }
  } catch (error: any) {
    console.error('获取日志列表失败:', error)
    if (error.response) {
      console.error('错误响应状态码:', error.response.status)
      console.error('错误响应数据:', error.response.data)
    } else if (error.request) {
      console.error('请求发送失败:', error.request)
    } else {
      console.error('请求配置错误:', error.message)
    }
    ElMessage.error(error.response?.data?.message || '获取日志列表失败')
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
  searchForm.username = ''
  searchForm.status = ''
  dateRange.value = null
  handleSearch()
}

// 分页方法
const handleCurrentChange = (val: number) => {
  currentPage.value = val
  getLogList()
}

// 导出日志
const handleExport = async () => {
  try {
    // 处理日期范围
    let startTime, endTime;
    if (dateRange.value && dateRange.value.length === 2) {
      startTime = `${dateRange.value[0]}T00:00:00`
      endTime = `${dateRange.value[1]}T23:59:59`
    }
    
    // 显示加载提示
    loading.value = true
    
    // 调用导出API
    const response = await exportLoginLogs({
      username: searchForm.username || undefined,
      status: searchForm.status || undefined,
      start_time: startTime,
      end_time: endTime
    })
    
    // 创建Blob对象并下载
    const blob = new Blob([response])
    const link = document.createElement('a')
    link.href = URL.createObjectURL(blob)
    link.download = `登录日志_${new Date().getTime()}.csv`
    link.click()
    URL.revokeObjectURL(link.href)
    
    ElMessage.success('导出成功')
  } catch (error) {
    console.error('导出日志失败', error)
    ElMessage.error('导出日志失败')
  } finally {
    loading.value = false
  }
}

// 初始化加载数据
onMounted(() => {
  console.log('组件挂载，准备加载数据...')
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
</style> 