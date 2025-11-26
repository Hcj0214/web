import http from './http'

/**
 * 农事任务接口定义
 */
export interface FarmingTask {
  fm_id: number | string        // 农事任务ID
  orchard_name: string          // 园区名称
  plot_name: string             // 地块名称
  location: string              // 地块位置
  task_type: string             // 任务类型：灌溉、施肥、修剪等
  task_name: string             // 任务名称
  executor: string              // 执行人员
  worker_id: string             // 执行人员ID
  execution_time: string        // 执行时间
  task_statuses: string         // 任务状态
  remark?: string               // 备注信息
  created_time: string          // 创建时间
  updated_time: string          // 更新时间
  images?: string[]             // 任务相关图片
  detailed_description?: string // 详细描述 - 服务器返回的字段
}

/**
 * 创建农事任务参数接口
 */
export interface CreateFarmingTaskParams {
  orchard_id: string | number    // 园区ID
  orchard_name: string          // 园区名称
  plot_name: string             // 地块名称
  location: string              // 地块位置
  task_type: string             // 任务类型
  task_name: string             // 任务名称
  executor: string              // 执行人员
  worker_id: string             // 执行人员ID
  execution_time: string        // 执行时间
  task_statuses: string         // 任务状态
  remark?: string               // 备注信息
  detailed_description: string  // 详细描述 - 服务器要求的字段
  phone: string                 // 操作用户手机号
}

/**
 * 更新农事任务参数接口
 */
export interface UpdateFarmingTaskParams {
  orchard_id?: string | number   // 园区ID
  orchard_name?: string         // 园区名称
  plot_name?: string            // 地块名称
  location?: string             // 地块位置
  task_type?: string            // 任务类型
  task_name?: string            // 任务名称
  executor?: string             // 执行人员
  worker_id?: string            // 执行人员ID
  execution_time?: string       // 执行时间
  task_statuses?: string        // 任务状态
  remark?: string               // 备注信息
  detailed_description?: string // 详细描述 - 服务器要求的字段
}

/**
 * 园区信息接口定义
 */
export interface Area {
  id: string
  name: string
  tasks: FarmingTask[]
}

/**
 * 工作人员信息接口定义
 */
export interface Worker {
  id: string
  name: string
}

/**
 * 获取农事任务列表
 * @param params 查询参数
 * @param params.page 页码，默认为1
 * @param params.page_size 每页数量，默认为10
 * @param params.orchard_id 园区ID，用于筛选任务
 * @param params.orchard_name 园区名称，用于筛选任务
 * @param params.location 地块位置，用于筛选任务
 * @param params.task_type 任务类型，用于筛选任务
 * @param params.worker_id 执行人员ID，用于筛选任务
 * @param params.start_date 开始日期，格式为yyyy-MM-ddTHH:mm:ss
 * @param params.end_date 结束日期，格式为yyyy-MM-ddTHH:mm:ss
 */
export function getFarmingTasks(params?: {
  page?: number
  page_size?: number
  orchard_id?: string | number
  orchard_name?: string
  location?: string
  task_type?: string
  worker_id?: string
  start_date?: string
  end_date?: string
}) {
  return http.get<{
    total: number
    list: FarmingTask[]
  }>('/farming/tasks', params)
}

/**
 * 获取农事任务详情
 * @param id 农事任务ID
 */
export function getFarmingTaskDetail(id: string | number) {
  return http.get<FarmingTask>(`/farming/tasks/${id}`)
}

/**
 * 创建农事任务
 * @param data 任务数据
 * @param operator 操作人
 */
export function createFarmingTask(data: CreateFarmingTaskParams, operator: string) {
  return http.post<FarmingTask>('/farming/tasks', data, {
    params: { operator }
  })
}

/**
 * 更新农事任务
 * @param id 农事任务ID
 * @param data 更新的任务数据
 * @param operator 操作人
 * @param phone 操作用户手机号
 */
export function updateFarmingTask(id: string | number, data: UpdateFarmingTaskParams, operator: string, phone: string) {
  return http.put<FarmingTask>(`/farming/tasks/${id}`, data, {
    params: { operator, phone }
  })
}

/**
 * 删除农事任务
 * @param id 农事任务ID
 * @param operator 操作人
 * @param phone 操作用户手机号
 */
export function deleteFarmingTask(id: string | number, operator: string, phone: string) {
  return http.delete<{ message: string }>(`/farming/tasks/${id}`, undefined, {
    params: { operator, phone }
  })
}

/**
 * 批量删除农事任务
 * @param ids 要删除的农事任务ID列表
 * @param operator 操作人
 * @param phone 操作用户手机号
 */
export function batchDeleteFarmingTasks(ids: (string | number)[], operator: string, phone: string) {
  // 确保ids是一个数组
  const requestData = {
    ids: Array.isArray(ids) ? ids : [ids],
    phone
  };
  console.log('批量删除请求数据:', requestData);
  return http.post<{ message: string }>('/farming/tasks/batch-delete', requestData, {
    params: { operator } // operator作为查询参数
  })
}

/**
 * 批量删除反馈
 * 正确调用示例：batchDeleteFeedback([1,2,3], '13812341234', 'maokexin')
 */
export const batchDeleteFeedback = (ids: number[], phone: string, operator: string) => {
  // 如果 phone 或 operator 是对象，自动解包，防止嵌套
  if (typeof phone === 'object' && phone !== null) {
    operator = phone.operator;
    phone = phone.phone;
  }
  return http.post('/feedback/batch', ids, {
    params: { phone, operator },
    headers: { 'Content-Type': 'application/json' }
  });
}

/**
 * 获取园区列表
 */
export function getAreas() {
  return http.get<{
    total: number,
    list: Area[]
  }>('/areas')
}

/**
 * 获取执行人员列表
 * 从农事任务列表中提取唯一的执行人员
 */
export function getWorkersFromTasks() {
  // 使用已有的农事任务API，只获取一页较大数量的数据
  return http.get<{
    total: number,
    list: FarmingTask[]
  }>('/farming/tasks', { page: 1, page_size: 100 })
    .then(response => {
      if (response && typeof response === 'object' && 'list' in response && Array.isArray(response.list)) {
        console.log('getWorkersFromTasks 原始任务数据:', response.list);
        // 提取任务中的worker_id和executor，组成唯一的执行人员列表
        const workerMap = new Map<string, Worker>();
        
        response.list.forEach(task => {
          // 添加调试信息
          console.log('提取执行人员数据，任务:', task);
          
          // 即使worker_id为空，也使用executor作为备用标识
          const workerId = task.worker_id || String(task.executor) || String(Math.random());
          const workerName = task.executor || '未命名执行人员';
          
          if (workerId) {
            workerMap.set(workerId, {
              id: workerId,
              name: workerName
            });
          }
        });
        
        // 转换为数组并添加调试信息
        const workers = Array.from(workerMap.values());
        console.log('提取出的执行人员列表:', workers);
        return workers;
      }
      
      console.warn('无法从任务数据中提取执行人员');
      return [];
    })
    .catch(error => {
      console.error('获取执行人员失败:', error);
      return [];
    });
}

/**
 * 获取任务类型列表
 * 从农事任务列表中提取唯一的任务类型
 */
export function getTaskTypesFromTasks() {
  // 使用已有的农事任务API，只获取一页较大数量的数据
  return http.get<{
    total: number,
    list: FarmingTask[]
  }>('/farming/tasks', { page: 1, page_size: 100 })
    .then(response => {
      if (response && typeof response === 'object' && 'list' in response && Array.isArray(response.list)) {
        console.log('getTaskTypesFromTasks 原始任务数据:', response.list);
        // 提取任务中的task_type，组成唯一的任务类型列表
        const taskTypes = new Set<string>();
        
        response.list.forEach(task => {
          if (task.task_type) {
            taskTypes.add(task.task_type);
          }
        });
        
        const taskTypeArray = Array.from(taskTypes);
        console.log('提取出的任务类型列表:', taskTypeArray);
        
        // 如果没有提取到任何任务类型，返回默认的任务类型列表
        if (taskTypeArray.length === 0) {
          const defaultTaskTypes = ['灌溉', '施肥', '修剪', '病虫害防治', '采收'];
          console.warn('没有从任务中找到任务类型，使用默认类型:', defaultTaskTypes);
          return defaultTaskTypes;
        }
        
        return taskTypeArray;
      }
      
      console.warn('无法从任务数据中提取任务类型');
      return ['灌溉', '施肥', '修剪', '病虫害防治', '采收']; // 返回默认类型
    })
    .catch(error => {
      console.error('获取任务类型失败:', error);
      return ['灌溉', '施肥', '修剪', '病虫害防治', '采收']; // 错误时也返回默认类型
    });
}

/**
 * 上传任务图片
 * @param file 文件对象
 * @param fm_id 农事任务ID
 * @param storage_type 存储类型，默认为local
 */
export function uploadTaskImage(file: File, fm_id: string | number) {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('type', 'farmManagement');
  formData.append('id', String(fm_id));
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
 * 获取农事任务统计信息
 */
export function getFarmingStats() {
  return http.get<{
    total_count: number
    by_type: Record<string, number>
    by_status: Record<string, number>
  }>('/farming/stats')
}

/**
 * 获取农事任务类型列表
 */
export function getTaskTypes() {
  return http.get<{
    task_types: string[]
  }>('/farming/task-types')
}

/**
 * 获取农事任务状态列表
 */
export function getTaskStatuses() {
  return http.get<{
    task_statuses: string[]
  }>('/farming/task-statuses')
}

/**
 * 获取农事任务园区统计数据
 */
export function getFarmingStatsByOrchard() {
  return http.get<{
    orchard_name: string
    task_count: number
  }[]>('/farming/stats/by-orchard')
}

// 下载图片
export function downloadTaskImage(fm_id: string | number) {
  return http.get<{
    url: string
  }>(`/download?type=farmManagement&id=${fm_id}`)
}