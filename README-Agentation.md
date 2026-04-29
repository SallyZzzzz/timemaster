# Agentation React 集成指南

基于您提供的 Agentation 组件配置，我为您创建了完整的 React 集成解决方案。

## 📁 文件结构

```
├── AgentationIntegration.jsx   # 基础组件集成示例
├── AgentationApp.jsx          # 完整应用示例
├── useAgentation.js           # 自定义Hook
├── .env.example              # 环境配置模板
└── README-Agentation.md       # 本文档
```

## 🚀 快速开始

### 1. 环境配置

复制 `.env.example` 为 `.env` 并配置：

```bash
# 基础配置
REACT_APP_AGENTATION_ENDPOINT=http://localhost:4747
REACT_APP_AGENTATION_API_KEY=your_api_key_here

# 可选配置
REACT_APP_AGENTATION_TIMEOUT=30000
REACT_APP_AGENTATION_RETRY_ATTEMPTS=3
REACT_APP_AGENTATION_THEME=light
REACT_APP_AGENTATION_LANGUAGE=zh-CN
```

### 2. 安装依赖

```bash
# 如果还没有安装 Node.js，请先安装
npm install react react-dom

# 安装 Agentation（根据官方文档）
npm install agentation
# 或者
npm install agentation-mcp
```

### 3. 基础使用

```jsx
import React from 'react';
import { Agentation } from 'agentation'; // 根据实际包名调整

const MyApp = () => {
  const handleSessionCreated = (sessionId) => {
    console.log("Session started:", sessionId);
  };

  return (
    <Agentation
      endpoint="http://localhost:4747"
      onSessionCreated={handleSessionCreated}
    />
  );
};
```

## 🎯 高级使用

### 使用自定义Hook

```jsx
import React from 'react';
import { useAgentation, useAgentationConfig } from './useAgentation';

const AdvancedApp = () => {
  const config = useAgentationConfig();
  const {
    sessionId,
    isConnected,
    error,
    messages,
    handleSessionCreated,
    sendMessage,
  } = useAgentation(config.endpoint);

  return (
    <div>
      <p>连接状态: {isConnected ? '已连接' : '未连接'}</p>
      {sessionId && <p>会话ID: {sessionId}</p>}
      
      <Agentation
        endpoint={config.endpoint}
        onSessionCreated={handleSessionCreated}
        // ... 其他配置
      />
    </div>
  );
};
```

### 完整功能应用

使用 `AgentationApp.jsx` 获得完整的功能：

- ✅ 会话管理
- ✅ 消息历史
- ✅ 错误处理
- ✅ 状态显示
- ✅ 消息发送
- ✅ 会话重置

## 🔧 API 参考

### Agentation 组件属性

```jsx
<Agentation
  endpoint="http://localhost:4747"           // 必需：服务器端点
  onSessionCreated={(sessionId) => {...}}    // 会话创建回调
  onError={(error) => {...}}                 // 错误处理回调
  onMessage={(message) => {...}}             // 消息接收回调
  onSessionEnded={(sessionId) => {...}}      // 会话结束回调
  config={{
    apiKey: "your-api-key",                  // API密钥
    timeout: 30000,                          // 超时时间
    retryAttempts: 3,                        // 重试次数
    theme: "light",                          // 主题
    language: "zh-CN"                        // 语言
  }}
/>
```

### useAgentation Hook

```javascript
const {
  // 状态
  sessionId,        // 当前会话ID
  isConnected,      // 连接状态
  error,           // 错误信息
  messages,        // 消息历史

  // 事件处理器
  handleSessionCreated,
  handleError,
  handleMessage,
  handleSessionEnded,

  // 方法
  sendMessage,     // 发送消息
  clearError,      // 清除错误
  resetSession,    // 重置会话
} = useAgentation(endpoint);
```

## 🎨 样式定制

您可以通过以下方式定制样式：

### 1. CSS类名

```css
.agentation-container {
  max-width: 800px;
  margin: 0 auto;
}

.agentation-wrapper {
  border: 1px solid #ddd;
  border-radius: 8px;
  padding: 20px;
}
```

### 2. 内联样式

在组件中直接修改 `styles` 对象。

### 3. 主题配置

通过环境变量设置主题：

```bash
REACT_APP_AGENTATION_THEME=dark
```

## 🔍 故障排除

### 常见问题

1. **连接失败**
   ```
   错误: Failed to connect to http://localhost:4747
   解决: 确保 Agentation 服务器正在运行
   ```

2. **会话创建失败**
   ```
   错误: Session creation failed
   解决: 检查API密钥和网络连接
   ```

3. **消息发送失败**
   ```
   错误: Failed to send message
   解决: 确保会话已建立且网络正常
   ```

### 调试模式

启用调试模式：

```bash
REACT_APP_DEBUG=true
```

这将在控制台输出详细的调试信息。

## 📚 相关资源

- [Agentation 官方文档](https://www.agentation.com/docs)
- [React Hook 最佳实践](https://reactjs.org/docs/hooks-rules.html)
- [环境变量配置](https://create-react-app.dev/docs/adding-custom-environment-variables/)

## 🤝 贡献

欢迎提交 Issue 和 Pull Request 来改进这个集成方案！

---

**版本**: v1.0.0  
**创建时间**: 2026年3月23日  
**适用于**: React 16.8+ (需要 Hooks 支持)