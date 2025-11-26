<template>
  <div class="user-container">
    <!-- 搜索区域 -->
    <div class="search-area">
      <el-form :inline="true" :model="searchForm">
        <el-form-item label="用户名">
          <el-input v-model="searchForm.username" placeholder="请输入用户名" clearable />
        </el-form-item>
        <el-form-item label="状态">
          <el-select 
            v-model="searchForm.status" 
            placeholder="请选择状态" 
            clearable
            style="width: 240px;"
          >
            <el-option label="正常" value="正常" />
            <el-option label="已禁用" value="停用" />
          </el-select>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="handleSearch">
            <el-icon><Search /></el-icon>查询
          </el-button>
          <el-button @click="handleReset">
            <el-icon><Refresh /></el-icon>重置
          </el-button>
        </el-form-item>
      </el-form>
    </div>

    <!-- 操作按钮区域 - 仅管理员可见 -->
    <div class="operation-area" v-if="isAdmin">
      <el-button type="primary" @click="handleAdd">
        <el-icon><Plus /></el-icon>新建用户
      </el-button>
      <el-button type="danger" :disabled="!selectedRows.length" @click="handleBatchDelete">
        <el-icon><Delete /></el-icon>批量删除
      </el-button>
    </div>

    <!-- 用户列表 -->
    <el-table
      :data="displayedUsers"
      border
      stripe
      v-loading="loading"
      @selection-change="handleSelectionChange"
      style="width: 100%"
    >
      <el-table-column type="selection" width="55" align="center" v-if="isAdmin" />
      <el-table-column type="index" label="序号" width="80" align="center" />
      <el-table-column prop="name" label="用户名" min-width="140" show-overflow-tooltip />
      <el-table-column prop="phone" label="手机号" min-width="150" align="center" />
      <el-table-column prop="role" label="角色" min-width="120" align="center">
        <template #default="scope">
          <el-tag :type="getRoleTag(scope.row.role || 'user')">
            {{ getRoleText(scope.row.role || 'user') }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="status" label="状态" min-width="120" align="center">
        <template #default="scope">
          <el-tag :type="getStatusTag(scope.row.status || 'normal')">
            {{ getStatusText(scope.row.status || 'normal') }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="registration_time" label="创建时间" min-width="180" align="center" sortable />
      <el-table-column prop="last_login" label="最后登录" min-width="180" align="center" />
      <el-table-column fixed="right" label="操作" width="297" align="center" v-if="isAdmin">
        <template #default="scope">
          <el-button link type="primary" @click="handleEdit(scope.row)">
            编辑
          </el-button>
          <el-button link type="success" @click="handleResetPassword(scope.row)">
            重置密码
          </el-button>
          <el-button 
            link 
            :type="scope.row.status === 'normal' ? 'warning' : 'success'"
            @click="handleToggleStatus(scope.row)"
          >
            {{ scope.row.status === 'normal' ? '禁用' : '启用' }}
          </el-button>
          <el-button link type="danger" @click="handleDelete(scope.row)">
            删除
          </el-button>
        </template>
      </el-table-column>
    </el-table>

    <!-- 分页 -->
    <div class="pagination-area">
      <el-pagination
        v-model:current-page="currentPage"
        v-model:page-size="pageSize"
        :page-sizes="[10, 20, 50, 100]"
        :total="total"
        layout="total, sizes, prev, pager, next, jumper"
        @size-change="handleSizeChange"
        @current-change="handleCurrentChange"
        :pager-count="7"
        prev-text="上一页"
        next-text="下一页"
      >
        <template #total>
          共 {{ total }} 条记录
        </template>
        <template #sizes>
          每页显示
          <el-select v-model="pageSize" style="width: 110px; margin: 0 8px;">
            <el-option
              v-for="item in [10, 20, 50, 100]"
              :key="item"
              :label="`${item}条`"
              :value="item"
            />
          </el-select>
          条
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

    <!-- 用户表单对话框 -->
    <el-dialog
      v-model="dialogVisible"
      :title="form.id ? '编辑用户' : '新建用户'"
      width="600px"
    >
      <el-form
        ref="formRef"
        :model="form"
        :rules="rules"
        label-width="100px"
        status-icon
      >
        <el-form-item label="用户名" prop="username">
          <el-input v-model="form.username" placeholder="请输入用户名" :disabled="!!form.id" />
        </el-form-item>
        <el-form-item label="手机号" prop="phone">
          <el-input v-model="form.phone" placeholder="请输入手机号" />
        </el-form-item>
        <el-form-item label="密码" prop="password" v-if="!form.id">
          <el-input v-model="form.password" type="password" placeholder="请输入密码（至少8位且包含数字）" show-password />
        </el-form-item>
        <el-form-item label="确认密码" prop="confirmPassword" v-if="!form.id">
          <el-input v-model="form.confirmPassword" type="password" placeholder="请确认密码" show-password />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleSave">确定</el-button>
      </template>
    </el-dialog>

    <!-- 重置密码对话框 -->
    <el-dialog
      v-model="passwordDialogVisible"
      title="重置密码"
      width="500px"
    >
      <el-form
        ref="passwordFormRef"
        :model="passwordForm"
        :rules="passwordRules"
        label-width="100px"
      >
        <el-form-item label="用户名">
          <el-input v-model="passwordForm.username" disabled />
        </el-form-item>
        <el-form-item label="新密码" prop="newPassword">
          <el-input
            v-model="passwordForm.newPassword"
            type="password"
            placeholder="请输入新密码（至少8位且包含数字）"
            show-password
          />
        </el-form-item>
        <el-form-item label="确认密码" prop="confirmPassword">
          <el-input
            v-model="passwordForm.confirmPassword"
            type="password"
            placeholder="请确认新密码"
            show-password
          />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="passwordDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleSavePassword">确定</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from '@vue/runtime-core'
import { ElMessage, ElMessageBox } from 'element-plus'
import {
  Search,
  Refresh,
  Plus,
  Delete,
  Edit,
  Lock,
  Key
} from '@element-plus/icons-vue'
import { useUserStore } from '@/stores/user'
import {
  getUserList,
  createUser,
  updateUser,
  deleteUser,
  batchDeleteUsers,
  updateUserStatus,
  resetPassword,
  updateUserProfile,
  type UserInfo,
  type UserListParams
} from '@/api/user'

// 搜索表单
const searchForm = reactive({
  username: '',
  status: ''
} as UserListParams)

// 加载状态
const loading = ref(false)

// 用户数据
const users = ref([] as UserInfo[])

// 分页相关
const currentPage = ref(1)
const pageSize = ref(10)
const total = ref(0)

// 当前页显示的用户数据
const displayedUsers = computed(() => {
  return users.value
})

// 选中的行
const selectedRows = ref([] as UserInfo[])

// 表单相关
const dialogVisible = ref(false)
const formRef = ref()
const form = reactive({
  id: '',
  username: '',
  role: 'user' as 'admin' | 'user',
  phone: '',
  status: '正常' as '正常' | '停用',
  password: '',
  confirmPassword: ''
})

// 添加验证用户名是否重复的方法
const isUsernameDuplicate = async (username: string, currentId?: number | string) => {
  try {
    // 使用API搜索该用户名的用户
    const result = await getUserList({ username })
    
    // 处理可能的不同响应格式
    let userList: UserInfo[] = []
    if (Array.isArray(result)) {
      userList = result
    } else if (result && 'data' in result && Array.isArray(result.data)) {
      userList = result.data
    } else if (result && 'list' in result && Array.isArray(result.list)) {
      userList = result.list
    } else {
      console.warn('用户列表返回格式不符合预期:', result)
      return false // 如果无法解析，返回假设用户名不重复
    }
    
    if (userList.length === 0) return false
    
    // 如果是编辑状态，排除当前用户
    if (currentId) {
      return userList.some((user: UserInfo) => user.username === username && user.id !== currentId)
    }
    return userList.length > 0
  } catch (error) {
    console.error('检查用户名重复失败:', error)
    return false // 发生错误时返回假设用户名不重复
  }
}

// 表单验证规则
const rules = {
  username: [
    { required: true, message: '请输入用户名', trigger: 'blur' },
    { min: 3, message: '用户名长度不能小于3位', trigger: 'blur' },
    { 
      validator: async (rule: any, value: string, callback: any) => {
        if (!value) {
          callback()
          return
        }
        try {
          const duplicate = await isUsernameDuplicate(value, form.id)
          if (duplicate) {
            callback(new Error('用户名已存在'))
          } else {
            callback()
          }
        } catch (error) {
          callback(new Error('验证用户名失败，请重试'))
        }
      },
      trigger: 'blur'
    }
  ],
  phone: [
    { pattern: /^1[3-9]\d{9}$/, message: '请输入正确的手机号', trigger: 'blur' }
  ],
  password: [
    { required: true, message: '请输入密码', trigger: 'blur' },
    { min: 8, message: '密码长度不能小于8位', trigger: 'blur' },
    {
      validator: (rule: any, value: string, callback: any) => {
        if (!value) {
          callback()
          return
        }
        // 检查密码是否包含数字
        if (!/\d/.test(value)) {
          callback(new Error('密码必须包含至少一个数字'))
        } else {
          callback()
        }
      },
      trigger: 'blur'
    }
  ],
  confirmPassword: [
    { required: true, message: '请确认密码', trigger: 'blur' },
    {
      validator: (rule: any, value: string, callback: any) => {
        if (value !== form.password) {
          callback(new Error('两次输入的密码不一致'))
        } else {
          callback()
        }
      },
      trigger: 'blur'
    }
  ]
}

// 处理表格选择
const handleSelectionChange = (rows: UserInfo[]) => {
  selectedRows.value = rows
}

// 加载用户数据方法
const loadData = async () => {
  try {
    loading.value = true
    // 构建查询参数
    const params: UserListParams = {
      username: searchForm.username || undefined,
      status: searchForm.status || undefined,
      page: currentPage.value,
      page_size: pageSize.value
    }
    
    // 调用API获取用户列表
    const result = await getUserList(params)
    console.log('加载到的用户数据:', result)
    
    // 确保数据是数组格式
    if (Array.isArray(result)) {
      users.value = result
      total.value = result.length
    } else if (result && 'data' in result && Array.isArray(result.data)) {
      users.value = result.data
      total.value = result.data.length
    } else if (result && 'list' in result && Array.isArray(result.list)) {
    users.value = result.list
      total.value = result.total || result.list.length
    } else {
      users.value = []
      total.value = 0
      console.warn('后端返回的用户数据格式不符合预期:', result)
    }
    
    loading.value = false
  } catch (error) {
    console.error('加载用户数据失败:', error)
    ElMessage.error('加载用户数据失败，请重试')
    loading.value = false
  }
}

// 搜索方法
const handleSearch = () => {
  currentPage.value = 1
  loadData()
  
  // 显示搜索结果提示
  if (hasSearchConditions()) {
    ElMessage.success('搜索完成')
  }
}

// 重置搜索
const handleReset = () => {
  searchForm.username = ''
  searchForm.status = ''
  currentPage.value = 1
  loadData()
}

// 检查是否有搜索条件
const hasSearchConditions = () => {
  return searchForm.username || searchForm.status
}

// 新建用户
const handleAdd = () => {
  form.id = ''
  form.username = ''
  form.role = 'user'
  form.phone = ''
  form.status = '正常'
  form.password = ''
  form.confirmPassword = ''
  dialogVisible.value = true
}

// 编辑用户
const handleEdit = (row: UserInfo) => {
  form.id = row.id
  form.username = row.username || row.name
  form.role = row.role
  form.phone = row.phone
  // 将英文状态转为中文
  form.status = (row.status === 'normal' ? '正常' : (row.status === 'disabled' ? '停用' : row.status)) as '正常' | '停用'
  form.password = ''
  form.confirmPassword = ''
  dialogVisible.value = true
}

// 保存用户
const handleSave = () => {
  formRef.value.validate(async (valid: boolean) => {
    if (valid) {
      try {
        loading.value = true
        
        const userData = {
          name: form.username, // 使用username作为name值
          phone: form.phone,
          email: 'default@example.com',
          password: form.password,
          status: form.status, // 直接使用中文状态值
          role: form.role
        }
        
        // 获取操作人信息
        const operator = userStore.userInfo?.name || '未知';
        
        if (form.id) {
          // 编辑模式
          await updateUser(form.id, userData, operator)
          ElMessage.success('用户更新成功')
        } else {
          // 创建模式
          if (!form.password) {
            ElMessage.warning('请输入密码')
            loading.value = false
            return
          }
          await createUser(userData, operator)
          ElMessage.success('用户创建成功')
        }
        
        dialogVisible.value = false
        loadData()
      } catch (error: any) {
        console.error('保存用户失败:', error)
        
        // 处理具体的错误情况
        let errorMessage = '操作失败，请重试'
        
        if (error.response) {
          const { status, data } = error.response
          
          if (status === 402) {
            // 密码验证失败
            if (data?.detail) {
              errorMessage = data.detail
            } else if (data?.message) {
              errorMessage = data.message
            } else {
              errorMessage = '密码格式不符合要求，密码必须至少8个字符并包含数字'
            }
          } else if (status === 400) {
            // 请求参数错误
            errorMessage = data?.detail || data?.message || '请求参数错误'
          } else if (status === 409) {
            // 用户已存在
            errorMessage = data?.detail || data?.message || '用户名已存在'
          } else if (status === 500) {
            // 服务器错误
            errorMessage = '服务器错误，请稍后重试'
          } else {
            // 其他错误
            errorMessage = data?.detail || data?.message || `操作失败（错误码：${status}）`
          }
        } else if (error.message) {
          errorMessage = error.message
        }
        
        ElMessage.error(errorMessage)
      } finally {
        loading.value = false
      }
    }
  })
}

// 删除用户
const handleDelete = (row: UserInfo) => {
  ElMessageBox.confirm(
    `确定要删除用户 ${row.name || row.username} 吗？`,
    '提示',
    {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    }
  ).then(async () => {
    try {
      loading.value = true
      // 获取操作人信息
      const operator = userStore.userInfo?.name || '未知';
      await deleteUser(row.id, operator)
      ElMessage.success('删除成功')
      await loadData()
    } catch (error: any) {
      console.error('删除用户失败:', error)
      ElMessage.error(error.response?.data?.message || '删除失败，请重试')
    } finally {
      loading.value = false
    }
  }).catch(() => {
    // 用户取消操作
  })
}

// 批量删除用户
const handleBatchDelete = () => {
  if (selectedRows.value.length === 0) {
    ElMessage.warning('请选择要删除的用户')
    return
  }
  
  ElMessageBox.confirm(
    `确定要删除选中的 ${selectedRows.value.length} 个用户吗？`,
    '提示',
    {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    }
  ).then(async () => {
    try {
      loading.value = true
      // 获取操作人信息
      const operator = userStore.userInfo?.name || '未知';
      const ids = selectedRows.value.map((user: UserInfo) => user.id)
      await batchDeleteUsers(ids, operator)
      ElMessage.success('批量删除成功')
      selectedRows.value = []
      await loadData()
    } catch (error: any) {
      console.error('批量删除用户失败:', error)
      ElMessage.error(error.response?.data?.message || '批量删除失败，请重试')
    } finally {
      loading.value = false
    }
  }).catch(() => {
    // 用户取消操作
  })
}

// 切换用户状态
const handleToggleStatus = (row: UserInfo) => {
  // 检查状态值可能是中文或英文
  const isNormal = row.status === 'normal' || row.status === '正常'
  const newStatus = isNormal ? 'disabled' : 'normal'
  const newStatusText = isNormal ? '停用' : '正常'
  
  ElMessageBox.confirm(
    `确定要${isNormal ? '禁用' : '启用'}用户 ${row.username || row.name} 吗？`,
    '提示',
    {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    }
  ).then(async () => {
    try {
      loading.value = true
      // 获取操作人信息
      const operator = userStore.userInfo?.name || '未知';
      // 发送状态更新请求，使用英文状态值
      await updateUserStatus(row.id, newStatus, operator)
      ElMessage.success(`用户${isNormal ? '禁用' : '启用'}成功`)
      await loadData()
    } catch (error: any) {
      console.error('更新用户状态失败:', error)
      ElMessage.error(error.response?.data?.message || '操作失败，请重试')
    } finally {
      loading.value = false
    }
  }).catch(() => {
    // 用户取消操作
  })
}

// 添加重置密码相关的数据
const passwordDialogVisible = ref(false)
const passwordForm = reactive({
  userId: '',
  username: '',
  newPassword: '',
  confirmPassword: ''
})
const passwordFormRef = ref()

// 添加密码表单验证规则
const passwordRules = {
  newPassword: [
    { required: true, message: '请输入新密码', trigger: 'blur' },
    { min: 8, message: '密码长度不能小于8位', trigger: 'blur' },
    {
      validator: (rule: any, value: string, callback: any) => {
        if (!value) {
          callback()
          return
        }
        // 检查密码是否包含数字
        if (!/\d/.test(value)) {
          callback(new Error('密码必须包含至少一个数字'))
        } else {
          callback()
        }
      },
      trigger: 'blur'
    }
  ],
  confirmPassword: [
    { required: true, message: '请确认新密码', trigger: 'blur' },
    {
      validator: (rule: any, value: string, callback: any) => {
        if (value !== passwordForm.newPassword) {
          callback(new Error('两次输入的密码不一致'))
        } else {
          callback()
        }
      },
      trigger: 'blur'
    }
  ]
}

// 修改重置密码方法
const handleResetPassword = (row: UserInfo) => {
  passwordForm.userId = row.id
  passwordForm.username = row.name || row.username
  passwordForm.newPassword = ''
  passwordForm.confirmPassword = ''
  passwordDialogVisible.value = true
}

// 添加保存密码方法
const handleSavePassword = () => {
  passwordFormRef.value.validate(async (valid: boolean) => {
    if (valid) {
      try {
        loading.value = true
        // 获取操作人信息
        const operator = userStore.userInfo?.name || '未知';
        const response = await resetPassword({
          userId: passwordForm.userId,
          newPassword: passwordForm.newPassword,
          confirmPassword: passwordForm.confirmPassword
        }, operator)
        ElMessage.success(response.message || '密码修改成功')
        passwordDialogVisible.value = false
      } catch (error: any) {
        console.error('重置密码失败:', error)
        
        // 处理具体的错误情况
        let errorMessage = '密码修改失败，请重试'
        
        if (error.response) {
          const { status, data } = error.response
          
          if (status === 402) {
            // 密码验证失败
            if (data?.detail) {
              errorMessage = data.detail
            } else if (data?.message) {
              errorMessage = data.message
            } else {
              errorMessage = '密码格式不符合要求，密码必须至少8个字符并包含数字'
            }
          } else if (status === 400) {
            // 请求参数错误
            errorMessage = data?.detail || data?.message || '请求参数错误'
          } else if (status === 404) {
            // 用户不存在
            errorMessage = '用户不存在'
          } else if (status === 500) {
            // 服务器错误
            errorMessage = '服务器错误，请稍后重试'
          } else {
            // 其他错误
            errorMessage = data?.detail || data?.message || `操作失败（错误码：${status}）`
          }
        } else if (error.message) {
          errorMessage = error.message
        }
        
        ElMessage.error(errorMessage)
      } finally {
        loading.value = false
      }
    }
  })
}

// 分页方法
const handleSizeChange = (val: number) => {
  pageSize.value = val
  currentPage.value = 1
  loadData()
}

const handleCurrentChange = (val: number) => {
  currentPage.value = val
  loadData()
}

// 角色标签和文本
const getRoleTag = (role: string) => {
  if (role === 'admin') return 'danger'
  return 'success'
}

const getRoleText = (role: string) => {
  if (role === 'admin') return '管理人员'
  return '普通用户'
}

// 状态标签和文本
const getStatusTag = (status: string) => {
  if (status === 'normal' || status === '正常') return 'success'
  return 'warning'
}

const getStatusText = (status: string) => {
  if (status === 'normal' || status === '正常') return '正常'
  return '已禁用'
}

// 修改用户角色判断
const userStore = useUserStore()
const isAdmin = computed(() => userStore.isAdmin())

onMounted(() => {
  // 初始加载数据
  loadData()
})
</script>

<style scoped>
.user-container {
  padding: 20px;
}

.search-area {
  background: #fff;
  padding: 20px;
  border-radius: 8px;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.05);
  margin-bottom: 20px;
}

.operation-area {
  margin-bottom: 20px;
  display: flex;
  gap: 10px;
}

/* 表格样式 */
:deep(.el-table) {
  border-radius: 8px;
  overflow: hidden;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.05);
}

:deep(.el-table__header-wrapper) {
  background-color: #f8f9fa;
}

:deep(.el-table__header) th {
  background-color: #f8f9fa;
  color: #606266;
  font-weight: bold;
  height: 50px;
}

:deep(.el-table__row) {
  height: 50px;
}

:deep(.el-table__row:hover) td {
  background-color: #f0f9eb !important;
}

/* 分页样式 */
.pagination-area {
  margin-top: 20px;
  background: #fff;
  padding: 16px;
  border-radius: 8px;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.05);
}

:deep(.el-pagination) {
  justify-content: flex-end;
  font-weight: normal;
  font-size: 14px;
  color: #606266;
}

:deep(.el-pagination .el-select .el-input) {
  margin: 0;
}

:deep(.el-pagination button:not(:disabled)) {
  color: #606266;
  font-weight: normal;
}

:deep(.el-pagination .el-pager li) {
  font-weight: normal;
}

:deep(.el-select-dropdown__item) {
  padding: 0 20px;
  height: 34px;
  line-height: 34px;
}

:deep(.el-select-dropdown__item.selected) {
  color: #00855a;
  font-weight: bold;
}

:deep(.el-select-dropdown__item:hover) {
  background-color: #f0f9eb;
}

/* 标签样式 */
:deep(.el-tag) {
  border-radius: 12px;
  padding: 0 12px;
}

/* 按钮样式 */
:deep(.el-button--link) {
  padding: 6px 8px;
  border-radius: 4px;
  transition: all 0.3s;
}

:deep(.el-button--link:hover) {
  background: rgba(0, 133, 90, 0.1);
  transform: translateY(-1px);
}

/* 对话框样式 */
:deep(.el-dialog) {
  border-radius: 8px;
  overflow: hidden;
}

:deep(.el-dialog__header) {
  padding: 15px 20px;
  margin: 0;
}

:deep(.el-dialog__title) {
  font-size: 18px;
  font-weight: 500;
  color: #333;
}

:deep(.el-dialog__headerbtn) {
  top: 15px;
  right: 20px;
}

:deep(.el-dialog__body) {
  padding-top: 15px;
}

:deep(.el-dialog__footer) {
  padding: 10px 20px 20px;
}

/* 表单样式 */
:deep(.el-form-item__label) {
  font-weight: normal;
  color: #606266;
}

:deep(.el-input__wrapper),
:deep(.el-select__wrapper) {
  box-shadow: 0 0 0 1px #dcdfe6 inset;
}

:deep(.el-input.is-disabled .el-input__wrapper) {
  background-color: #f5f7fa;
}

:deep(.el-form-item.is-error .el-input__wrapper) {
  box-shadow: 0 0 0 1px #f56c6c inset;
}

:deep(.el-form-item.is-error .el-input__wrapper:hover) {
  box-shadow: 0 0 0 1px #f56c6c inset;
}

:deep(.el-input__wrapper.is-focus) {
  box-shadow: 0 0 0 1px #00855a inset !important;
}

/* 添加下拉框样式 */
:deep(.el-select .el-input__wrapper) {
  box-shadow: 0 0 0 1px #dcdfe6 inset;
}

:deep(.el-select .el-input__wrapper:hover) {
  box-shadow: 0 0 0 1px #00855a inset;
}

:deep(.el-select .el-input__wrapper.is-focus) {
  box-shadow: 0 0 0 1px #00855a inset !important;
}

/* 优化下拉选项样式 */
:deep(.el-select-dropdown__item) {
  padding: 0 20px;
  height: 34px;
  line-height: 34px;
}

:deep(.el-select-dropdown__item.selected) {
  color: #00855a;
  font-weight: bold;
}

:deep(.el-select-dropdown__item:hover) {
  background-color: #f0f9eb;
}
</style> 