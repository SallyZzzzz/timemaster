import { useRef, useState, useCallback } from 'react';
import * as chrono from 'chrono-node';
import { Capacitor } from '@capacitor/core';
import { timeUtils } from '../types';

export interface VoiceParseResult {
  title: string;
  startTime: number;
  dateStr: string;
  rawText: string;
  confidence: 'high' | 'low';
}

export const isSpeechSupported = (): boolean => true; // 原生插件始终支持

function extractMinutes(date: Date): number {
  return date.getHours() * 60 + date.getMinutes();
}

function parseText(text: string): VoiceParseResult {
  const now = new Date();
  const results = chrono.zh.parse(text, now, { forwardDate: true });
  let title = text.trim();
  let startTime = timeUtils.getCurrentMinutes() + 60;
  let dateStr = '今天';
  let confidence: 'high' | 'low' = 'low';
  if (results.length > 0) {
    const best = results[0];
    const parsedDate = best.start.date();
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const pDay = new Date(parsedDate); pDay.setHours(0, 0, 0, 0);
    const diff = Math.round((pDay.getTime() - today.getTime()) / 86400000);
    dateStr = diff === 0 ? '今天' : diff === 1 ? '明天' : diff === -1 ? '昨天'
      : `${parsedDate.getMonth() + 1}/${parsedDate.getDate()}`;
    startTime = extractMinutes(parsedDate);
    confidence = 'high';
    title = (text.slice(0, best.index) + text.slice(best.index + best.text.length))
      .replace(/^[\s,，、。]+|[\s,，、。]+$/g, '').trim();
  }
  if (!title) title = text.trim();
  return { title, startTime, dateStr, rawText: text, confidence };
}

// ── 原生插件桥接（APK 环境）──
async function nativeSpeechStart(): Promise<string> {
  const { NativeSpeech } = await import('@capacitor/core').then(m => ({
    NativeSpeech: (m as any).registerPlugin('NativeSpeech') as any
  }));
  const result = await NativeSpeech.start();
  return result.text as string;
}

async function nativeSpeechStop(): Promise<void> {
  const { NativeSpeech } = await import('@capacitor/core').then(m => ({
    NativeSpeech: (m as any).registerPlugin('NativeSpeech') as any
  }));
  await NativeSpeech.stop();
}

async function nativeSpeechCancel(): Promise<void> {
  const { NativeSpeech } = await import('@capacitor/core').then(m => ({
    NativeSpeech: (m as any).registerPlugin('NativeSpeech') as any
  }));
  await NativeSpeech.cancel();
}

export function useVoiceEvent() {
  const [status, setStatus] = useState<'idle' | 'recording' | 'parsing' | 'error'>('idle');
  const [errorMsg, setErrorMsg] = useState('');
  // Web Speech API fallback refs
  const recognitionRef = useRef<any>(null);
  const resolveRef = useRef<((r: VoiceParseResult) => void) | null>(null);
  const rejectRef  = useRef<((e: Error) => void) | null>(null);
  const isNativeRef = useRef(false);

  const startRecording = useCallback((): Promise<VoiceParseResult> => {
    recognitionRef.current?.abort?.();
    recognitionRef.current = null;
    resolveRef.current = null;
    rejectRef.current  = null;
    setStatus('idle');
    setErrorMsg('');

    // 双重判断：isNativePlatform() + 检查插件是否可用
    const isNative = Capacitor.isNativePlatform() ||
      (typeof (window as any).Capacitor !== 'undefined' &&
       (window as any).Capacitor.platform !== 'web');
    isNativeRef.current = isNative;

    if (isNative) {
      // ── APK：用原生 Android SpeechRecognizer ──
      setStatus('recording');
      return nativeSpeechStart()
        .then(text => {
          setStatus('parsing');
          const result = parseText(text);
          setStatus('idle');
          return result;
        })
        .catch(err => {
          const msg = err?.message || String(err);
          if (msg === 'no-speech' || msg === 'cancelled') {
            setStatus('idle');
            throw new Error('no-speech');
          }
          if (msg === 'no-recognizer') {
            setStatus('error');
            const tip = '设备语音识别不可用，请在【小米：设置→更多设置→语言和输入法→语音输入】中开启语音引擎授权后重试';
            setErrorMsg(tip);
            throw new Error(tip);
          }
          setStatus('error');
          setErrorMsg(msg);
          throw new Error(msg);
        });
    } else {
      // ── 浏览器：Web Speech API ──
      if (!('SpeechRecognition' in window || 'webkitSpeechRecognition' in window)) {
        const msg = '当前浏览器不支持语音识别';
        setStatus('error'); setErrorMsg(msg);
        return Promise.reject(new Error(msg));
      }
      return new Promise<VoiceParseResult>((resolve, reject) => {
        resolveRef.current = resolve;
        rejectRef.current  = reject;
        const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
        const rec = new SR();
        recognitionRef.current = rec;
        rec.lang = 'zh-CN'; rec.interimResults = false;
        rec.maxAlternatives = 1; rec.continuous = true;
        rec.onresult = (e: any) => {
          const text = Array.from(e.results as any[]).map((r: any) => r[0].transcript).join('');
          if (!text.trim()) return;
          setStatus('parsing');
          const result = parseText(text);
          setStatus('idle');
          resolveRef.current?.(result);
          resolveRef.current = null; rejectRef.current = null;
        };
        rec.onerror = (e: any) => {
          if (e.error === 'no-speech') return;
          setStatus('error');
          const msg = e.error === 'not-allowed' ? '麦克风权限被浏览器拒绝'
            : e.error === 'network' ? '语音识别需要网络连接'
            : `语音识别失败（${e.error}）`;
          setErrorMsg(msg);
          rejectRef.current?.(new Error(msg));
          resolveRef.current = null; rejectRef.current = null;
        };
        rec.onend = () => {
          if (resolveRef.current) {
            setStatus('idle');
            rejectRef.current?.(new Error('no-speech'));
            resolveRef.current = null; rejectRef.current = null;
          }
        };
        rec.start();
        setStatus('recording');
      });
    }
  }, []);

  const stopRecording = useCallback(() => {
    if (isNativeRef.current) {
      nativeSpeechStop().catch(() => {});
    } else {
      recognitionRef.current?.stop();
    }
  }, []);

  const cancelRecording = useCallback(() => {
    if (isNativeRef.current) {
      nativeSpeechCancel().catch(() => {});
    } else {
      recognitionRef.current?.abort();
    }
    recognitionRef.current = null;
    resolveRef.current = null; rejectRef.current = null;
    setStatus('idle');
  }, []);

  return { status, errorMsg, startRecording, stopRecording, cancelRecording };
}