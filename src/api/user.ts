import http from './http'

/**
 * 用户登录参数接口
 */
export interface LoginParams {
  phone: string
  password: string
  identity: 'user' | 'admin'
  captchaId: string
  captchaCode: string
}

/**
 * 用户信息接口
 */
export interface UserInfo {
  id: number | string
  username: string
  name: string
  role: string
  phone: string
  email: string
  status: 'normal' | 'disabled' | '正常' | '停用'
  createTime: string
  lastLoginTime?: string
  lastLoginIp?: string
}

/**
 * 角色信息接口
 */
export interface Role {
  role_id: string | number
  name: string
  description?: string
  created_time: string
  update_time?: string
}

/**
 * 登录响应接口
 */
export interface LoginResponse {
  access_token: string
  token_type: 'bearer'
  expires_in: number
  userInfo: UserInfo
}

/**
 * 验证码响应接口
 */
export interface CaptchaResponse {
  captchaId: string
  captchaImage: string
}

/**
 * 验证验证码参数接口
 * 注释：不再单独验证验证码，直接在登录时提交
 * 保留作为参考
 */
export interface VerifyCaptchaParams {
  captchaId: string
  captchaCode: string
}

/**
 * 用户列表查询参数
 */
export interface UserListParams {
  username?: string
  role?: string
  status?: string
  page?: number
  page_size?: number
  identity?: 'user' | 'admin'
}

/**
 * 用户列表响应
 */
export interface UserListResponse {
  total: number
  list: UserInfo[]
}

/**
 * 用户登录
 */
export function login(data: LoginParams) {
  return http.post<LoginResponse>('/auth/login', data)
}

/**
 * 用户登出
 */
export function logout() {
  return http.post<{ message: string }>('/user/logout')
}

/**
 * 获取当前用户信息
 */
export function getUserInfo() {
  return http.get<UserInfo>('/user/info')
}

/**
 * 获取验证码
 */
export function getCaptcha() {
  return http.get<CaptchaResponse>('/auth/captcha')
}

/**
 * 验证验证码
 */
export function verifyCaptcha(captchaId: string, captchaCode: string) {
  return http.post<{ success: boolean, message: string }>('/auth/verify-captcha', {
    captchaId,
    captchaCode
  })
}

/**
 * 修改密码
 */
export function changePassword(data: {
  oldPassword: string
  newPassword: string
  confirmPassword: string
}) {
  return http.put<{ message: string }>('/user/password', data)
}

/**
 * 重置密码
 */
export function resetPassword(data: {
  userId: string | number
  newPassword: string
  confirmPassword: string
}, operator: string) {
  return http.post<{ message: string }>('/user/reset-password', data, {
    params: { operator }
  })
}

/**
 * 修改用户信息
 */
export function updateUserProfile(data: {
  name?: string
  email?: string
}) {
  return http.put<{ message: string }>('/user/update', data)
}

/**
 * 获取记住密码信息
 */
export function getRememberedInfo(type: 'admin' | 'user') {
  const storageKey = `login_credentials_${type}`
  const rememberInfo = localStorage.getItem(storageKey)
  if (rememberInfo) {
    try {
      return JSON.parse(rememberInfo)
    } catch (error) {
      console.error('解析记住密码信息失败:', error)
      return null
    }
  }
  return null
}

/**
 * 保存记住密码信息
 */
export function saveRememberedInfo(type: 'admin' | 'user', data: { username: string; password: string }) {
  const storageKey = `login_credentials_${type}`
  try {
    localStorage.setItem(storageKey, JSON.stringify(data))
    return true
  } catch (error) {
    console.error('保存记住密码信息失败:', error)
    return false
  }
}

/**
 * 清除记住密码信息
 */
export function clearRememberedInfo(type: 'admin' | 'user') {
  const storageKey = `login_credentials_${type}`
  try {
    localStorage.removeItem(storageKey)
    return true
  } catch (error) {
    console.error('清除记住密码信息失败:', error)
    return false
  }
}

/**
 * 检查登录状态
 */
export function checkLoginStatus() {
  return http.get<{ isLoggedIn: boolean; userInfo?: UserInfo }>('/auth/check')
}

/**
 * 刷新访问令牌
 */
export function refreshToken() {
  return http.post<{
    access_token: string
    token_type: 'bearer'
    expires_in: number
  }>('/auth/refresh-token')
}

/**
 * 获取用户列表
 */
export function getUserList(params: UserListParams) {
  return http.get<UserListResponse>('/users', params)
}

/**
 * 获取用户详情
 */
export function getUserDetail(userId: string | number) {
  return http.get<UserInfo>(`/users/${userId}`)
}

/**
 * 创建用户
 */
export function createUser(data: {
  name: string
  phone: string
  email: string
  password: string
}, operator: string) {
  return http.post<UserInfo>('/users', data, {
    params: { operator }
  })
}

/**
 * 更新用户信息
 */
export function updateUser(userId: string | number, data: {
  name?: string
  phone?: string
  email?: string
  password?: string
  status?: 'normal' | 'disabled' | '正常' | '停用'
}, operator: string) {
  return http.put<UserInfo>(`/users/${userId}`, data, {
    params: { operator }
  })
}

/**
 * 删除用户
 */
export function deleteUser(userId: string | number, operator: string) {
  return http.delete<{ message: string }>(`/users/${userId}`, undefined, {
    params: { operator }
  })
}

/**
 * 更新用户状态
 */
export function updateUserStatus(userId: string | number, status: 'normal' | 'disabled' | '正常' | '停用', operator: string) {
  return http.put<{ message: string }>(`/users/${userId}/status`, undefined, {
    params: { status, operator }
  })
}

/**
 * 批量分配角色
 */
export function batchAssignRoles(userIds: (string | number)[], roleId: string | number) {
  return http.post<{ message: string }>('/users/batch-assign-roles', { userIds, roleId })
}

/**
 * 批量更新用户状态
 */
export function batchUpdateUserStatus(ids: (string | number)[], status: 'normal' | 'disabled' | '正常' | '停用') {
  return http.put<{ message: string }>('/users/batch-status', { ids, status })
}

/**
 * 批量删除用户
 */
export function batchDeleteUsers(ids: (string | number)[], operator: string) {
  return http.post<{ message: string }>('/users/batch', ids, {
    params: { operator }
  })
}

/**
 * 获取角色列表
 */
export function getRoleList() {
  return http.get<Role[]>('/roles')
}

/**
 * 获取角色详情
 */
export function getRoleDetail(roleId: string | number) {
  return http.get<Role>(`/roles/${roleId}`)
}

/**
 * 创建角色
 */
export function createRole(data: {
  name: string
  description?: string
}) {
  return http.post<Role>('/roles', data)
}

/**
 * 更新角色
 */
export function updateRole(roleId: string | number, data: {
  name?: string
  description?: string
}) {
  return http.put<Role>(`/roles/${roleId}`, data)
}

/**
 * 删除角色
 */
export function deleteRole(roleId: string | number) {
  return http.delete<{ message: string }>(`/roles/${roleId}`)
}

/**
 * 分配角色给用户
 */
export function assignRoleToUser(userId: string | number, roleId: string | number) {
  return http.post<{
    user_id: number | string,
    role_id: number | string,
    update_time: string
  }>(`/users/${userId}/roles`, { role_id: roleId })
}

/**
 * 移除用户的角色
 */
export function removeRoleFromUser(userId: string | number, roleId: string | number) {
  return http.delete<{ message: string }>(`/users/${userId}/roles/${roleId}`)
} 