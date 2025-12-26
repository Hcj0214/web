# AI 问答系统后端接口文档（JWT 版）

## 1. 全局说明
- Base URL：`http://<服务器IP>:8000`
- 认证：所有请求需在 Header 携带 `Authorization: Bearer <jwtToken>`（注意 Bearer 后空格）
- Token 会被解析出 `sub`（用户 ID）与 `identity`（角色）用于数据隔离
- 通用 Content-Type：`application/json;charset=utf-8`；上传接口使用 `multipart/form-data`

## 2. 接口一览
| 场景                 | Method | URL                                              | 说明                     |
| -------------------- | ------ | ------------------------------------------------ | ------------------------ |
| 发送消息（流式+图片） | POST   | `/chat/stream`                                   | 文本+单/多图上传，SSE流  |
| 获取会话列表         | GET    | `/conversations`                                 | 左侧会话列表             |
| 获取消息详情         | GET    | `/conversations/{conversation_id}/messages`      | 某会话历史消息           |
| 删除会话             | DELETE | `/conversations/{conversation_id}`               | 删除会话及其全部消息     |

## 3. 详细说明

### 3.1 POST `/chat/stream`
- 功能：发送文本和图片，实时返回回答（SSE 文本流）
- 请求头：`Authorization: Bearer <jwtToken>`
- Content-Type：`multipart/form-data`
- FormData 字段：
  - `query`：必填，本次提问
  - `conversation_id`：可选，继续已有会话时传入
  - `images`：可选，支持多张，字段名重复追加
- 响应：
  - 类型：`text/event-stream`，纯文本 chunk，收到一个 chunk 显示一个
  - 响应头：`X-Conversation-ID` 返回本次会话 ID

### 3.2 GET `/conversations`
- 功能：获取会话列表
- 响应示例：
```json
[
  { "id": 105, "title": "如何学习Python", "created_at": "2023-12-25T10:00:00" },
  { "id": 101, "title": "图片分析记录", "created_at": "2023-12-24T15:30:00" }
]
```

### 3.3 GET `/conversations/{conversation_id}/messages`
- 功能：获取指定会话的历史消息
- 响应示例：
```json
[
  {
    "id": 201,
    "role": "user",
    "content": "帮我看图",
    "images": [{ "url": "https://cos.example.com/1.jpg" }],
    "created_at": "..."
  },
  {
    "id": 202,
    "role": "assistant",
    "content": "这是一只猫...",
    "images": [],
    "created_at": "..."
  }
]
```

### 3.4 DELETE `/conversations/{conversation_id}`
- 功能：删除指定会话及其消息
- 响应示例：
```json
{ "status": "success" }
```

## 4. 前端调用示例（fetch）
```js
// 发送聊天（需传入登录后的 jwtToken）
async function sendChat(text, convId, fileList, jwtToken) {
  const formData = new FormData();
  formData.append('query', text);
  if (convId) formData.append('conversation_id', convId);
  if (fileList) {
    for (let i = 0; i < fileList.length; i++) {
      formData.append('images', fileList[i]);
    }
  }

  const response = await fetch('http://<服务器IP>:8000/chat/stream', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${jwtToken}` // 务必带上 Bearer
    },
    body: formData
  });

  const newConvId = response.headers.get('X-Conversation-ID'); // 会话 ID
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    console.log(decoder.decode(value)); // 实时输出文字
  }
  return newConvId;
}
```
