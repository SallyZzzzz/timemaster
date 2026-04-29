import { useState, useEffect, useCallback } from 'react';

// 自定义Hook用于管理Agentation会话
export const useAgentation = (endpoint = 'http://localhost:4747') => {
  const [sessionId, setSessionId] = useState(null);
  const [isConnected, setIsConnected] = useState(false);
  const [error, setError] = useState(null);
  const [messages, setMessages] = useState([]);

  // 处理会话创建
  const handleSessionCreated = useCallback((newSessionId) => {
    console.log("Session started:", newSessionId);
    setSessionId(newSessionId);
    setIsConnected(true);
    setError(null);
  }, []);

  // 处理错误
  const handleError = useCallback((err) => {
    console.error("Agentation error:", err);
    setError(err);
    setIsConnected(false);
  }, []);

  // 处理消息
  const handleMessage = useCallback((message) => {
    console.log("Received message:", message);
    setMessages(prev => [...prev, message]);
  }, []);

  // 处理会话结束
  const handleSessionEnded = useCallback((endedSessionId) => {
    console.log("Session ended:", endedSessionId);
    setSessionId(null);
    setIsConnected(false);
  }, []);

  // 发送消息
  const sendMessage = useCallback(async (message) => {
    if (!isConnected || !sessionId) {
      throw new Error('Not connected to Agentation');
    }

    try {
      // 这里应该是实际的API调用
      const response = await fetch(`${endpoint}/api/chat`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          sessionId,
          message,
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to send message');
      }

      const result = await response.json();
      return result;
    } catch (err) {
      handleError(err);
      throw err;
    }
  }, [endpoint, isConnected, sessionId, handleError]);

  // 清除错误
  const clearError = useCallback(() => {
    setError(null);
  }, []);

  // 重置会话
  const resetSession = useCallback(() => {
    setSessionId(null);
    setIsConnected(false);
    setError(null);
    setMessages([]);
  }, []);

  return {
    // 状态
    sessionId,
    isConnected,
    error,
    messages,
    
    // 事件处理器
    handleSessionCreated,
    handleError,
    handleMessage,
    handleSessionEnded,
    
    // 方法
    sendMessage,
    clearError,
    resetSession,
  };
};

// Agentation配置Hook
export const useAgentationConfig = () => {
  const config = {
    endpoint: process.env.REACT_APP_AGENTATION_ENDPOINT || 'http://localhost:4747',
    apiKey: process.env.REACT_APP_AGENTATION_API_KEY,
    timeout: parseInt(process.env.REACT_APP_AGENTATION_TIMEOUT) || 30000,
    retryAttempts: parseInt(process.env.REACT_APP_AGENTATION_RETRY_ATTEMPTS) || 3,
    theme: process.env.REACT_APP_AGENTATION_THEME || 'light',
    language: process.env.REACT_APP_AGENTATION_LANGUAGE || 'zh-CN',
    debug: process.env.REACT_APP_DEBUG === 'true',
  };

  return config;
};