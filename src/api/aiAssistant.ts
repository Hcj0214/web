import http from './http'

export type ChatRole = 'user' | 'assistant' | 'system'

export interface ChatMessagePayload {
  role: ChatRole
  content: string
  messageId?: string
  timestamp?: number
}

export interface AiChatRequest {
  conversationId?: string
  prompt: string
  history: ChatMessagePayload[]
  metadata?: {
    project: string
    locale?: string
    source?: string
  }
}

export interface AiChatResponse {
  conversationId: string
  messageId: string
  answer: string
  suggestions?: string[]
  usage?: {
    totalTokens: number
    promptTokens: number
    completionTokens: number
  }
  latencyMs?: number
}

const AI_CHAT_ENDPOINT = '/ai/assistant/chat'

export const sendAiChatRequest = (payload: AiChatRequest) => {
  return http.post<AiChatResponse>(AI_CHAT_ENDPOINT, payload)
}

export default {
  sendAiChatRequest
}
