<template>
  <!-- 整体容器，负责撑满可视区域 -->
  <div class="ai-assistant-page">
    <el-card class="assistant-card" shadow="never">
      <template #header>
        <div class="card-header">
          <div>
            <h2>AI助手</h2>
            <p class="subtitle">输入问题以获取种植建议或设备诊断提示</p>
          </div>
          <el-tag type="success" effect="dark">实验功能</el-tag>
        </div>
      </template>

      <!-- 页面主体，包含历史记录列 & 聊天区域 -->
      <div class="assistant-body">
        <!-- 历史会话列，可折叠 -->
        <div class="history-section" :class="{ collapsed: isHistoryCollapsed }">
          <!-- 历史列表区域（折叠后隐藏） -->
          <div class="history-panel" v-show="!isHistoryCollapsed">
            <div class="history-header">
              <div>
                <h3>历史对话</h3>
              </div>
              <el-button type="primary" size="small" :icon="Plus" @click="handleNewConversation">
                新建对话
              </el-button>
            </div>
            <!-- 有历史记录时滚动列表展示 -->
            <el-scrollbar v-if="orderedConversations.length" class="history-list">
              <div v-for="item in orderedConversations" :key="item.id" class="history-item"
                :class="{ active: item.id === activeConversationId, pinned: item.pinned }"
                @click="selectConversation(item.id)">
                <div class="history-actions" @click.stop>
                  <el-dropdown trigger="click" @command="handleHistoryCommand">
                    <template #default>
                      <span class="history-more">
                        <el-icon>
                          <MoreFilled />
                        </el-icon>
                      </span>
                    </template>
                    <template #dropdown>
                      <el-dropdown-menu>
                        <el-dropdown-item class="history-dropdown-item"
                          :command="{ type: item.pinned ? 'unpin' : 'pin', id: item.id }">
                          <el-icon class="dropdown-item-icon">
                            <Top />
                          </el-icon>
                          {{ item.pinned ? '取消置顶' : '置顶' }}
                        </el-dropdown-item>
                        <el-dropdown-item class="history-dropdown-item" :command="{ type: 'rename', id: item.id }">
                          <el-icon class="dropdown-item-icon">
                            <EditPen />
                          </el-icon>
                          重命名
                        </el-dropdown-item>
                        <el-dropdown-item class="history-dropdown-item danger" divided
                          :command="{ type: 'delete', id: item.id }">
                          <el-icon class="dropdown-item-icon">
                            <Delete />
                          </el-icon>
                          删除
                        </el-dropdown-item>
                      </el-dropdown-menu>
                    </template>
                  </el-dropdown>
                </div>
                <div class="title">
                  <el-tag v-if="item.pinned" size="small" type="warning" class="pin-tag">置顶</el-tag>
                  {{ item.title }}
                </div>
                <div class="time">{{ formatTime(item.updatedAt) }}</div>
              </div>
            </el-scrollbar>
            <!-- 无历史记录时展示空状态 -->
            <div v-else class="history-empty">
              <el-empty description="暂无历史记录" />
            </div>
          </div>
          <!-- 折叠/展开控制按钮 -->
          <div class="history-toggle" :title="isHistoryCollapsed ? '展开历史对话' : '收起历史对话'" @click="toggleHistoryPanel">
            <el-icon v-if="isHistoryCollapsed">
              <DArrowRight />
            </el-icon>
            <el-icon v-else>
              <DArrowLeft />
            </el-icon>
          </div>
        </div>

        <!-- 右侧聊天区域 -->
        <div class="chat-panel">
          <!-- 当前会话消息列表 -->
          <div class="chat-window" v-if="currentConversation">
            <div v-for="(message, index) in currentConversation.messages" :key="index" class="chat-row"
              :class="`chat-row-${message.role}`">
              <div class="chat-avatar">
                <img :src="message.role === 'assistant' ? aiAvatar : userAvatar"
                  :alt="message.role === 'assistant' ? 'AI助手' : '我'" />
              </div>
              <div class="chat-message" @contextmenu.prevent="copyMessageContent(message.content)">
                {{ message.content }}
              </div>
            </div>
          </div>
          <!-- 没有激活会话时提示用户 -->
          <el-empty v-else description="请选择或新建对话" />

          <!-- 输入区域：支持禁用、清除 -->
          <div class="input-area">
            <el-input v-model="question" type="textarea" :rows="3" :disabled="!currentConversation"
              placeholder="请输入想咨询的问题" @keydown="handleInputKeydown" />
            <el-button type="primary" :disabled="!question.trim() || !currentConversation" class="send-btn"
              @click="sendQuestion">
              发送
            </el-button>
          </div>
        </div>
      </div>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import aiAvatar from '@/assets/AIAssistant/AI_assistant.png'
import userAvatar from '@/assets/AIAssistant/me.png'
import { DArrowLeft, DArrowRight, EditPen, Delete, MoreFilled, Plus, Top } from '@element-plus/icons-vue'

interface ChatMessage {
  role: 'assistant' | 'user'
  content: string
}

interface Conversation {
  id: number
  title: string
  createdAt: number
  updatedAt: number
  pinned: boolean
  saved: boolean
  messages: ChatMessage[]
}

type HistoryCommand = {
  type: 'rename' | 'pin' | 'unpin' | 'delete'
  id: number
}

// 生成默认欢迎语，所有新会话以该消息开头，避免空白
const createWelcomeMessage = (): ChatMessage => ({
  role: 'assistant',
  content: '您好，我是您的AI助手，可以为您提供农事建议、病虫害诊断和设备维护提示。'
})

/**
 * 创建一个新的会话实例，每次点击“新建对话”或系统需要默认会话时调用。
 * 默认不会立即加入历史列表，需在首次发送消息后持久化。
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

const conversations = ref<Conversation[]>([])
const activeConversation = ref<Conversation | null>(null)
const isHistoryCollapsed = ref(false)
const question = ref('')

const startNewConversation = (title?: string) => {
  const newConversation = createConversation(title)
  activeConversation.value = newConversation
  question.value = ''
  return newConversation
}

// 列表展示使用的排序结果，置顶优先，其次按最近更新时间倒序
const orderedConversations = computed(() => {
  return [...conversations.value].sort((a, b) => {
    if (a.pinned !== b.pinned) {
      return a.pinned ? -1 : 1
    }
    return b.updatedAt - a.updatedAt
  })
})

const activeConversationId = computed(() => activeConversation.value?.id ?? null)
const currentConversation = computed(() => activeConversation.value)

const initConversation = () => {
  startNewConversation('默认对话')
}

initConversation()

const handleNewConversation = () => {
  startNewConversation()
}

/**
 * 处理用户点击“发送”按钮或按回车发送问题。
 * 逻辑：校验输入 -> 没激活会话则新建 -> 追加用户消息 -> 生成占位回复 -> 更新时间 -> 持久化。
 */
const sendQuestion = () => {
  const trimmed = question.value.trim()
  if (!trimmed) return

  const conversation = currentConversation.value || startNewConversation()
  if (!conversation) return

  conversation.messages.push({
    role: 'user',
    content: trimmed
  })

  // 占位回复：后续这里变成真实的 AI 调用
  conversation.messages.push({
    role: 'assistant',
    content: '您的问题已收到，AI 模型正在分析，稍后会给出针对性的建议。'
  })

  conversation.updatedAt = Date.now()
  updateConversationTitle(conversation, trimmed)
  persistConversation(conversation, trimmed)
  question.value = ''
}

const handleInputKeydown = (event: KeyboardEvent) => {
  if (event.key !== 'Enter' || event.shiftKey) {
    return
  }
  event.preventDefault()
  sendQuestion()
}

const fallbackCopy = (text: string) => {
  if (typeof document === 'undefined') {
    throw new Error('document is not available')
  }
  const textarea = document.createElement('textarea')
  textarea.value = text
  textarea.setAttribute('readonly', 'true')
  textarea.style.position = 'fixed'
  textarea.style.left = '-9999px'
  document.body.appendChild(textarea)
  textarea.select()
  document.execCommand('copy')
  document.body.removeChild(textarea)
}

const copyMessageContent = async (content: string) => {
  const text = content ?? ''
  if (!text) return
  try {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text)
    } else {
      fallbackCopy(text)
    }
    ElMessage.success('内容已复制')
  } catch {
    try {
      fallbackCopy(text)
      ElMessage.success('内容已复制')
    } catch (error) {
      ElMessage.error('复制失败，请手动复制')
    }
  }
}

/**
 * 如果会话标题尚未由用户设置，则按第一条输入动态命名。
 */
const updateConversationTitle = (conversation: Conversation, message: string) => {
  if (!conversation) return
  const defaultPrefix = '新对话'
  if (conversation.title.startsWith(defaultPrefix)) {
    conversation.title = message.length > 16 ? `${message.slice(0, 16)}...` : message
  }
}

/**
 * 截取前 8 个字作为会话名，若不足则直接使用全部，再补“...”提示。
 */
const buildTitleFromMessage = (message: string) => {
  const base = message.trim().slice(0, 8) || '新会话'
  return `${base}...`
}

/**
 * 首次发送后才将会话保存到历史列表，避免展示空会话。
 */
const persistConversation = (conversation: Conversation, firstMessage: string) => {
  if (conversation.saved) return
  conversation.saved = true
  conversation.title = buildTitleFromMessage(firstMessage)
  conversations.value = [conversation, ...conversations.value]
}

const selectConversation = (id: number) => {
  if (activeConversationId.value === id) return
  const target = findConversation(id)
  if (!target) return
  activeConversation.value = target
  question.value = ''
}

// 折叠按钮位于历史面板右侧，便于收起目录节省空间
const toggleHistoryPanel = () => {
  isHistoryCollapsed.value = !isHistoryCollapsed.value
}

const handleHistoryCommand = (command: HistoryCommand) => {
  if (!command) return
  if (command.type === 'rename') {
    renameConversation(command.id)
  } else if (command.type === 'pin') {
    pinConversation(command.id)
  } else if (command.type === 'unpin') {
    unpinConversation(command.id)
  } else if (command.type === 'delete') {
    confirmDeleteConversation(command.id)
  }
}

const findConversation = (id: number) => conversations.value.find((item) => item.id === id)

const renameConversation = async (id: number) => {
  const target = findConversation(id)
  if (!target) return
  try {
    const { value } = await ElMessageBox.prompt('请输入新的对话名称', '重命名', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      inputValue: target.title,
      inputPlaceholder: '例如：地块A喷灌策略',
      inputValidator: (val: string) => (val?.trim() ? true : '名称不能为空')
    })
    target.title = value.trim()
  } catch {
    // 用户取消
  }
}

const pinConversation = (id: number) => {
  const target = findConversation(id)
  if (!target) return
  target.pinned = true
  target.updatedAt = Date.now()
}

const unpinConversation = (id: number) => {
  const target = findConversation(id)
  if (!target) return
  target.pinned = false
  target.updatedAt = Date.now()
}

const confirmDeleteConversation = async (id: number) => {
  try {
    await ElMessageBox.confirm('删除后将无法恢复，是否继续？', '提示', {
      confirmButtonText: '删除',
      cancelButtonText: '取消',
      type: 'warning'
    })
    deleteConversation(id)
  } catch {
    // 用户取消
  }
}

const deleteConversation = (id: number) => {
  conversations.value = conversations.value.filter((item) => item.id !== id)

  // 没有会话时立即补一条默认记录，避免界面完全空白
  if (!conversations.value.length) {
    startNewConversation('默认对话')
    return
  }

  if (activeConversation.value?.id === id) {
    const next = orderedConversations.value[0] || startNewConversation()
    activeConversation.value = next
  }
}

// 将时间戳格式化为 11/26 14:44 的形式，方便在历史列表展示
const formatTime = (timestamp: number) => {
  return new Date(timestamp).toLocaleString('zh-CN', {
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  })
}
</script>

<style scoped>
.ai-assistant-page {
  height: 100%;
  display: flex;
  flex-direction: column;
}

.assistant-card {
  flex: 1;
  display: flex;
  flex-direction: column;
}

.assistant-body {
  display: flex;
  gap: 16px;
  margin-top: 12px;
  height: calc(100% - 60px);
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.card-header h2 {
  margin: 0;
  font-size: 20px;
}

.subtitle {
  margin: 4px 0 0;
  color: #909399;
  font-size: 13px;
}

.history-section {
  display: flex;
  align-items: stretch;
  position: relative;
}

.history-panel {
  width: 260px;
  border: 1px solid #ebeef5;
  border-radius: 8px;
  padding: 16px;
  display: flex;
  flex-direction: column;
  background-color: #fdfefe;
  transition: opacity 0.2s ease;
}

.history-section.collapsed .history-panel {
  opacity: 0;
  pointer-events: none;
}

.history-section.collapsed .history-toggle {
  margin-left: 0;
  border-radius: 6px;
}

.history-toggle {
  width: 16px;
  margin-left: 6px;
  border: 1px solid #ebeef5;
  border-radius: 6px;
  background-color: #f5f7fa;
  color: #909399;
  display: flex;
  align-items: center;
  justify-content: center;
  align-self: stretch;
  cursor: pointer;
  transition: background-color 0.2s, color 0.2s;
}

.history-toggle:hover {
  background-color: #ecf5ff;
  color: #409eff;
}

.history-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 12px;
}

.history-header h3 {
  margin: 0;
  font-size: 16px;
}

.history-header p {
  margin: 4px 0 0;
  color: #a0a3a9;
  font-size: 12px;
}

.history-list {
  flex: 1;
}

.history-empty {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
}

.history-item {
  padding: 12px;
  border-radius: 6px;
  cursor: pointer;
  border: 1px solid transparent;
  margin-bottom: 8px;
  transition: all 0.2s;
  position: relative;
  padding-right: 36px;
}

.history-item:hover {
  border-color: #dcdfe6;
  background-color: #f3f6f9;
}

.history-item.pinned {
  border-color: #f7ba2a;
  background-color: rgba(247, 186, 42, 0.12);
}

.history-item.active {
  border-color: #409eff;
  background-color: rgba(64, 158, 255, 0.12);
}

.history-item .title {
  font-weight: 600;
  color: #303133;
  display: flex;
  align-items: center;
  gap: 6px;
}

.history-item .time {
  font-size: 12px;
  color: #909399;
  margin-top: 4px;
}

.history-actions {
  position: absolute;
  top: 10px;
  right: 8px;
  z-index: 2;
}

.history-more {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  border-radius: 50%;
  color: #a8abb2;
  transition: background-color 0.2s, color 0.2s;
}

.history-more:hover {
  background-color: rgba(64, 158, 255, 0.1);
  color: #409eff;
}

.pin-tag {
  border-color: #f7ba2a;
  background-color: rgba(247, 186, 42, 0.15);
  color: #d48806;
}

.history-dropdown-item {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 120px;
  color: #303133;
}

.history-dropdown-item .dropdown-item-icon {
  color: #606266;
}

.history-dropdown-item.danger {
  color: #f56c6c;
}

.history-dropdown-item.danger .dropdown-item-icon {
  color: #f56c6c;
}

.chat-panel {
  flex: 1;
  display: flex;
  flex-direction: column;
}

.chat-window {
  flex: 1;
  border: 1px solid #ebeef5;
  border-radius: 6px;
  padding: 16px;
  overflow-y: auto;
  margin-bottom: 16px;
  background-color: #f8f9fb;
}

.chat-row {
  display: flex;
  align-items: flex-start;
  margin-bottom: 12px;
}

.chat-row-assistant {
  flex-direction: row;
}

.chat-row-user {
  flex-direction: row-reverse;
}

.chat-avatar {
  display: flex;
  flex-direction: column;
  align-items: center;
  min-width: 72px;
  color: #606266;
  font-size: 12px;
}

.chat-avatar img {
  width: 48px;
  height: 48px;
  border-radius: 50%;
  border: 2px solid #fff;
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.1);
  margin-bottom: 6px;
}

.chat-message {
  max-width: 80%;
  padding: 10px 14px;
  border-radius: 8px;
  background-color: #ffffff;
  line-height: 1.6;
  color: #303133;
}

.chat-row-user .chat-message {
  background-color: #409eff;
  color: #fff;
}

.input-area {
  border-top: 1px solid #ebeef5;
  padding-top: 16px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.send-btn {
  align-self: flex-end;
}
</style>
