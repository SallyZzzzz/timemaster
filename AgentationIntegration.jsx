import React from 'react';

// Agentation React组件集成示例
const AgentationIntegration = () => {
  // 处理会话创建
  const handleSessionCreated = (sessionId) => {
    console.log("Session started:", sessionId);
    // 这里可以添加更多会话创建后的逻辑
    // 例如：保存sessionId到状态管理、显示通知等
  };

  return (
    <div className="agentation-container">
      <h2>Agentation AI Assistant</h2>
      
      {/* Agentation组件配置 */}
      <Agentation
        endpoint="http://localhost:4747"
        onSessionCreated={handleSessionCreated}
        // 可以添加更多配置选项
        config={{
          // 可能的配置选项
          apiKey: process.env.REACT_APP_AGENTATION_API_KEY,
          timeout: 30000,
          retryAttempts: 3,
          theme: 'light', // 或 'dark'
          language: 'zh-CN',
        }}
        // 其他事件处理器
        onError={(error) => {
          console.error("Agentation error:", error);
        }}
        onMessage={(message) => {
          console.log("Received message:", message);
        }}
        onSessionEnded={(sessionId) => {
          console.log("Session ended:", sessionId);
        }}
      />
    </div>
  );
};

export default AgentationIntegration;