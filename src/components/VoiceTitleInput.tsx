import React, { useState, useCallback } from 'react';
import { M, ModalInput } from './Modal';
import { Capacitor } from '@capacitor/core';

// ── CSS 注入（录音中脉冲动画）──
const STYLE_ID = 'voice-input-style';
if (typeof document !== 'undefined' && !document.getElementById(STYLE_ID)) {
  const s = document.createElement('style');
  s.id = STYLE_ID;
  s.textContent = `
    @keyframes mic-pulse {
      0%, 100% { box-shadow: 0 0 0 0 rgba(0,201,167,0.5); }
      50%       { box-shadow: 0 0 0 6px rgba(0,201,167,0); }
    }
    .mic-recording { animation: mic-pulse 1s ease-in-out infinite; }
  `;
  document.head.appendChild(s);
}

const VOICE_COLOR = '#00C9A7';

// ── 原生插件调用 ──
async function callNativeSpeech(): Promise<string> {
  const { NativeSpeech } = await import('@capacitor/core').then(m => ({
    NativeSpeech: (m as any).registerPlugin('NativeSpeech') as any,
  }));
  const result = await NativeSpeech.start();
  return result.text as string;
}

interface VoiceTitleInputProps {
  value: string;
  onChange: (val: string) => void;
  placeholder?: string;
  autoFocus?: boolean;
  style?: React.CSSProperties;
}

export const VoiceTitleInput: React.FC<VoiceTitleInputProps> = ({
  value, onChange, placeholder = '输入事件标题', autoFocus, style,
}) => {
  const [recording, setRecording] = useState(false);
  const [errorTip, setErrorTip] = useState('');

  const isNative = Capacitor.isNativePlatform() ||
    (typeof (window as any).Capacitor !== 'undefined' &&
     (window as any).Capacitor.platform !== 'web');

  const handleVoice = useCallback(async () => {
    if (recording) return;
    setErrorTip('');

    if (isNative) {
      // APK：调原生插件弹系统语音输入
      setRecording(true);
      try {
        const text = await callNativeSpeech();
        if (text) onChange(text);
      } catch (err: any) {
        const msg = err?.message || String(err);
        if (msg !== 'no-speech' && msg !== 'cancelled') {
          setErrorTip(msg);
        }
      } finally {
        setRecording(false);
      }
    } else {
      // 浏览器：Web Speech API
      const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      if (!SR) { setErrorTip('浏览器不支持语音输入'); return; }
      const rec = new SR();
      rec.lang = 'zh-CN'; rec.interimResults = false; rec.maxAlternatives = 1;
      setRecording(true);
      rec.onresult = (e: any) => {
        const text = e.results[0][0].transcript;
        if (text) onChange(text);
      };
      rec.onerror = (e: any) => {
        if (e.error !== 'no-speech') setErrorTip(`语音识别失败（${e.error}）`);
      };
      rec.onend = () => setRecording(false);
      rec.start();
    }
  }, [recording, isNative, onChange]);

  return (
    <div style={{ position: 'relative' }}>
      <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
        <ModalInput
          value={value}
          onChange={e => onChange(e.target.value)}
          placeholder={placeholder}
          autoFocus={autoFocus}
          style={{ flex: 1, ...style }}
        />
        {/* 麦克风按钮 */}
        <button
          type="button"
          onClick={handleVoice}
          className={recording ? 'mic-recording' : ''}
          title="语音输入"
          style={{
            width: 40, height: 40, borderRadius: 12, flexShrink: 0,
            border: `1.5px solid ${recording ? VOICE_COLOR : M.border}`,
            background: recording ? VOICE_COLOR + '15' : M.surface,
            color: recording ? VOICE_COLOR : M.muted,
            cursor: 'pointer', fontSize: 18,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            transition: 'all 0.2s',
          }}
        >
          {recording ? '🔴' : '🎙️'}
        </button>
      </div>
      {/* 错误提示 */}
      {errorTip && (
        <div style={{
          marginTop: 6, fontSize: 11, color: M.error,
          padding: '4px 8px', background: M.error + '10',
          borderRadius: 6, lineHeight: 1.4,
        }}>
          ⚠️ {errorTip}
        </div>
      )}
    </div>
  );
};
