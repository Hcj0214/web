<template>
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

      <div class="assistant-body">
        <div class="history-panel">
          <div class="history-header">
            <div>
              <h3>历史对话</h3>
            </div>
            <el-button type="primary" size="small" :icon="Plus" @click="startNewConversation">
              新建对话
            </el-button>
          </div>
          <el-scrollbar class="history-list">
            <div v-for="item in conversations" :key="item.id" class="history-item"
              :class="{ active: item.id === activeConversationId }" @click="selectConversation(item.id)">
              <div class="history-actions">
                <el-dropdown trigger="click" @command="handleHistoryCommand">
                  <el-tooltip content="更多" placement="top">
                    <span class="history-more" @click.stop>
                      <el-icon>
                        <MoreFilled />
                      </el-icon>
                    </span>
                  </el-tooltip>
                  <template #dropdown>
                    <el-dropdown-menu>
                      <el-dropdown-item class="history-dropdown-item" :command="{ type: 'pin', id: item.id }">
                        <el-icon class="dropdown-item-icon">
                          <Top />
                        </el-icon>
                        置顶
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
              <div class="title">{{ item.title }}</div>
              <div class="time">{{ formatTime(item.updatedAt) }}</div>
            </div>
          </el-scrollbar>
        </div>

        <div class="chat-panel">
          <div class="chat-window" v-if="currentConversation">
            <div v-for="(message, index) in currentConversation.messages" :key="index" class="chat-row"
              :class="`chat-row-${message.role}`">
              <div class="chat-avatar">
                <img :src="message.role === 'assistant' ? aiAvatar : userAvatar"
                  :alt="message.role === 'assistant' ? 'AI助手' : '我'" />
              </div>
              <div class="chat-message">
                {{ message.content }}
              </div>
            </div>
          </div>
          <el-empty v-else description="请选择或新建对话" />

          <div class="input-area">
            <el-input v-model="question" type="textarea" :rows="3" :disabled="!currentConversation"
              placeholder="请输入想咨询的问题" />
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
import { ElMessageBox } from 'element-plus'
import aiAvatar from '@/assets/AIAssistant/AI_assistant.png'
import userAvatar from '@/assets/AIAssistant/me.png'
import { EditPen, Delete, MoreFilled, Plus, Top } from '@element-plus/icons-vue'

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
  messages: ChatMessage[]
}

type HistoryCommand = {
  type: 'rename' | 'pin' | 'delete'
  id: number
}

const createWelcomeMessage = (): ChatMessage => ({
  role: 'assistant',
  content: '您好，我是您的AI助手，可以为您提供农事建议、病虫害诊断和设备维护提示。'
})

const createConversation = (title?: string): Conversation => {
  const timestamp = Date.now()
  return {
    id: timestamp,
    title: title || `新对话 ${conversations.value.length + 1}`,
    createdAt: timestamp,
    updatedAt: timestamp,
    pinned: false,
    messages: [createWelcomeMessage()]
  }
}

const conversations = ref<Conversation[]>([])
const activeConversationId = ref<number | null>(null)

const sortConversations = () => {
  conversations.value = [...conversations.value].sort((a, b) => {
    if (a.pinned !== b.pinned) {
      return a.pinned ? -1 : 1
    }
    return b.updatedAt - a.updatedAt
  })
}

const initConversation = () => {
  const initial = createConversation('默认对话')
  conversations.value = [initial]
  activeConversationId.value = initial.id
  sortConversations()
}

initConversation()

const currentConversation = computed(() =>
  conversations.value.find((item) => item.id === activeConversationId.value) || null
)

const question = ref('')

const sendQuestion = () => {
  const trimmed = question.value.trim()
  const conversation = currentConversation.value
  if (!trimmed || !conversation) return

  conversation.messages.push({
    role: 'user',
    content: trimmed
  })

  // 占位回复：后续可替换为真实的 AI 调用
  conversation.messages.push({
    role: 'assistant',
    content: '您的问题已收到，AI 模型正在分析，稍后会给出针对性的建议。'
  })

  conversation.updatedAt = Date.now()
  updateConversationTitle(conversation, trimmed)
  question.value = ''
  sortConversations()
}

const updateConversationTitle = (conversation: Conversation, message: string) => {
  if (!conversation) return
  const defaultPrefix = '新对话'
  if (conversation.title.startsWith(defaultPrefix)) {
    conversation.title = message.length > 16 ? `${message.slice(0, 16)}...` : message
  }
}

const startNewConversation = () => {
  const newConversation = createConversation()
  conversations.value = [newConversation, ...conversations.value]
  activeConversationId.value = newConversation.id
  question.value = ''
  sortConversations()
}

const selectConversation = (id: number) => {
  if (activeConversationId.value === id) return
  activeConversationId.value = id
  question.value = ''
}

const handleHistoryCommand = (command: HistoryCommand) => {
  if (!command) return
  if (command.type === 'rename') {
    renameConversation(command.id)
  } else if (command.type === 'pin') {
    pinConversation(command.id)
  } else if (command.type === 'delete') {
    confirmDeleteConversation(command.id)
  }
}

const renameConversation = async (id: number) => {
  const target = conversations.value.find((item) => item.id === id)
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
    sortConversations()
  } catch {
    // 用户取消
  }
}

const pinConversation = (id: number) => {
  const target = conversations.value.find((item) => item.id === id)
  if (!target) return
  target.pinned = true
  target.updatedAt = Date.now()
  sortConversations()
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
  let nextList = conversations.value.filter((item) => item.id !== id)
  if (!nextList.length) {
    const fallback = createConversation('默认对话')
    conversations.value = [fallback]
    activeConversationId.value = fallback.id
    question.value = ''
    sortConversations()
    return
  }

  conversations.value = nextList
  sortConversations()

  if (activeConversationId.value === id) {
    activeConversationId.value = conversations.value[0]?.id || null
    question.value = ''
  }
}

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

.history-panel {
  width: 260px;
  border: 1px solid #ebeef5;
  border-radius: 8px;
  padding: 16px;
  display: flex;
  flex-direction: column;
  background-color: #fdfefe;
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

.history-item.active {
  border-color: #409eff;
  background-color: rgba(64, 158, 255, 0.12);
}

.history-item .title {
  font-weight: 600;
  color: #303133;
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
