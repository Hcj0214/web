// AI 服务基础地址，优先使用通用 API 地址，其次使用 AI 专用地址，最后回退为空字符串
const API_BASE = import.meta.env.VITE_API_BASE_URL || import.meta.env.VITE_AI_BASE_URL || ''

type ChatRole = 'user' | 'assistant'

export interface ConversationSummary {
  id: string | number
  title: string
  created_at: string
}

export interface ConversationMessagePayload {
  id: string | number
  role: ChatRole
  content: string
  images?: { url: string }[]
  created_at: string
}

// 从本地存储读取 token，按需补充认证头
const buildAuthHeaders = () => {
  const token = localStorage.getItem('token')
  return token ? { Authorization: `Bearer ${token}` } : {}
}

// 拼接基础路径，保持接口地址统一
const withBase = (path: string) => `${API_BASE}${path}`

/**
 * 以流式方式发送对话请求。
 * - 采用 multipart/form-data，方便后续扩展图片等上传。
 * - 返回 fetch Response 以及后端生成的会话 ID，供前端持久化。
 */
export const streamChat = async (formData: FormData) => {
  const response = await fetch(withBase('/chat/stream'), {
    method: 'POST',
    headers: {
      ...buildAuthHeaders()
    },
    body: formData
  })

  if (!response.ok) {
    throw new Error(`Chat request failed with status ${response.status}`)
  }

  const conversationId = response.headers.get('X-Conversation-ID')
  return { response, conversationId }
}

/**
 * 拉取会话列表（仅概要信息）。
 * - 使用 GET，便于首屏加载历史记录。
 */
export const getConversations = async (): Promise<ConversationSummary[]> => {
  const res = await fetch(withBase('/conversations'), {
    method: 'GET',
    headers: {
      ...buildAuthHeaders(),
      'Content-Type': 'application/json'
    }
  })

  if (!res.ok) throw new Error(`Get conversations failed: ${res.status}`)
  return res.json()
}

/**
 * 根据会话 ID 拉取完整消息列表。
 * - 用于用户切换历史会话或首次进入页面时同步历史记录。
 */
export const getConversationMessages = async (
  conversationId: string | number
): Promise<ConversationMessagePayload[]> => {
  const res = await fetch(withBase(`/conversations/${conversationId}/messages`), {
    method: 'GET',
    headers: {
      ...buildAuthHeaders(),
      'Content-Type': 'application/json'
    }
  })

  if (!res.ok) throw new Error(`Get messages failed: ${res.status}`)
  return res.json()
}

/**
 * 删除指定会话。
 * - 同时作为前端删除后的兜底同步，失败会提示用户稍后重试。
 */
export const deleteConversation = async (conversationId: string | number) => {
  const res = await fetch(withBase(`/conversations/${conversationId}`), {
    method: 'DELETE',
    headers: {
      ...buildAuthHeaders(),
      'Content-Type': 'application/json'
    }
  })

  if (!res.ok) throw new Error(`Delete conversation failed: ${res.status}`)
  return res.json()
}

export default {
  streamChat,
  getConversations,
  getConversationMessages,
  deleteConversation
}
