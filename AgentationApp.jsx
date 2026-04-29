import React, { useState } from 'react';
import { useAgentation, useAgentationConfig } from './useAgentation';

// 完整的Agentation应用示例
const AgentationApp = () => {
  const config = useAgentationConfig();
  const {
    sessionId,
    isConnected,
    error,
    messages,
    handleSessionCreated,
    handleError,
    handleMessage,
    handleSessionEnded,
    sendMessage,
    clearError,
    resetSession,
  } = useAgentation(config.endpoint);

  const [inputMessage, setInputMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  // 发送消息处理
  const handleSendMessage = async () => {
    if (!inputMessage.trim()) return;

    setIsLoading(true);
    try {
      await sendMessage(inputMessage);
      setInputMessage('');
    } catch (err) {
      console.error('Failed to send message:', err);
    } finally {
      setIsLoading(false);
    }
  };

  // 处理Enter键发送
  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  return (
    <div className="agentation-app" style={styles.container}>
      <div style={styles.header}>
        <h1>Agentation AI Assistant</h1>
        <div style={styles.status}>
          状态: {isConnected ? 
            <span style={styles.connected}>已连接</span> : 
            <span style={styles.disconnected}>未连接</span>
          }
          {sessionId && <span style={styles.sessionId}>会话ID: {sessionId}</span>}
        </div>
      </div>

      {/* 错误显示 */}
      {error && (
        <div style={styles.error}>
          <strong>错误:</strong> {error.message}
          <button onClick={clearError} style={styles.clearButton}>清除</button>
        </div>
      )}

      {/* Agentation组件 */}
      <div style={styles.agentationWrapper}>
        <Agentation
          endpoint={config.endpoint}
          onSessionCreated={handleSessionCreated}
          onError={handleError}
          onMessage={handleMessage}
          onSessionEnded={handleSessionEnded}
          config={{
            apiKey: config.apiKey,
            timeout: config.timeout,
            retryAttempts: config.retryAttempts,
            theme: config.theme,
            language: config.language,
          }}
        />
      </div>

      {/* 消息历史 */}
      <div style={styles.messages}>
        <h3>消息历史</h3>
        <div style={styles.messageList}>
          {messages.length === 0 ? (
            <p style={styles.noMessages}>暂无消息</p>
          ) : (
            messages.map((msg, index) => (
              <div key={index} style={styles.message}>
                <strong>{msg.sender || 'AI'}:</strong> {msg.content}
                <small style={styles.timestamp}>
                  {new Date(msg.timestamp).toLocaleTimeString()}
                </small>
              </div>
            ))
          )}
        </div>
      </div>

      {/* 消息输入 */}
      <div style={styles.inputArea}>
        <textarea
          value={inputMessage}
          onChange={(e) => setInputMessage(e.target.value)}
          onKeyPress={handleKeyPress}
          placeholder="输入您的消息..."
          style={styles.textarea}
          disabled={!isConnected || isLoading}
        />
        <div style={styles.inputButtons}>
          <button
            onClick={handleSendMessage}
            disabled={!isConnected || !inputMessage.trim() || isLoading}
            style={styles.sendButton}
          >
            {isLoading ? '发送中...' : '发送'}
          </button>
          <button
            onClick={resetSession}
            style={styles.resetButton}
          >
            重置会话
          </button>
        </div>
      </div>
    </div>
  );
};

// 样式定义
const styles = {
  container: {
    maxWidth: '800px',
    margin: '0 auto',
    padding: '20px',
    fontFamily: 'Arial, sans-serif',
  },
  header: {
    marginBottom: '20px',
    borderBottom: '2px solid #eee',
    paddingBottom: '10px',
  },
  status: {
    fontSize: '14px',
    marginTop: '10px',
  },
  connected: {
    color: '#28a745',
    fontWeight: 'bold',
  },
  disconnected: {
    color: '#dc3545',
    fontWeight: 'bold',
  },
  sessionId: {
    marginLeft: '10px',
    color: '#6c757d',
    fontSize: '12px',
  },
  error: {
    backgroundColor: '#f8d7da',
    color: '#721c24',
    padding: '10px',
    borderRadius: '4px',
    marginBottom: '20px',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  clearButton: {
    backgroundColor: '#dc3545',
    color: 'white',
    border: 'none',
    padding: '5px 10px',
    borderRadius: '3px',
    cursor: 'pointer',
  },
  agentationWrapper: {
    marginBottom: '20px',
    padding: '20px',
    border: '1px solid #ddd',
    borderRadius: '8px',
    backgroundColor: '#f8f9fa',
  },
  messages: {
    marginBottom: '20px',
  },
  messageList: {
    maxHeight: '300px',
    overflowY: 'auto',
    border: '1px solid #ddd',
    borderRadius: '4px',
    padding: '10px',
  },
  noMessages: {
    color: '#6c757d',
    fontStyle: 'italic',
    textAlign: 'center',
  },
  message: {
    marginBottom: '10px',
    padding: '8px',
    backgroundColor: '#fff',
    borderRadius: '4px',
    boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
  },
  timestamp: {
    color: '#6c757d',
    fontSize: '11px',
    float: 'right',
  },
  inputArea: {
    border: '1px solid #ddd',
    borderRadius: '4px',
    padding: '10px',
  },
  textarea: {
    width: '100%',
    minHeight: '80px',
    border: '1px solid #ccc',
    borderRadius: '4px',
    padding: '8px',
    resize: 'vertical',
    fontSize: '14px',
  },
  inputButtons: {
    marginTop: '10px',
    display: 'flex',
    gap: '10px',
  },
  sendButton: {
    backgroundColor: '#007bff',
    color: 'white',
    border: 'none',
    padding: '8px 16px',
    borderRadius: '4px',
    cursor: 'pointer',
    fontSize: '14px',
  },
  resetButton: {
    backgroundColor: '#6c757d',
    color: 'white',
    border: 'none',
    padding: '8px 16px',
    borderRadius: '4px',
    cursor: 'pointer',
    fontSize: '14px',
  },
};

export default AgentationApp;