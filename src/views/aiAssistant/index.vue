<template>
  <div class="ai-assistant-page">

    <!-- 1. 顶部 AI 头部卡片 -->
    <div class="ai-header-card">
      <div class="ai-header-content">
        <!-- 左侧图标与标题 -->
        <div class="ai-brand">
          <div class="ai-icon-box">
            <!-- 使用 Element Plus 的图标或自定义 SVG -->
            <img :src="agentIcon" alt="AI Agent" class="ai-icon" />
          </div>
          <div class="ai-title-group">
            <div class="main-title">
              <span>农事 AI 专家</span>
              <span class="beta-tag">这个是版本号</span>
            </div>
            <p class="sub-title">基于大数据的智能种植建议与病虫害诊断助手</p>
          </div>
        </div>
        <!-- 右侧装饰或操作 -->
        <!-- <div class="header-decoration">
          <el-icon class="decoration-icon">
            <Opportunity />
          </el-icon>
        </div> -->
      </div>
    </div>

    <!-- 2. 页面主体：左右布局 -->
    <div class="assistant-body">

      <!-- 左侧：历史会话列 -->
      <div class="history-section" :class="{ collapsed: isHistoryCollapsed }">
        <div class="history-panel">
          <!-- 顶部新建按钮 -->
          <div class="history-top-action">
            <el-button type="primary" class="new-chat-btn" :icon="Plus" @click="handleNewConversation" round>
              新建对话
            </el-button>
          </div>

          <!-- 列表 -->
          <div class="history-title-label" v-show="!isHistoryCollapsed">最近记录</div>
          <el-scrollbar v-if="orderedConversations.length" class="history-list">
            <div v-for="item in orderedConversations" :key="item.id" class="history-item"
              :class="{ active: item.id === activeConversationId, pinned: item.pinned }"
              @click="selectConversation(item.id)">

              <div class="history-item-content">
                <div class="title-row">
                  <span v-if="item.pinned" class="pin-chip">
                    <el-icon>
                      <Top />
                    </el-icon>
                    <span class="pin-chip-text">置顶</span>
                  </span>
                  <span class="title-text">{{ item.title }}</span>
                </div>
                <div class="time">{{ formatTime(item.updatedAt) }}</div>
              </div>

              <!-- 操作菜单 -->
              <div class="history-actions" @click.stop>
                <el-dropdown trigger="click" @command="handleHistoryCommand">
                  <span class="history-more-btn">
                    <el-icon>
                      <MoreFilled />
                    </el-icon>
                  </span>
                  <template #dropdown>
                    <el-dropdown-menu class="custom-dropdown">
                      <el-dropdown-item :command="{ type: item.pinned ? 'unpin' : 'pin', id: item.id }">
                        {{ item.pinned ? '取消置顶' : '置顶对话' }}
                      </el-dropdown-item>
                      <el-dropdown-item :command="{ type: 'rename', id: item.id }">重命名</el-dropdown-item>
                      <el-dropdown-item divided style="color: #f56c6c;" :command="{ type: 'delete', id: item.id }">
                        删除对话
                      </el-dropdown-item>
                    </el-dropdown-menu>
                  </template>
                </el-dropdown>
              </div>
            </div>
          </el-scrollbar>

          <!-- 空状态 -->
          <div v-else class="history-empty">
            <el-empty :image-size="60" description="暂无记录" />
          </div>
        </div>

        <!-- 折叠条：独立悬浮在右侧 -->
        <div class="history-toggle-bar" @click="toggleHistoryPanel">
          <el-icon :class="{ 'is-collapsed': isHistoryCollapsed }">
            <ArrowLeft />
          </el-icon>
        </div>
      </div>

      <!-- 右侧：聊天主区域 -->
      <div class="chat-panel">
        <div class="chat-container">
          <!-- 消息列表 -->
          <div class="chat-window" v-if="currentConversation" ref="chatWindowRef">
            <div v-for="(message, index) in currentConversation.messages" :key="index" class="chat-row"
              :class="`chat-row-${message.role}`">
              <!-- 头像 -->
              <div class="chat-avatar">
                <img :src="message.role === 'assistant' ? aiAvatar : userAvatar" />
              </div>
              <!-- 消息气泡 -->
              <div class="chat-bubble-wrapper">
                <div class="chat-name">{{ message.role === 'assistant' ? 'AI 农事助手' : '我' }}</div>
                <div class="chat-message">
                  <button class="copy-btn" type="button" @click.stop="copyMessageContent(message.content)">
                    <el-icon>
                      <CopyDocument />
                    </el-icon>
                  </button>
                  {{ message.content }}
                </div>
              </div>
            </div>
          </div>
          <el-empty v-else description="点击新建对话开始咨询" class="empty-chat-state" />

          <!-- 底部输入框 -->
          <div class="input-wrapper">
            <div class="input-box">
              <el-input v-model="question" type="textarea" :rows="2" resize="none" :disabled="!currentConversation"
                placeholder="请输入您遇到的问题（例如：贵大农场硬件集群2最近状态如何？）" @keydown="handleInputKeydown" class="custom-textarea" />
              <div class="input-actions">
                <span class="tip-text">Enter 发送，Shift + Enter 换行</span>
                <el-button type="primary" :disabled="!question.trim() || !currentConversation || isSending"
                  :loading="isSending" class="send-btn" @click="sendQuestion">
                  <el-icon style="margin-right:4px">
                    <Position />
                  </el-icon> 发送
                </el-button>
              </div>
            </div>
          </div>
        </div>
      </div>

    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, nextTick } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
// 静态资源：AI/用户头像 & 顶部品牌图标
import aiAvatar from '@/assets/AIAssistant/AI_assistant.png'
import userAvatar from '@/assets/AIAssistant/me.png'
import agentIcon from '@/assets/AIAssistant/AgentIcon.png'
// UI 组件用到的 Element Plus 图标
import {
  ArrowLeft, EditPen, Delete, MoreFilled, Plus, Top,
  Position, Opportunity, CopyDocument
} from '@element-plus/icons-vue'
import { sendAiChatRequest, type ChatMessagePayload } from '@/api/aiAssistant'

/**
 * ChatMessage 表示一条聊天消息，role 区分 AI 或用户
 */
interface ChatMessage {
  role: 'assistant' | 'user'
  content: string
  messageId?: string
  timestamp?: number
}

/**
 * Conversation 表示一整个对话
 * - saved 用来标记该会话是否已经出现在左侧历史列表（避免展示空会话）
 */
interface Conversation {
  id: number
  title: string
  createdAt: number
  updatedAt: number
  pinned: boolean
  saved: boolean
  serverId?: string
  messages: ChatMessage[]
}

type HistoryCommand = {
  type: 'rename' | 'pin' | 'unpin' | 'delete'
  id: number
}

// -------------------- 核心状态 & 常量 --------------------

const conversations = ref<Conversation[]>([]) // 所有历史会话列表
const activeConversation = ref<Conversation | null>(null) // 当前被选中的会话
const isHistoryCollapsed = ref(false) // 左侧历史栏是否折叠
const question = ref('') // 文本输入框内容
const chatWindowRef = ref<HTMLElement | null>(null) // 聊天窗 DOM，用来滚动到底部
const isSending = ref(false) // 控制发送按钮 loading 状态
const DEFAULT_TITLE_PREFIXES = ['新对话', '默认对话'] // 判断标题是否尚未命名
const MAX_TITLE_LENGTH = 10 // 自动命名时最大字符数

/**
 * 滚动到聊天窗口底部，保障最新消息可见
 */
const scrollToBottom = () => {
  nextTick(() => {
    if (chatWindowRef.value) {
      chatWindowRef.value.scrollTop = chatWindowRef.value.scrollHeight
    }
  })
}

/**
 * 所有新会话的欢迎消息，避免对话列表为空
 */
const createWelcomeMessage = (): ChatMessage => ({
  role: 'assistant',
  content: '您好，我是您的专属农事AI助手。我可以帮您识别病虫害、制定施肥计划或提供气象预警建议。请问有什么可以帮您？',
  timestamp: Date.now()
})

/**
 * 构造一个新的会话对象，默认仅包含欢迎语，尚未保存到历史
 */
const createConversation = (title?: string): Conversation => {
  const timestamp = Date.now()
  return {
    id: timestamp,
    title: title || `新对话 ${conversations.value.length + 1}`,
    createdAt: timestamp,
    updatedAt: timestamp,
    pinned: false,
    saved: false,
    messages: [createWelcomeMessage()]
  }
}

/**
 * 将最新会话设为当前会话，并清空输入框
 */
const startNewConversation = (title?: string) => {
  const newConversation = createConversation(title)
  activeConversation.value = newConversation
  question.value = ''
  return newConversation
}

/**
 * 历史列表展示逻辑：
 * 1. 置顶优先
 * 2. 否则按更新时间倒序
 */
const orderedConversations = computed(() => {
  return [...conversations.value].sort((a, b) => {
    if (a.pinned !== b.pinned) return a.pinned ? -1 : 1
    return b.updatedAt - a.updatedAt
  })
})

const activeConversationId = computed(() => activeConversation.value?.id ?? null)
const currentConversation = computed(() => activeConversation.value)

/**
 * 页面加载时默认创建“默认对话”，供用户直接提问。
 * 注意：只有真正发送第一条消息后才会保存到历史列表
 */
const initConversation = () => {
  startNewConversation('默认对话')
}
initConversation()

const handleNewConversation = () => {
  startNewConversation()
}

/**
 * 主流程：发送用户问题 -> 追加到消息数组 -> 模拟 AI 回复 -> 更新标题/历史
 */
const sendQuestion = async () => {
  if (isSending.value) return
  const trimmed = question.value.trim()
  if (!trimmed) return

  const conversation = currentConversation.value || startNewConversation()
  if (!conversation) return

  conversation.messages.push({ role: 'user', content: trimmed, timestamp: Date.now() })
  scrollToBottom()
  question.value = ''

  isSending.value = true

  const historyMessages = conversation.messages.slice(0, -1)
  const historyPayload = buildHistoryPayload(historyMessages)

  try {
    const response = await sendAiChatRequest({
      conversationId: conversation.serverId,
      prompt: trimmed,
      history: historyPayload,
      metadata: {
        project: 'crop-agent-web',
        source: 'ai-assistant',
        locale: 'zh-CN'
      }
    })

    conversation.serverId = response.conversationId
    conversation.messages.push({
      role: 'assistant',
      content: response.answer,
      messageId: response.messageId,
      timestamp: Date.now()
    })
  } catch (error) {
    console.error('AI 对话接口调用失败', error)
    conversation.messages.push({
      role: 'assistant',
      content: '抱歉，AI 服务暂时不可用，请稍后再试。',
      timestamp: Date.now()
    })
  } finally {
    conversation.updatedAt = Date.now()
    updateConversationTitle(conversation, trimmed)
    persistConversation(conversation, trimmed)
    isSending.value = false
    scrollToBottom()
  }
}

/**
 * Enter 发送，Shift+Enter 换行的键盘处理逻辑
 */
const handleInputKeydown = (event: KeyboardEvent) => {
  if (event.key === 'Enter' && !event.shiftKey) {
    event.preventDefault()
    sendQuestion()
  }
}

/**
 * 判断当前会话是否仍使用默认标题，进而决定是否要自动命名
 */
const shouldAutoRenameConversation = (conversation: Conversation | null) => {
  if (!conversation) return false
  if (!conversation.saved) return true
  return DEFAULT_TITLE_PREFIXES.some((prefix) => conversation.title.startsWith(prefix))
}

/**
 * 按首条消息内容生成标题，默认截断至 MAX_TITLE_LENGTH 长度
 */
const buildTitleFromMessage = (message: string) => {
  const trimmed = message.trim()
  if (!trimmed) return '新对话'
  return trimmed.length > MAX_TITLE_LENGTH ? `${trimmed.slice(0, MAX_TITLE_LENGTH)}...` : trimmed
}

/**
 * 将本地消息结构转换为接口所需的 history 负载
 */
const buildHistoryPayload = (messages: ChatMessage[]): ChatMessagePayload[] => {
  return messages.map((item) => ({
    role: item.role,
    content: item.content,
    messageId: item.messageId,
    timestamp: item.timestamp
  }))
}

/**
 * 如果当前标题仍是“新对话/默认对话”，则根据用户提问更新为真正标题
 */
const updateConversationTitle = (conversation: Conversation, message: string) => {
  if (!conversation) return
  if (!shouldAutoRenameConversation(conversation)) return
  conversation.title = buildTitleFromMessage(message)
}

/**
 * 将会话保存在左侧历史栏：仅在用户第一次发送消息后才持久化
 */
const persistConversation = (conversation: Conversation, firstMessage: string) => {
  if (conversation.saved) return
  if (shouldAutoRenameConversation(conversation)) {
    conversation.title = buildTitleFromMessage(firstMessage)
  }
  conversation.saved = true
  conversations.value = [conversation, ...conversations.value]
}

/**
 * 左侧点击切换会话时，更新当前会话并清空输入框
 */
const selectConversation = (id: number) => {
  if (activeConversationId.value === id) return
  const target = conversations.value.find((item) => item.id === id)
  if (target) {
    activeConversation.value = target
    question.value = ''
    scrollToBottom()
  }
}

const toggleHistoryPanel = () => {
  isHistoryCollapsed.value = !isHistoryCollapsed.value
}

/**
 * 历史项“更多”操作入口，统一根据 command.type 分发
 */
const handleHistoryCommand = (command: HistoryCommand) => {
  if (!command) return
  if (command.type === 'rename') renameConversation(command.id)
  else if (command.type === 'pin') pinConversation(command.id)
  else if (command.type === 'unpin') unpinConversation(command.id)
  else if (command.type === 'delete') confirmDeleteConversation(command.id)
}

/**
 * 弹出 Element Plus 输入框重命名
 */
const renameConversation = async (id: number) => {
  const target = conversations.value.find(c => c.id === id)
  if (!target) return
  try {
    const { value } = await ElMessageBox.prompt('请输入新的对话名称', '重命名', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      inputValue: target.title,
    })
    target.title = value.trim()
  } catch {
    // 用户取消输入，忽略错误
  }
}

/**
 * 置顶 / 取消置顶只需要切换 pinned 标记并刷新更新时间
 */
const pinConversation = (id: number) => {
  const target = conversations.value.find(c => c.id === id)
  if (target) {
    target.pinned = true
    target.updatedAt = Date.now()
  }
}

const unpinConversation = (id: number) => {
  const target = conversations.value.find(c => c.id === id)
  if (target) {
    target.pinned = false
    target.updatedAt = Date.now()
  }
}

/**
 * 删除对话前先确认；删除当前会话时需要自动切换到下一个
 */
const confirmDeleteConversation = async (id: number) => {
  try {
    await ElMessageBox.confirm('删除后无法恢复，确定吗？', '提示', { type: 'warning' })
    conversations.value = conversations.value.filter((item) => item.id !== id)
    if (!conversations.value.length) startNewConversation()
    else if (activeConversation.value?.id === id) activeConversation.value = conversations.value[0]
  } catch {
    // 用户取消删除，忽略
  }
}

/**
 * 将时间戳格式化为“当日只显示时间，其余显示月/日”，阅读更清晰
 */
const formatTime = (timestamp: number) => {
  const date = new Date(timestamp)
  const isToday = new Date().toDateString() === date.toDateString()
  return isToday
    ? date.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })
    : date.toLocaleDateString('zh-CN', { month: '2-digit', day: '2-digit' })
}

/**
 * 点击消息气泡右上角按钮即可复制整段对话内容
 */
const copyMessageContent = async (text: string) => {
  try {
    await navigator.clipboard.writeText(text)
    ElMessage.success('已复制')
  } catch {
    ElMessage.error('复制失败')
  }
}
</script>

<style scoped>
/* 定义变量：统一配色 (绿色系) */
:root {
  --ai-primary-color: #059669;
  /* 核心绿 */
  --ai-primary-light: #ecfdf5;
  /* 极浅绿背景 */
  --ai-bg-color: #f3f4f6;
  /* 页面灰底 */
  --ai-card-bg: #ffffff;
  --ai-text-main: #1f2937;
  --ai-text-sub: #6b7280;
  --ai-border-radius: 12px;
}

.ai-assistant-page {
  min-height: 100vh;
  height: 100%;
  background-color: #f3f4f6;
  /* 全局浅灰背景 */
  padding: 16px;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  gap: 16px;
  font-family: 'PingFang SC', 'Microsoft YaHei', sans-serif;
}

/* --- 1. Header Card 美化 --- */
.ai-header-card {
  background: #ffffff;
  border-radius: 16px;
  padding: 20px 32px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.03);
  /* 柔和悬浮感 */
  flex-shrink: 0;
}

.ai-header-content {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.ai-brand {
  display: flex;
  align-items: center;
  gap: 16px;
}

.ai-icon-box {
  width: 52px;
  height: 52px;
  background: linear-gradient(135deg, #e0f2f1 0%, #a7f3d0 100%);
  border-radius: 14px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #059669;
  font-size: 28px;
  box-shadow: 0 4px 10px rgba(5, 150, 105, 0.15);
}

.ai-icon {
  width: 32px;
  height: 32px;
  object-fit: contain;
}

.ai-title-group {
  display: flex;
  flex-direction: column;
}

.main-title {
  font-size: 20px;
  font-weight: 700;
  color: #111827;
  display: flex;
  align-items: center;
  gap: 10px;
}

.beta-tag {
  background: #ecfdf5;
  color: #059669;
  border: 1px solid #6ee7b7;
  padding: 1px 8px;
  border-radius: 20px;
  font-size: 12px;
  font-weight: 600;
}

.sub-title {
  margin: 4px 0 0;
  color: #6b7280;
  font-size: 14px;
}

.decoration-icon {
  font-size: 40px;
  color: #e5e7eb;
}

/* --- 2. 布局主体 --- */
.assistant-body {
  flex: 1;
  min-height: 0;
  display: flex;
  gap: 16px;
  overflow: hidden;
  /* 防止溢出 */
}

/* --- 左侧历史栏 --- */
.history-section {
  position: relative;
  transition: all 0.3s ease;
  width: 260px;
  flex-shrink: 0;
  display: flex;
}

.history-section.collapsed {
  width: 0;
  margin-right: 20px;
  /* 给箭头留点位置 */
}

.history-panel {
  width: 100%;
  background: #ffffff;
  border-radius: 16px;
  display: flex;
  flex-direction: column;
  padding: 16px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.02);
  overflow: hidden;
}

.history-section.collapsed .history-panel {
  opacity: 0;
  pointer-events: none;
}

.history-top-action {
  margin-bottom: 16px;
}

.new-chat-btn {
  width: 100%;
  background-color: #059669;
  border-color: #059669;
  font-weight: 500;
}

.new-chat-btn:hover {
  background-color: #047857;
  border-color: #047857;
}

.history-title-label {
  font-size: 12px;
  color: #9ca3af;
  margin-bottom: 8px;
  padding-left: 4px;
}

.history-list {
  flex: 1;
}

.history-item {
  position: relative;
  padding: 12px;
  border-radius: 10px;
  cursor: pointer;
  margin-bottom: 6px;
  transition: background 0.2s;
}

.history-item:hover {
  background-color: #f9fafb;
}

.history-item.active {
  background-color: #ecfdf5;
  /* 选中时的浅绿背景 */
}

.history-item.active::before {
  content: '';
  position: absolute;
  left: 0;
  top: 10px;
  bottom: 10px;
  width: 4px;
  background-color: #059669;
  border-radius: 0 4px 4px 0;
}

.history-item-content {
  padding-right: 24px;
}

.title-row {
  font-size: 14px;
  color: #374151;
  font-weight: 500;
  display: flex;
  align-items: center;
  gap: 4px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.active .title-row {
  color: #059669;
}

.pin-chip {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 1px 8px;
  border-radius: 999px;
  background: linear-gradient(135deg, #fff4e6 0%, #ffd59f 100%);
  border: 1px solid rgba(255, 255, 255, 0.6);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.4),
    0 2px 6px rgba(245, 158, 11, 0.25);
  color: #c05621;
  font-weight: 600;
  font-size: 12px;
  margin-right: 6px;
}

.pin-chip .el-icon {
  font-size: 13px;
}

.pin-chip-text {
  letter-spacing: 1px;
}

.time {
  font-size: 12px;
  color: #9ca3af;
  margin-top: 4px;
}

.history-actions {
  position: absolute;
  right: 8px;
  top: 50%;
  transform: translateY(-50%);
  opacity: 0;
  transition: opacity 0.2s;
}

.history-item:hover .history-actions {
  opacity: 1;
}

.history-more-btn {
  padding: 4px;
  color: #9ca3af;
  cursor: pointer;
}

.history-more-btn:hover {
  color: #059669;
}

/* 折叠开关：悬浮在右侧 */
.history-toggle-bar {
  position: absolute;
  right: -12px;
  top: 50%;
  width: 24px;
  height: 48px;
  background: #fff;
  border-radius: 0 12px 12px 0;
  box-shadow: 2px 0 8px rgba(0, 0, 0, 0.05);
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  z-index: 10;
  color: #9ca3af;
  transform: translateY(-50%);
}

.history-toggle-bar:hover {
  color: #059669;
}

.is-collapsed {
  transform: rotate(180deg);
}

/* --- 右侧聊天区域 --- */
.chat-panel {
  flex: 1;
  min-height: 0;
  background: #ffffff;
  border-radius: 16px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.02);
  display: flex;
  flex-direction: column;
  overflow: hidden;
  position: relative;
}

.chat-container {
  flex: 1;
  display: flex;
  flex-direction: column;
  min-height: 0;
}

.chat-window {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding: 24px 40px;
  scroll-behavior: smooth;
  background-color: #ffffff;
}

.chat-row {
  display: flex;
  align-items: flex-start;
  margin-bottom: 24px;
  gap: 16px;
}

.chat-row-assistant {
  flex-direction: row;
}

.chat-row-user {
  flex-direction: row-reverse;
}

.chat-avatar img {
  width: 40px;
  height: 40px;
  border-radius: 50%;
  background: #f3f4f6;
}

.chat-bubble-wrapper {
  max-width: 75%;
  display: flex;
  flex-direction: column;
}

.chat-name {
  font-size: 12px;
  color: #9ca3af;
  margin-bottom: 4px;
}

.chat-row-user .chat-name {
  text-align: right;
}

.chat-message {
  padding: 12px 18px;
  border-radius: 12px;
  line-height: 1.6;
  font-size: 15px;
  word-wrap: break-word;
  box-shadow: 0 2px 5px rgba(0, 0, 0, 0.03);
  position: relative;
  padding-right: 46px;
}

.copy-btn {
  position: absolute;
  top: 8px;
  right: 8px;
  width: 28px;
  height: 28px;
  border: none;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.6);
  color: #9ca3af;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: background 0.2s, color 0.2s;
}

.copy-btn:hover {
  background: rgba(5, 150, 105, 0.12);
  color: #059669;
}

.chat-row-user .copy-btn {
  background: rgba(255, 255, 255, 0.25);
  color: #ffffff;
}

.chat-row-user .copy-btn:hover {
  background: rgba(255, 255, 255, 0.4);
  color: #ffffff;
}

/* AI 气泡样式 */
.chat-row-assistant .chat-message {
  background-color: #f9fafb;
  /* 极浅灰 */
  color: #374151;
  border-top-left-radius: 2px;
  /* 小角设计 */
  border: 1px solid #f3f4f6;
}

/* 用户 气泡样式 */
.chat-row-user .chat-message {
  background-color: #059669;
  /* 主题绿 */
  color: #ffffff;
  border-top-right-radius: 2px;
}

.empty-chat-state {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  justify-content: center;
}

/* --- 底部输入区 --- */
.input-wrapper {
  padding: 20px 40px;
  flex-shrink: 0;
  border-top: 1px solid #f3f4f6;
  background-color: #ffffff;
}

.input-box {
  border: 1px solid #e5e7eb;
  border-radius: 12px;
  padding: 12px;
  transition: all 0.3s;
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.02);
}

.input-box:focus-within {
  border-color: #059669;
  box-shadow: 0 0 0 3px rgba(5, 150, 105, 0.1);
}

/* 覆盖 el-input 默认样式 */
:deep(.custom-textarea .el-textarea__inner) {
  box-shadow: none !important;
  border: none !important;
  background: transparent;
  padding: 0;
  font-size: 15px;
  resize: none;
}

.input-actions {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-top: 8px;
}

.tip-text {
  font-size: 12px;
  color: #9ca3af;
}

.send-btn {
  background-color: #059669;
  border-color: #059669;
  border-radius: 8px;
  padding: 8px 20px;
}

.send-btn:hover {
  background-color: #047857;
  border-color: #047857;
}

.send-btn.is-disabled {
  background-color: #a7f3d0;
  border-color: #a7f3d0;
}
</style>
