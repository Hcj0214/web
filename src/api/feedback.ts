import http from './http'

// 反馈接口类型定义
export interface Feedback {
  id?: number
  title: string                 // 反馈标题
  type: string                  // 反馈类型
  status: string                // 反馈状态
  plot_name: string             // 地块名称
  report_time?: string          // 报告时间
  content: string               // 反馈内容
  report_user: string           // 报告人
  contact_info: string          // 联系方式
  handler?: string              // 处理人
  handle_time?: string          // 处理时间
  handle_opinion?: string       // 处理意见
  created_at?: string           // 创建时间
  updated_at?: string           // 更新时间
  images?: string[]             // 图片列表
}

// 获取反馈列表
export const getFeedbackList = (params: {
  page?: number
  page_size?: number
  type?: string
  status?: string
  plot_name?: string
  start_time?: string
  end_time?: string
}) => {
  return http.get<{
    total: number,
    data: Feedback[]
  }>('/feedback/list', params)
}

/**
 * 提交新反馈
 */
export const submitFeedback = (data: {
  type: string
  title: string
  feedback_content: string
  orchard_name: string
  plot_name: string
  phone: string
  reporter: string
  status: string
}, operator: string) => {
  return http.post<Feedback>('/feedback/submit', data, {
    params: { operator }
  })
}

/**
 * 获取反馈详情
 */
export const getFeedbackDetail = (id: number) => {
  return http.get<Feedback>(`/feedback/${id}`)
}

/**
 * 处理反馈
 */
export const processFeedback = (id: number, data: {
  status: string
  feedback_reply?: string
  phone: string
}, operator: string) => {
  // 从 data 里取出 phone
  const { phone, ...restData } = data;
  return http.put<Feedback>(`/feedback/${id}/process`, restData, {
    params: { operator, phone }
  })
}

/**
 * 批量处理反馈
 */
export const batchProcessFeedback = (
  params: {
  ids: number[]
    feedback_reply: string
  status: string
  phone: string
  },
  operator: string
) => {
  const { ids, feedback_reply, status, phone } = params;
  return http.put('/feedback/batch-process', {
    ids,
    data: { feedback_reply, status }
  }, {
    params: { operator, phone }
  });
}

/**
 * 删除反馈
 */
export const deleteFeedback = (id: number, data: any, query: { operator: string, phone: string }) => {
  return http.delete<{
    message: string
  }>(`/feedback/${id}`, undefined, {
    params: query  // 将 operator 和 phone 作为 query 参数
  })
}

/**
 * 批量删除反馈
 */
export const batchDeleteFeedback = (ids: number[], phone: string, operator: string) => {
  return http.post('/feedback/batch', ids, {
    params: { phone, operator },
    headers: { 'Content-Type': 'application/json' }
  });
}

// 获取位置选项
export const getLocationOptions = () => {
  return http.get<{
    value: string
    label: string
    children?: Array<{
      value: string
      label: string
    }>
  }[]>('/feedback/locations')
}

/**
 * 上传反馈图片
 * @param file 文件对象
 * @param feedback_id 反馈ID
 * @param storage_type 存储类型，默认为local
 */
export function uploadFeedbackImage(file: File, feedback_id: string | number) {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('type', 'feedback');
  formData.append('id', String(feedback_id));
  formData.append('storage_type', 'plot');
  return http.post<{
    url: string
  }>(`/upload`, formData, {
    headers: {
      'Content-Type': 'multipart/form-data'
    }
  })
}