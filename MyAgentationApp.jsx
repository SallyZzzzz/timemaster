import React from 'react';
import { Agentation } from 'agentation'; // 根据实际包导入调整

// 完整的可运行示例
const MyAgentationApp = () => {
  const handleSessionCreated = (sessionId) => {
    console.log("Session started:", sessionId);
    // 可以在这里添加更多逻辑
    alert(`新会话已创建: ${sessionId}`);
  };

  const handleError = (error) => {
    console.error("Agentation error:", error);
    alert(`发生错误: ${error.message || error}`);
  };

  const handleMessage = (message) => {
    console.log("Received message:", message);
  };

  const handleSessionEnded = (sessionId) => {
    console.log("Session ended:", sessionId);
    alert(`会话已结束: ${sessionId}`);
  };

  return (
    <div style={styles.container}>
      <h1 style={styles.title}>Agentation AI Assistant</h1>
      <p style={styles.status}>
        服务器地址: <code>http://localhost:4747</code>
      </p>
      
      {/* 您提供的 Agentation 组件配置 */}
      <div style={styles.agentationWrapper}>
        <Agentation
          endpoint="http://localhost:4747"
          onSessionCreated={(sessionId) => {
            console.log("Session started:", sessionId);
            handleSessionCreated(sessionId);
          }}
          onError={handleError}
          onMessage={handleMessage}
          onSessionEnded={handleSessionEnded}
          // 可选的额外配置
          config={{
            theme: 'light',
            language: 'zh-CN',
            timeout: 30000
          }}
        />
      </div>

      <div style={styles.info}>
        <h3>使用说明:</h3>
        <ul>
          <li>服务器已在 localhost:4747 运行</li>
          <li>会话创建时会在控制台和弹窗中显示</li>
          <li>错误和消息会被记录到控制台</li>
          <li>按F12打开开发者工具查看详细日志</li>
        </ul>
      </div>
    </div>
  );
};

// 样式定义
const styles = {
  container: {
    maxWidth: '800px',
    margin: '20px auto',
    padding: '20px',
    fontFamily: 'Arial, sans-serif',
    backgroundColor: '#f5f5f5',
    borderRadius: '8px',
  },
  title: {
    color: '#333',
    textAlign: 'center',
    marginBottom: '20px',
  },
  status: {
    textAlign: 'center',
    color: '#666',
    marginBottom: '20px',
  },
  agentationWrapper: {
    backgroundColor: 'white',
    border: '1px solid #ddd',
    borderRadius: '8px',
    padding: '20px',
    marginBottom: '20px',
    minHeight: '300px',
  },
  info: {
    backgroundColor: '#e8f4f8',
    padding: '15px',
    borderRadius: '5px',
    border: '1px solid #b3d9e6',
  },
};

export default MyAgentationApp;