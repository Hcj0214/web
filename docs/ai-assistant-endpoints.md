# AI 助手页面接口说明

## 1. 适用范围

本文档列出 src/views/aiAssistant/index.vue 页面当前使用到的全部接口，便于直接交付后端。现阶段仅有一个接口，如增加新接口请继续在此补充。

## 2. 接口概览

| 序号 | 接口用途    | 方法 | URL                    |
| ---- | ----------- | ---- | ---------------------- |
| 1    | AI 对话接口 | POST | /api/ai/assistant/chat |

## 3. /api/ai/assistant/chat

### 3.1 功能

根据用户输入的问题以及现有会话上下文，返回 AI 生成的回答、推荐追问和可选的 token 统计信息。前端调用封装见 src/api/aiAssistant.ts，业务逻辑位于 src/views/aiAssistant/index.vue。

### 3.2 请求说明

- Method：POST
- Auth：Bearer Token（沿用平台鉴权，axios 拦截器已统一处理）
- Timeout：30s
- Content-Type：application/json;charset=utf-8

#### 请求体示例

`{
  "conversationId": "conv_8f52d3...",
  "prompt": "为什么水稻叶片会发黄？",
  "history": [
    { "role": "assistant", "content": "您好，我是您的农事 AI 助手...", "messageId": "msg_welcome", "timestamp": 1720392512000 },
    { "role": "user", "content": "贵州最近天气怎么样？", "messageId": "msg_u_1", "timestamp": 1720392528000 }
  ],
  "metadata": {
    "project": "crop-agent-web",
    "source": "ai-assistant",
    "locale": "zh-CN"
  }
}`
字段说明：

- conversationId：可选。首次提问为空，后端生成后返回；前端会保存并在后续请求中携带，以保证上下文衔接。
- prompt：必填，当前这一条用户输入。
- history：历史消息列表，包含
  role（user/assistant）、content、messageId、 imestamp。
- metadata：可扩展上下文（项目、来源、语言等）。

### 3.3 响应说明

`{
  "conversationId": "conv_8f52d3...",
  "messageId": "msg_a_1",
  "answer": "结合近 7 天的气象与病虫害数据...",
  "suggestions": [
    "如何监测灌溉水位？",
    "需要补充哪种肥料？"
  ],
  "usage": {
    "totalTokens": 864,
    "promptTokens": 412,
    "completionTokens": 452
  },
  "latencyMs": 1350
}`
字段说明：

- conversationId：必须回传。若前端未提供，后端需生成后返回。
- messageId：本次 AI 回复的唯一 ID。
- answer：展示给用户的文本（可为 Markdown）。
- suggestions：可选，推荐追问列表。
- usage：可选，token 统计信息。
- latencyMs：可选，接口耗时（毫秒）。

### 3.4 错误约定

| HTTP | 场景           | 示例                                                       |
| ---- | -------------- | ---------------------------------------------------------- |
| 400  | 参数校验失败   | { "code": "INVALID_PROMPT", "message": "prompt is empty" } |
| 401  | 鉴权失败       | { "code": "UNAUTHORIZED", "message": "token expired" }     |
| 429  | 触发限流       | { "code": "RATE_LIMIT", "message": "try again later" }     |
| 500  | 模型或服务异常 | { "code": "AI_ERROR", "message": "service error" }         |

前端会直接展示 message 字段，建议同时返回 raceId 便于排查。

### 3.5 调用流程

1. 首次提问：conversationId 为空。
2. 后端生成 conversationId / messageId 并返回 answer。
3. 前端缓存会话 ID，后续提问会携带，后端即可延续上下文。

---

目前 AI 助手页面只依赖上述接口，若新增功能请在本文件继续补充。
