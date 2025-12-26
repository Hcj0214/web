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

const buildAuthHeaders = () => {
  const token = localStorage.getItem('token')
  return token ? { Authorization: `Bearer ${token}` } : {}
}

const withBase = (path: string) => `${API_BASE}${path}`

export const streamChat = async (formData: FormData) => {
  const response = await fetch(withBase('/chat/stream'), {
    method: 'POST',
    headers: {
      ...buildAuthHeaders()
      // Content-Type is set automatically for multipart/form-data
    },
    body: formData
  })

  if (!response.ok) {
    throw new Error(`Chat request failed with status ${response.status}`)
  }

  const conversationId = response.headers.get('X-Conversation-ID')
  return { response, conversationId }
}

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
