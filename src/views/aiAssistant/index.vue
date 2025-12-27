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
              <span class="beta-tag">V.0</span>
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

        <!-- 折叠条：悬浮在右侧 -->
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
                placeholder="请输入您遇到的问题（例如：近期农场设备状态如何？）" @keydown="handleInputKeydown" class="custom-textarea" />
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
import { computed, ref, nextTick, onMounted } from "vue"
import { ElMessage, ElMessageBox } from "element-plus"
import aiAvatar from "@/assets/AIAssistant/AI_assistant.png"
import userAvatar from "@/assets/AIAssistant/me.png"
import agentIcon from "@/assets/AIAssistant/AgentIcon.png"
import { ArrowLeft, MoreFilled, Plus, Position, Opportunity, CopyDocument, Top } from "@element-plus/icons-vue"
import { streamChat, getConversations, getConversationMessages, deleteConversation, type ConversationSummary, type ConversationMessagePayload } from "@/api/aiAssistant"

// 农事 AI 助手页面：负责会话列表管理、消息流式收发，以及本地元数据（置顶/重命名）持久化。
// 模板部分负责布局，以下逻辑侧重数据同步与交互反馈。

interface ChatMessage {
  id?: string | number
  role: "assistant" | "user"
  content: string
  images?: { url: string }[]
  createdAt?: number
}

interface Conversation {
  id: string
  title: string
  createdAt: number
  updatedAt: number
  messages: ChatMessage[]
  serverId?: string | null
  hasLoadedMessages: boolean
  isLocal?: boolean
  loading?: boolean
  pinned: boolean
}

type HistoryCommand = {
  type: "rename" | "pin" | "unpin" | "delete"
  id: string
}

// ------------- 全局状态与缓存键 -------------
const conversations = ref<Conversation[]>([])
const activeConversation = ref<Conversation | null>(null)
const isHistoryCollapsed = ref(false)
const question = ref("")
const chatWindowRef = ref<HTMLElement | null>(null)
const isSending = ref(false)
const isHistoryLoading = ref(false)
const hasInitializedHistory = ref(false)
const MAX_TITLE_LENGTH = 20
const LOCAL_META_KEY = "ai_assistant_meta"
const localMeta = ref<Record<string, { title?: string; pinned?: boolean }>>({})

// ------------- 工具函数 -------------
// 消息列表保持在底部，便于查看最新回复
const scrollToBottom = () => {
  nextTick(() => {
    if (chatWindowRef.value) {
      chatWindowRef.value.scrollTop = chatWindowRef.value.scrollHeight
    }
  })
}

// 将时间戳转成「当天显示时分，其他显示月日」的友好格式
const formatTime = (timestamp: number) => {
  const date = new Date(timestamp)
  const isToday = new Date().toDateString() === date.toDateString()
  return isToday
    ? date.toLocaleTimeString("zh-CN", { hour: "2-digit", minute: "2-digit" })
    : date.toLocaleDateString("zh-CN", { month: "2-digit", day: "2-digit" })
}

// ------------- 本地元数据（置顶/重命名）处理 -------------
// 从 localStorage 读取会话元信息，避免接口数据缺少用户定制信息
const loadLocalMeta = () => {
  try {
    const raw = localStorage.getItem(LOCAL_META_KEY)
    localMeta.value = raw ? JSON.parse(raw) : {}
  } catch {
    localMeta.value = {}
  }
}

const persistLocalMeta = () => {
  try {
    localStorage.setItem(LOCAL_META_KEY, JSON.stringify(localMeta.value))
  } catch {
    // ignore storage errors
  }
}

// 将本地元数据应用到当前会话对象（置顶状态、重命名标题）
const applyLocalMeta = (conversation: Conversation) => {
  const meta = localMeta.value[conversation.id]
  conversation.pinned = meta?.pinned ?? false
  if (meta?.title) {
    conversation.title = meta.title
  }
}

// 后端生成新 ID 时同步本地缓存键，避免元数据丢失
const updateMetaForIdChange = (oldId: string, newId: string) => {
  if (oldId === newId) return
  const meta = localMeta.value[oldId]
  if (meta) {
    delete localMeta.value[oldId]
    localMeta.value[newId] = meta
    persistLocalMeta()
  }
}

// ------------- 数据映射与默认消息 -------------
// 进入新会话时给用户的问候语，防止空白列表
const createWelcomeMessage = (): ChatMessage => ({
  role: "assistant",
  content: "您好，我是您的专属农业 AI 助手。我可以帮您制定农事计划或提供气象预警建议。请问有什么可以帮您？",
  createdAt: Date.now()
})

// 将后端返回的会话概要映射为前端结构，补齐时间戳与本地元数据
const mapConversationSummary = (item: ConversationSummary): Conversation => {
  const timestamp = item.created_at ? Date.parse(item.created_at) || Date.now() : Date.now()
  const conversation: Conversation = {
    id: String(item.id),
    serverId: String(item.id),
    title: item.title || "未命名对话",
    createdAt: timestamp,
    updatedAt: timestamp,
    messages: [],
    hasLoadedMessages: false,
    pinned: false
  }
  applyLocalMeta(conversation)
  return conversation
}

// 将后端消息转换为页面使用的消息格式
const mapMessagePayload = (payload: ConversationMessagePayload): ChatMessage => ({
  id: payload.id,
  role: payload.role === "assistant" ? "assistant" : "user",
  content: payload.content,
  images: payload.images,
  createdAt: payload.created_at ? Date.parse(payload.created_at) || Date.now() : Date.now()
})

const orderedConversations = computed(() => {
  return [...conversations.value].sort((a, b) => {
    if (a.pinned !== b.pinned) return a.pinned ? -1 : 1
    return b.updatedAt - a.updatedAt
  })
})
const activeConversationId = computed(() => activeConversation.value?.id ?? null)
const currentConversation = computed(() => activeConversation.value)

// 根据用户输入生成标题，超长内容自动截断
const buildTitleFromMessage = (message: string) => {
  const trimmed = message.trim()
  if (!trimmed) return "新对话"
  return trimmed.length > MAX_TITLE_LENGTH ? `${trimmed.slice(0, MAX_TITLE_LENGTH)}...` : trimmed
}

// 若对话仍是默认标题或本地临时会话，则在首条消息后自动重命名
const updateConversationTitle = (conversation: Conversation, message: string) => {
  if (!conversation) return
  const defaultPrefixes = ["新对话", "默认对话"]
  const shouldAutoRename = defaultPrefixes.some((prefix) => conversation.title.startsWith(prefix)) || conversation.isLocal
  if (!shouldAutoRename) return
  conversation.title = buildTitleFromMessage(message)
}

// 新建本地会话，立即附带欢迎语，避免空白界面
const startNewConversation = (title?: string) => {
  const timestamp = Date.now()
  const newConversation: Conversation = {
    id: `local-${timestamp}`,
    title: title || `新对话${conversations.value.length + 1}`,
    serverId: null,
    createdAt: timestamp,
    updatedAt: timestamp,
    messages: [createWelcomeMessage()],
    hasLoadedMessages: true,
    isLocal: true,
    pinned: false
  }
  conversations.value = [newConversation, ...conversations.value]
  activeConversation.value = newConversation
  question.value = ""
  return newConversation
}

// 加载某个会话的历史消息，缺省时填充欢迎语保证列表可见
const loadConversationMessages = async (conversation: Conversation) => {
  if (!conversation.serverId || conversation.loading) return
  conversation.loading = true
  try {
    const messages = await getConversationMessages(conversation.serverId)
    const mapped = messages.map(mapMessagePayload)
    // 没有历史消息时自动补一条欢迎语
    conversation.messages = mapped.length ? mapped : [createWelcomeMessage()]
    if (conversation.messages.length) {
      const last = conversation.messages[conversation.messages.length - 1]
      conversation.updatedAt = last.createdAt || conversation.updatedAt
    }
  } catch (error) {
    console.error("消息加载失败", error)
    ElMessage.error("消息加载失败，请稍后重试")
  } finally {
    conversation.hasLoadedMessages = true
    conversation.loading = false
    scrollToBottom()
  }
}

// 首屏加载会话列表，若无历史记录则创建默认对话
const loadConversationList = async () => {
  if (hasInitializedHistory.value) return
  isHistoryLoading.value = true
  loadLocalMeta()
  try {
    const list = await getConversations()
    conversations.value = list.map(mapConversationSummary)
    if (conversations.value.length) {
      activeConversation.value = conversations.value[0]
      await loadConversationMessages(conversations.value[0])
    } else {
      startNewConversation("默认对话")
    }
  } catch (error) {
    console.error("会话列表加载失败", error)
    ElMessage.error("会话列表加载失败，请稍后重试")
    startNewConversation("默认对话")
  } finally {
    isHistoryLoading.value = false
    hasInitializedHistory.value = true
  }
}

onMounted(() => {
  loadConversationList()
})

// ------------- 交互事件 -------------
// 创建一个空白对话并切换至该对话
const handleNewConversation = () => {
  startNewConversation()
}

// 选择不同的会话并按需加载消息
const selectConversation = async (id: string) => {
  if (activeConversationId.value === id) return
  const target = conversations.value.find((item) => item.id === id)
  if (target) {
    activeConversation.value = target
    question.value = ""
    if (!target.hasLoadedMessages) {
      await loadConversationMessages(target)
    } else {
      scrollToBottom()
    }
  }
}

// 折叠/展开历史列表侧边栏
const toggleHistoryPanel = () => {
  isHistoryCollapsed.value = !isHistoryCollapsed.value
}

// 输入框快捷键：Enter 发送，Shift+Enter 换行
const handleInputKeydown = (event: KeyboardEvent) => {
  if (event.key === "Enter" && !event.shiftKey) {
    event.preventDefault()
    sendQuestion()
  }
}

// 核心发送逻辑：先展示本地消息，再调用流式接口，逐块追加 AI 回复
const sendQuestion = async () => {
  if (isSending.value) return
  const trimmed = question.value.trim()
  if (!trimmed) return

  const conversation = currentConversation.value || startNewConversation()
  if (!conversation) return

  const now = Date.now()
  const userMessage: ChatMessage = { role: "user", content: trimmed, createdAt: now }
  const assistantMessage: ChatMessage = { role: "assistant", content: "正在思考...", createdAt: now }

  conversation.messages.push(userMessage, assistantMessage)
  scrollToBottom()
  question.value = ""
  isSending.value = true

  const formData = new FormData()
  formData.append("query", trimmed)
  if (conversation.serverId !== undefined && conversation.serverId !== null) {
    formData.append("conversation_id", String(conversation.serverId))
  }

  try {
    const { response, conversationId } = await streamChat(formData)

    let resolvedConversationId = conversationId
    if (!resolvedConversationId) {
      try {
        const list = await getConversations()
        const knownServerIds = new Set(
          conversations.value
            .map((c) => c.serverId)
            .filter((id): id is string | number => Boolean(id))
            .map((id) => String(id))
        )
        const newItem = list.find((item) => !knownServerIds.has(String(item.id)))
        const fallbackId = newItem?.id ?? list[0]?.id
        if (fallbackId) {
          resolvedConversationId = String(fallbackId)
        }
      } catch (err) {
        console.warn("获取会话列表以回填会话 ID 失败", err)
      }
    }

    if (resolvedConversationId && resolvedConversationId !== conversation.serverId) {
      const oldId = conversation.id
      conversation.id = resolvedConversationId
      conversation.serverId = resolvedConversationId
      updateMetaForIdChange(oldId, resolvedConversationId)
      const index = conversations.value.findIndex((item) => item.id === oldId)
      if (index !== -1) {
        conversations.value.splice(index, 1, conversation)
      }
    }

    const reader = response.body?.getReader()
    const decoder = new TextDecoder()
    if (!reader) throw new Error("Readable stream is not available")

    let receivedFirstChunk = false
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      if (!receivedFirstChunk) {
        assistantMessage.content = ""
        receivedFirstChunk = true
      }
      assistantMessage.content += decoder.decode(value, { stream: true })
      scrollToBottom()
    }
    if (!receivedFirstChunk && assistantMessage.content === "正在思考...") {
      assistantMessage.content = ""
    }
  } catch (error) {
    console.error("AI 对话接口调用失败", error)
    assistantMessage.content = "抱歉，AI 服务暂时不可用，请稍后再试。"
    ElMessage.error("发送失败，请稍后重试")
  } finally {
    conversation.updatedAt = Date.now()
    updateConversationTitle(conversation, trimmed)
    isSending.value = false
  }
}

// 顶部历史记录下拉菜单的操作分发
const handleHistoryCommand = async (command: HistoryCommand) => {
  if (!command) return
  if (command.type === "rename") await renameConversation(command.id)
  else if (command.type === "pin") await pinConversation(command.id)
  else if (command.type === "unpin") await unpinConversation(command.id)
  else if (command.type === "delete") await confirmDeleteConversation(command.id)
}

// 重命名对话并同步持久化
const renameConversation = async (id: string) => {
  const target = conversations.value.find(c => c.id === id)
  if (!target) return
  try {
    const { value } = await ElMessageBox.prompt("请输入新的对话名称", "重命名", {
      confirmButtonText: "确定",
      cancelButtonText: "取消",
      inputValue: target.title
    })
    const newTitle = value.trim()
    if (newTitle) {
      target.title = newTitle
      localMeta.value[target.id] = { ...(localMeta.value[target.id] || {}), title: newTitle, pinned: target.pinned }
      persistLocalMeta()
    }
  } catch {
    // 用户取消
  }
}

// 置顶当前对话，更新本地缓存，便于排序
const pinConversation = async (id: string) => {
  const target = conversations.value.find(c => c.id === id)
  if (target) {
    target.pinned = true
    target.updatedAt = Date.now()
    localMeta.value[target.id] = { ...(localMeta.value[target.id] || {}), pinned: true, title: target.title }
    persistLocalMeta()
  }
}

// 取消置顶并保持本地状态一致
const unpinConversation = async (id: string) => {
  const target = conversations.value.find(c => c.id === id)
  if (target) {
    target.pinned = false
    target.updatedAt = Date.now()
    localMeta.value[target.id] = { ...(localMeta.value[target.id] || {}), pinned: false, title: target.title }
    persistLocalMeta()
  }
}

// 删除会话：先更新前端列表，再尝试调用后端删除，同时清理本地元数据
const confirmDeleteConversation = async (id: string) => {
  const target = conversations.value.find((item) => item.id === id)
  if (!target) return
  try {
    await ElMessageBox.confirm("删除后无法恢复，确定吗？", "提示", { type: "warning" })
    conversations.value = conversations.value.filter((item) => item.id !== id)
    if (!conversations.value.length) {
      startNewConversation()
    } else if (activeConversation.value?.id === id) {
      activeConversation.value = orderedConversations.value[0] || conversations.value[0]
      scrollToBottom()
    }
    if (target.serverId) {
      try {
        await deleteConversation(target.serverId)
      } catch (error) {
        console.error("删除会话记录失败", error)
        ElMessage.error("删除会话记录失败，请稍后再试")
      }
    }
    if (localMeta.value[id]) {
      delete localMeta.value[id]
      persistLocalMeta()
    }
  } catch {
    // 用户取消删除
  }
}

// 一键复制气泡内容，失败时提示用户
const copyMessageContent = async (text: string) => {
  try {
    await navigator.clipboard.writeText(text)
    ElMessage.success("已复制")
  } catch {
    ElMessage.error("复制失败")
  }
}
</script>

<style scoped>
/* 定义变量：统一配色（绿色系） */
:root {
  --ai-primary-color: #059669;
  /* 核心绿色 */
  --ai-primary-light: #ecfdf5;
  /* 浅绿背景 */
  --ai-bg-color: #f3f4f6;
  /* 页面灰底 */
  --ai-card-bg: #ffffff;
  --ai-text-main: #1f2937;
  --ai-text-sub: #6b7280;
  --ai-border-radius: 12px;
}

.ai-assistant-page {
  height: 80vh;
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
  /* 给箭头留位置 */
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
  background: #ffffff;
  border-radius: 16px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.02);
  display: flex;
  flex-direction: column;
  overflow: hidden;
  position: relative;
}

.chat-container {
  height: 100%;
  display: flex;
  flex-direction: column;
}

.chat-window {
  flex: 1;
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
  /* 浅灰背景 */
  color: #374151;
  border-top-left-radius: 2px;
  /* 小角设计 */
  border: 1px solid #f3f4f6;
}

/* 用户气泡样式 */
.chat-row-user .chat-message {
  background-color: #059669;
  /* 主题绿 */
  color: #ffffff;
  border-top-right-radius: 2px;
}

.empty-chat-state {
  height: 100%;
  display: flex;
  flex-direction: column;
  justify-content: center;
}

/* --- 底部输入区 --- */
.input-wrapper {
  padding: 20px 40px;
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

