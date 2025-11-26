<template>
  <div class="log-container">
    <!-- 搜索区域 -->
    <div class="search-area">
      <el-form :inline="true" :model="searchForm">
        <el-form-item label="用户名">
          <el-input v-model="searchForm.username" placeholder="请输入用户名" clearable />
        </el-form-item>
        <el-form-item label="操作模块">
          <el-select v-model="searchForm.op_module" placeholder="请选择操作模块" clearable style="width: 180px;">
            <el-option label="农事管理" value="农事管理" />
            <el-option label="设备管理" value="设备管理" />
            <el-option label="田间管理" value="田间管理" />
            <el-option label="用户管理" value="用户管理" />
            <el-option label="用户填报与反馈" value="用户填报与反馈" />
          </el-select>
        </el-form-item>
        <el-form-item label="操作类型">
          <el-select v-model="searchForm.op_type" placeholder="请选择操作类型" clearable style="width: 180px;">
            <el-option label="增加" value="增加" />
            <el-option label="修改" value="修改" />
            <el-option label="删除" value="删除" />
          </el-select>
        </el-form-item>
        <el-form-item label="操作时间">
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
      <el-table-column prop="operator" label="用户名" width="120" align="center" />
      <el-table-column prop="op_type" label="操作类型" width="100" align="center">
        <template #default="scope">
          <el-tag :type="getTypeTag(scope.row.op_type)">
            {{ getTypeText(scope.row.op_type) }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="op_module" label="操作模块" width="120" align="center">
        <template #default="scope">
          {{ getModuleText(scope.row.op_module) }}
        </template>
      </el-table-column>
      <el-table-column prop="op_description" label="操作描述" min-width="400" align="center" show-overflow-tooltip />
      <el-table-column prop="ip_address" label="IP地址" width="140" align="center" />
      <el-table-column prop="op_time" label="操作时间" width="180" align="center" sortable />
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
import type { Ref } from '@vue/runtime-core'
import { Search, Refresh, Download } from '@element-plus/icons-vue'
import { getOperationLogs, exportOperationLogs } from '@/api/logs'
import type { OperationLog } from '@/api/logs'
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
  }
}

// 添加OldLogRecord接口
interface OldLogRecord {
  username: string
  type: string
  module: string
  description: string
  ip: string
  operateTime: string
  [key: string]: any
}

interface LogRecord {
  operator?: string // 操作员
  op_type?: string // 操作类型
  op_module?: string // 操作模块
  op_description?: string // 操作描述
  ip_address?: string // IP地址
  op_time?: string // 操作时间
  username?: string // 旧版本API的用户名字段
  type?: string // 旧版本API的类型字段
  module?: string // 旧版本API的模块字段
  description?: string // 旧版本API的描述字段
  ip?: string // 旧版本API的IP字段
  operateTime?: string // 旧版本API的操作时间字段
  [key: string]: any // 允许其他属性
}

// 搜索表单
const searchForm = reactive({
  username: '',         // 用户名，直接使用后端字段
  op_module: '',        // 操作模块，直接使用后端字段
  op_type: '',          // 操作类型，直接使用后端字段
  timeRange: [] as string[]
})

// 加载状态
const loading = ref(false)

// 分页相关
const currentPage = ref(1)
const pageSize = ref(10)
const total = ref(0)

// 日志列表数据
const logList = ref<LogRecord[]>([])

// 获取操作类型标签样式
const getTypeTag = (type: string) => {
  if (!type) return 'info'
  
  const tagMap: { [key: string]: string } = {
    // 中文操作类型
    '增加': 'success',
    '修改': 'warning',
    '删除': 'danger',
    // 英文操作类型 (兼容)
    'add': 'success',
    'update': 'warning',
    'delete': 'danger',
    'create': 'success',
    'modify': 'warning',
    'remove': 'danger',
    'insert': 'success',
    'edit': 'warning'
  }
  return tagMap[type] || 'info'
}

// 获取操作类型文本
const getTypeText = (type: string) => {
  if (!type) return '未知'
  
  // 中文类型直接显示
  if (['增加', '修改', '删除'].includes(type)) {
    return type
  }
  
  const textMap: { [key: string]: string } = {
    'add': '增加',
    'update': '修改',
    'delete': '删除',
    'create': '增加',
    'modify': '修改',
    'remove': '删除',
    'insert': '增加',
    'edit': '修改'
  }
  return textMap[type] || type
}

// 获取模块文本
const getModuleText = (module: string) => {
  if (!module) return '未知'
  
  // 中文模块名直接显示
  if (['农事管理', '设备管理', '田间管理', '用户管理', '用户填报与反馈'].includes(module)) {
    return module
  }
  
  const textMap: { [key: string]: string } = {
    // 农事管理相关
    'farming': '农事管理',
    'crop': '农事管理',
    'plant': '农事管理',
    'harvest': '农事管理',
    
    // 设备管理相关
    'device': '设备管理',
    'equipment': '设备管理',
    'sensor': '设备管理',
    
    // 田间管理相关
    'field': '田间管理',
    'land': '田间管理',
    'soil': '田间管理',
    'plot': '田间管理',
    
    // 人员管理相关
    'staff': '用户管理',
    'person': '用户管理',
    'personnel': '用户管理',
    'worker': '用户管理',
    
    // 用户管理
    'user': '用户管理',
    
    // 用户填报与反馈相关
    'feedback': '用户填报与反馈',
    'report': '用户填报与反馈',
    'survey': '用户填报与反馈',
    
    // 系统管理相关
    'admin': '系统管理',
    'settings': '设置管理',
    'log': '日志管理',
    'role': '角色管理',
    'permission': '权限管理'
  }
  return textMap[module] || module
}

// 获取日志列表
const getLogList = async () => {
  loading.value = true
  console.log('=========== 开始获取操作日志列表 ===========')
  
  try {
    // 处理时间范围
    let startTime, endTime;
    if (searchForm.timeRange && searchForm.timeRange.length === 2) {
      startTime = searchForm.timeRange[0]
      endTime = searchForm.timeRange[1]
    }
    
    // 构建API参数，确保使用正确的字段名称
    const params = {
      page: currentPage.value,
      page_size: pageSize.value,
      // 确保使用与后端匹配的参数名
      username: searchForm.username || undefined,    // 用户名
      op_module: searchForm.op_module || undefined,     // 操作模块，参数名与后端匹配
      op_type: searchForm.op_type || undefined,         // 操作类型
      start_time: startTime,
      end_time: endTime
    }
    console.log('请求参数:', JSON.stringify(params, null, 2))
    
    // 调用API获取数据
    console.log('======== 发送操作日志请求开始 ========')
    console.log('发送请求到: /logs/operation')
    try {
      // 记录时间戳，帮助定位请求
      const timestamp = new Date().toISOString();
      console.log(`[${timestamp}] 发送操作日志请求，参数:`, params);
      
      const response = await getOperationLogs(params)
      console.log(`[${timestamp}] 收到操作日志响应:`, response);
      console.log('======== 发送操作日志请求结束 ========')
    
      console.log('API响应数据类型:', typeof response)
      console.log('API响应数据结构:', Object.keys(response).join(', '))
      
      // 检查是否为200 OK响应
      if (response && typeof response === 'object') {
        console.log('响应状态:', (response as any).code || '无状态码', (response as any).message || '无状态消息')
      }
      
      // 检查并处理各种可能的数据格式
      let processedData = [];
      let totalItems = 0;
      
            // 情况1: 响应是带有data属性的对象（优先处理）
      if (response && typeof response === 'object' && 'data' in response && Array.isArray((response as any).data)) {
        console.log('使用标准data/total结构')
        processedData = (response as any).data;
        totalItems = (response as any).total || 0;
        console.log('从响应中获取总数:', totalItems);
      }
      // 情况2: 响应本身是数组
      else if (Array.isArray(response)) {
        console.log('直接使用数组响应数据')
        processedData = response;
        // 如果返回的数据等于页面大小，假设还有更多数据
        if (response.length === pageSize.value) {
          totalItems = currentPage.value * pageSize.value + 1; // 至少还有一条数据
        } else {
          totalItems = (currentPage.value - 1) * pageSize.value + response.length;
        }
        console.log('估算总记录数:', totalItems);
      }
      // 情况3: 响应是对象，寻找可能的数组属性
      else if (response && typeof response === 'object') {
        console.log('寻找可能的数组属性')
        for (const key in response) {
          console.log('寻找可能的数组属性')
          for (const key in response) {
            const value = (response as any)[key];
            if (Array.isArray(value)) {
              console.log(`找到数组属性: "${key}", 长度:`, value.length)
              // 检查数组的第一个元素是否有我们期望的字段
              if (value.length > 0) {
                const firstItem = value[0];
                console.log('第一条数据:', firstItem)
                
                // 检查是否包含我们期望的字段
                const hasExpectedFields = ['op_type', 'op_module', 'op_description', 'operator', 'ip_address', 'op_time'].some(
                  field => field in firstItem
                );
                
                if (hasExpectedFields) {
                  console.log('找到包含期望字段的数组')
                  processedData = value;
                  totalItems = value.length;
                  break;
                }
              } else {
                // 如果数组为空，也可以使用它
                console.log('数组为空，但可能是正确的数据结构')
                processedData = value;
                totalItems = 0;
              }
            }
          }
        }
      }
      
      // 3. 最终数据处理
      if (processedData.length > 0) {
        console.log('处理后的数据总量:', processedData.length)
        console.log('第一条数据示例:', processedData[0])
        
        // 检查字段名是否匹配模板
        const firstItem = processedData[0];
        console.log('检查字段是否匹配:')
        
        // 检查期望的字段并打印状态
        const expectedFields = ['operator', 'op_type', 'op_module', 'op_description', 'ip_address', 'op_time'];
        expectedFields.forEach(field => {
          console.log(`- ${field}: ${field in firstItem ? '存在' : '不存在'}${firstItem[field] ? `, 值: ${firstItem[field]}` : ''}`)
        });
        
        // 检查是否存在旧的字段名
        const oldFields = ['username', 'type', 'module', 'description', 'ip', 'operateTime'];
        oldFields.forEach(field => {
          console.log(`- ${field} (旧字段): ${field in firstItem ? '存在' : '不存在'}${firstItem[field] ? `, 值: ${firstItem[field]}` : ''}`)
        });
        
        // 如果表格使用的字段名与后端返回的不一致，进行字段映射
        if (!('operator' in firstItem) && 'username' in firstItem) {
          console.log('执行字段名映射，从旧字段名转换为新字段名')
          processedData = processedData.map(function(item) {
            return {
              operator: item.username,
              op_type: item.type,
              op_module: item.module,
              op_description: item.description,
              ip_address: item.ip,
              op_time: item.operateTime,
              ...item // 保留原始字段
            };
          });
        }
      } else {
        console.log('未能提取到有效数据')
      }
      
      // 最终更新数据
      logList.value = processedData;
      total.value = totalItems;
      
      console.log('最终表格数据:', logList.value)
      console.log('========== 操作日志列表获取完成 ==========')
      
    } catch (error: any) {
      console.error('获取操作日志列表失败:', error)
      if (error.response) {
        console.error('错误响应状态码:', error.response.status)
        console.error('错误响应内容:', error.response.data)
      } else if (error.request) {
        console.error('请求发送失败:', error.request)
      } else {
        console.error('请求配置错误:', error.message)
      }
      ElMessage.error('获取操作日志列表失败')
      
      // 显示空数据
      logList.value = []
      total.value = 0
    } finally {
      loading.value = false
    }
  } catch (error: any) {
    console.error('获取操作日志列表失败:', error)
    if (error.response) {
      console.error('错误响应状态码:', error.response.status)
      console.error('错误响应内容:', error.response.data)
    } else if (error.request) {
      console.error('请求发送失败:', error.request)
    } else {
      console.error('请求配置错误:', error.message)
    }
    ElMessage.error('获取操作日志列表失败')
    
    // 显示空数据
    logList.value = []
    total.value = 0
  }
}

// 搜索方法
const handleSearch = () => {
  currentPage.value = 1
  console.log('执行搜索，搜索条件:', searchForm)
  getLogList()
  ElMessage.success('搜索成功')
}

// 重置方法
const handleReset = () => {
  // 重置所有表单字段
  searchForm.username = ''
  searchForm.op_module = ''
  searchForm.op_type = ''
  searchForm.timeRange = []
  
  // 重置分页
  currentPage.value = 1
  
  console.log('重置搜索条件，执行查询')
  // 执行查询
  getLogList()
  ElMessage.success('已重置搜索条件')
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
    const params = {
      username: searchForm.username || undefined,
      op_module: searchForm.op_module || undefined,   // 操作模块参数名
      op_type: searchForm.op_type || undefined,       // 操作类型
      start_time: startTime,
      end_time: endTime
    }
    console.log('导出参数:', JSON.stringify(params, null, 2))
    
    const response = await exportOperationLogs(params)
    
    // 创建Blob对象并下载
    const blob = new Blob([response])
    const link = document.createElement('a')
    link.href = URL.createObjectURL(blob)
    link.download = `操作日志_${new Date().getTime()}.csv`
    link.click()
    URL.revokeObjectURL(link.href)
    
    ElMessage.success('导出成功')
  } catch (error) {
    console.error('导出操作日志失败', error)
    ElMessage.error('导出操作日志失败')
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
}

.empty-data {
  text-align: center;
  padding: 20px;
}

.empty-tip {
  color: #909399;
  margin: 10px 0;
}
</style> 