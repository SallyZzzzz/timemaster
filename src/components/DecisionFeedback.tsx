import React, { useState, useEffect } from 'react';
import { BottomSheet, ModalBtn, ModalTextarea, M } from './Modal';
import { DecisionRecord } from './MicroDecisionHelper';

interface Props {
  isOpen: boolean; decision: DecisionRecord | null;
  onClose: () => void;
  onFeedbackSaved: (decisionId: string, satisfaction: number, feedback: string) => void;
}

export const DecisionFeedback: React.FC<Props> = ({ isOpen, decision, onClose, onFeedbackSaved }) => {
  const [satisfaction, setSatisfaction] = useState(0);
  const [hovered, setHovered] = useState(0);
  const [feedback, setFeedback] = useState('');
  const [listening, setListening] = useState(false);

  useEffect(() => {
    if (isOpen) { setSatisfaction(0); setHovered(0); setFeedback(''); setListening(false); }
  }, [isOpen]);

  const handleSubmit = () => {
    if (!satisfaction || !decision) return;
    onFeedbackSaved(decision.id, satisfaction, feedback);
    onClose();
  };

  const startVoice = () => {
    const SR = (window as any).webkitSpeechRecognition || (window as any).SpeechRecognition;
    if (!SR) { alert('请使用 Chrome 浏览器以启用语音输入'); return; }
    const r = new SR(); r.lang = 'zh-CN'; r.continuous = false; r.interimResults = false;
    r.onstart = () => setListening(true);
    r.onresult = (e: any) => { setFeedback(p => p + e.results[0][0].transcript); setListening(false); };
    r.onerror = () => setListening(false);
    r.onend = () => setListening(false);
    r.start();
  };

  const labels = ['', '很不满意 😞', '不满意 😐', '还行 🙂', '满意 😊', '非常满意 🤩'];
  const display = hovered || satisfaction;

  return (
    <BottomSheet isOpen={isOpen} onClose={onClose}>
      <div style={{ padding: '8px 24px 24px' }}>
        {/* 头部 */}
        <div style={{ textAlign: 'center', marginBottom: 20 }}>
          <div style={{ fontSize: 40, marginBottom: 6 }}>🎉</div>
          <h2 style={{ fontSize: 20, fontWeight: 700, color: M.text, margin: '0 0 8px' }}>这次体验如何？</h2>
          {/* 决策结果胶囊 */}
          <div style={{
            display: 'inline-flex', alignItems: 'center', gap: 6,
            padding: '6px 16px', borderRadius: 30,
            background: M.primary + '18', marginBottom: 4
          }}>
            <span style={{ fontSize: 16 }}>🎯</span>
            <span style={{ fontSize: 15, fontWeight: 600, color: M.primary }}>{decision?.selectedOption.text}</span>
          </div>
          <div style={{ fontSize: 12, color: M.muted, marginTop: 4 }}>{decision?.question}</div>
        </div>

        {/* 星级评分 */}
        <div style={{ textAlign: 'center', marginBottom: 20 }}>
          <div style={{ display: 'flex', justifyContent: 'center', gap: 8, marginBottom: 8 }}>
            {[1,2,3,4,5].map(star => (
              <button key={star}
                onMouseEnter={() => setHovered(star)}
                onMouseLeave={() => setHovered(0)}
                onClick={() => setSatisfaction(star)}
                style={{
                  background: 'none', border: 'none', cursor: 'pointer', padding: 0,
                  fontSize: star <= display ? 32 : 26,
                  filter: star <= display ? 'drop-shadow(0 0 5px #F7C9A3)' : 'grayscale(1) opacity(0.35)',
                  transform: star <= display ? 'scale(1.12)' : 'scale(1)',
                  transition: 'all 0.15s'
                }}
              >⭐</button>
            ))}
          </div>
          <div style={{
            fontSize: 14, fontWeight: 500, height: 20, transition: 'color 0.2s',
            color: satisfaction > 0 ? M.primary : M.muted
          }}>
            {labels[display] || '点击星星评分'}
          </div>
        </div>

        {/* 文字反馈 + 语音按钮 */}
        <div style={{ marginBottom: 20 }}>
          <label style={{ display: 'block', fontSize: 14, color: M.muted, fontWeight: 500, marginBottom: 6 }}>
            文字备注（可选）
          </label>
          <div style={{ position: 'relative' }}>
            <ModalTextarea
              value={feedback}
              onChange={e => setFeedback(e.target.value)}
              placeholder="记录一下体验感受..."
              rows={3}
              style={{ paddingRight: 48 }}
            />
            {/* 麦克风按钮 */}
            <button
              onClick={startVoice} disabled={listening}
              style={{
                position: 'absolute', right: 10, bottom: 10,
                width: 32, height: 32, borderRadius: '50%', border: 'none',
                background: listening ? M.primary : M.primary + '20',
                color: listening ? '#fff' : M.primary,
                cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: 16, transition: 'all 0.2s',
                boxShadow: listening ? `0 0 0 4px ${M.primary}30` : 'none',
                animation: listening ? 'pulse 1s infinite' : 'none'
              }}
              title={listening ? '正在录音...' : '语音输入'}
            >
              {listening ? '🎙️' : '🎤'}
            </button>
          </div>
          {listening && (
            <div style={{ fontSize: 12, color: M.primary, marginTop: 4, fontWeight: 500 }}>
              🎙️ 正在监听，请说话...
            </div>
          )}
        </div>

        {/* 操作按钮 */}
        <div style={{ display: 'flex', gap: 10 }}>
          <ModalBtn variant="ghost" style={{ flex: 1 }} onClick={onClose}>跳过</ModalBtn>
          <ModalBtn
            variant="primary" disabled={satisfaction === 0}
            style={{ flex: 2, fontSize: 15, padding: '12px' }}
            onClick={handleSubmit}
          >
            💾 保存反馈
          </ModalBtn>
        </div>
      </div>
    </BottomSheet>
  );
};