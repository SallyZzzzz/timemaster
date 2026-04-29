import React, { useState, useCallback } from 'react';
import { Event, EventType, timeUtils, getRandomEncouragement, getEventTextColor } from '../types';
import { theme } from '../theme';
import { DecisionRecord } from './MicroDecisionHelper';

interface EventTimelineProps {
  events: Event[];
  decisions?: DecisionRecord[];
  eventTypes?: EventType[];
  onEventMove: (eventId: string, newStartTime: number) => void;
  onEventComplete: (eventId: string) => void;
  onEventSkip: (eventId: string) => void;
  onEventPostpone: (eventId: string) => void;
  onAddEvent: (startTime: number) => void;
  onEditEvent: (event: Event) => void;
  onOpenDecision?: (eventId: string, eventTitle: string) => void;
  onDeleteDecision?: (decisionId: string) => void;
}

interface TimeSlot {
  startTime: number;
  endTime: number;
  events: Event[];
  isEmpty: boolean;
}

// 历史决策记录渲染函数（独立于组件，避免 IIFE 在 TSX 中的语法问题）
function renderEventDecisions(
  eventId: string,
  decisions: DecisionRecord[],
  confirmDelDecision: string | null,
  onDeleteDecision: ((id: string) => void) | undefined,
  setConfirmDelDecision: (id: string | null) => void
) {
  const eventDecisions = decisions
    .filter(d => d.eventId === eventId)
    .sort((a, b) => b.timestamp - a.timestamp);
  if (eventDecisions.length === 0) return null;

  const bestDecision = [...eventDecisions]
    .filter(d => d.satisfaction)
    .sort((a, b) => (b.satisfaction || 0) - (a.satisfaction || 0))[0];
  const bestOptionText = bestDecision?.selectedOption?.text;

  return (
    <div
      className="mt-3 p-3 rounded-lg"
      style={{ backgroundColor: '#9b59b620', borderRadius: 12 }}
      onClick={e => e.stopPropagation()}
    >
      <div className="text-xs font-semibold mb-2" style={{ color: '#7b2fa8' }}>
        🗂 历史决策记录（{eventDecisions.length} 次）
      </div>
      <div className="space-y-1.5">
        {eventDecisions.slice(0, 3).map(d => (
          <div
            key={d.id}
            className="flex items-center justify-between px-3 py-1.5 rounded-full"
            style={{
              backgroundColor: d.selectedOption.text === bestOptionText ? '#FFD70022' : '#fff',
              border: d.selectedOption.text === bestOptionText ? '1.5px solid #FFD700' : 'none'
            }}
          >
            <div className="flex items-center gap-1.5 min-w-0 flex-1">
              {d.selectedOption.text === bestOptionText && <span className="text-xs flex-shrink-0">👑</span>}
              <span className="text-xs font-medium truncate" style={{ color: '#2E3A3A' }}>
                {d.selectedOption.text}
              </span>
            </div>
            <div className="flex items-center gap-1.5 flex-shrink-0 ml-2">
              {d.satisfaction
                ? <span className="text-xs" style={{ color: '#FFD700' }}>{'⭐'.repeat(d.satisfaction)}</span>
                : <span className="text-xs" style={{ color: '#9EADB0' }}>未评分</span>
              }
              {onDeleteDecision && (
                confirmDelDecision === d.id ? (
                  <div className="flex items-center gap-1">
                    <button
                      onClick={e => { e.stopPropagation(); onDeleteDecision(d.id); setConfirmDelDecision(null); }}
                      style={{ background: '#E8A5A5', color: '#fff', border: 'none', borderRadius: 20, padding: '2px 7px', fontSize: 10, fontWeight: 600, cursor: 'pointer' }}
                    >删除</button>
                    <button
                      onClick={e => { e.stopPropagation(); setConfirmDelDecision(null); }}
                      style={{ background: '#E8EFEC', color: '#8A9A9A', border: 'none', borderRadius: 20, padding: '2px 7px', fontSize: 10, cursor: 'pointer' }}
                    >取消</button>
                  </div>
                ) : (
                  <button
                    onClick={e => { e.stopPropagation(); setConfirmDelDecision(d.id); }}
                    style={{ width: 20, height: 20, borderRadius: '50%', background: '#E8A5A520', border: 'none', color: '#E8A5A5', cursor: 'pointer', fontSize: 11, display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                  >🗑️</button>
                )
              )}
            </div>
          </div>
        ))}
      </div>
      {bestOptionText && (
        <div className="text-xs mt-2" style={{ color: '#7b2fa8' }}>
          👑 历史最佳：<strong>{bestOptionText}</strong>
          {bestDecision?.satisfaction && ` (${bestDecision.satisfaction}★)`}
        </div>
      )}
    </div>
  );
}

export const EventTimeline: React.FC<EventTimelineProps> = ({
  events,
  decisions = [],
  eventTypes = [],
  onEventMove,
  onEventComplete,
  onEventSkip,
  onEventPostpone,
  onAddEvent,
  onEditEvent,
  onOpenDecision,
  onDeleteDecision
}) => {
  // 根据事件获取其类型颜色，没有则用 event.color 兜底
  const getEventTypeColor = (event: Event): string => {
    if (event.typeId && eventTypes.length > 0) {
      const t = eventTypes.find(et => et.id === event.typeId);
      if (t) return t.color;
    }
    return event.color || '#1E7A64';
  };
  const [selectedEvent, setSelectedEvent] = useState<string | null>(null);
  const [showEncouragement, setShowEncouragement] = useState<string>('');
  const [confirmDelDecision, setConfirmDelDecision] = useState<string | null>(null);

  // 生成时间轴数据：压缩无事件的时间段
  const generateTimeSlots = useCallback((): TimeSlot[] => {
    const slots: TimeSlot[] = [];
    const sortedEvents = [...events].sort((a, b) => a.startTime - b.startTime);
    
    if (sortedEvents.length === 0) {
      // 如果没有事件，显示当前时间附近的时间段
      const currentMinutes = timeUtils.getCurrentMinutes();
      const startHour = Math.max(8, Math.floor(currentMinutes / 60) - 2);
      
      for (let hour = startHour; hour < Math.min(24, startHour + 8); hour++) {
        slots.push({
          startTime: hour * 60,
          endTime: (hour + 1) * 60,
          events: [],
          isEmpty: true
        });
      }
      return slots;
    }

    let currentTime = Math.max(8 * 60, sortedEvents[0].startTime - 60); // 从事件开始前1小时或8点开始
    
    sortedEvents.forEach((event, index) => {
      // 添加事件前的空白时间（如果有的话）
      if (currentTime < event.startTime) {
        const emptyDuration = event.startTime - currentTime;
        if (emptyDuration >= 30) { // 只显示30分钟以上的空白时间
          slots.push({
            startTime: currentTime,
            endTime: event.startTime,
            events: [],
            isEmpty: true
          });
        }
      }
      
      // 添加事件时间段
      const eventEndTime = event.startTime + event.duration;
      const existingSlot = slots.find(slot => 
        slot.startTime <= event.startTime && slot.endTime >= eventEndTime
      );
      
      if (existingSlot) {
        existingSlot.events.push(event);
      } else {
        slots.push({
          startTime: event.startTime,
          endTime: eventEndTime,
          events: [event],
          isEmpty: false
        });
      }
      
      currentTime = eventEndTime;
    });
    
    // 添加最后一个事件后的一些时间
    const lastEventEnd = sortedEvents[sortedEvents.length - 1].startTime + 
                         sortedEvents[sortedEvents.length - 1].duration;
    const endTime = Math.min(24 * 60, lastEventEnd + 120); // 最后事件后2小时或24点
    
    if (currentTime < endTime) {
      slots.push({
        startTime: currentTime,
        endTime: endTime,
        events: [],
        isEmpty: true
      });
    }
    
    return slots.filter(slot => slot.endTime > slot.startTime);
  }, [events]);

  const timeSlots = generateTimeSlots();

  // 获取事件类型颜色
  const getEventColor = (event: Event) => {
    const category = (event as any).category || 'personal';
    return theme.colors.event[category as keyof typeof theme.colors.event] || theme.colors.event.personal;
  };

  // 处理事件完成动画
  const handleCompleteEvent = (eventId: string) => {
    const encouragement = getRandomEncouragement();
    setShowEncouragement(encouragement);
    setTimeout(() => setShowEncouragement(''), 2500);
    onEventComplete(eventId);
  };

  // 格式化时间显示
  const formatTimeRange = (startTime: number, endTime: number) => {
    return `${timeUtils.minutesToTimeString(startTime)} - ${timeUtils.minutesToTimeString(endTime)}`;
  };

  // 获取当前时间指示器位置
  const getCurrentTimePosition = () => {
    const currentMinutes = timeUtils.getCurrentMinutes();
    const currentSlotIndex = timeSlots.findIndex(slot => 
      currentMinutes >= slot.startTime && currentMinutes <= slot.endTime
    );
    return currentSlotIndex;
  };

  const currentTimeSlotIndex = getCurrentTimePosition();

  return (
    <div 
      className="min-h-screen relative"
      style={{ 
        backgroundColor: theme.colors.background,
        fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif'
      }}
      // 点击空白区域收起所有展开的事件
      onClick={() => setSelectedEvent(null)}
    >
      {/* 主时间轴容器 */}
      <div className="flex">
        {/* 左侧时间轴 */}
        <div className="w-20 flex-shrink-0 relative">
          <div className="sticky top-0 pt-4">
            {timeSlots.map((slot, index) => (
              <div key={index} className="relative">
                {/* 时间轴线条 */}
                <div 
                  className="absolute left-16 w-0.5 bg-gray-200"
                  style={{ 
                    height: slot.isEmpty ? '40px' : `${Math.max(80, slot.events.length * 120)}px`,
                    top: '20px'
                  }}
                />
                
                {/* 时间点 */}
                <div 
                  className={`absolute left-14 w-4 h-4 rounded-full border-2 ${
                    index === currentTimeSlotIndex 
                      ? 'border-red-400 bg-red-100' 
                      : 'border-gray-300 bg-white'
                  }`}
                  style={{ top: '12px' }}
                />
                
                {/* 时间标签 */}
                <div 
                  className="text-xs font-medium text-gray-600 text-right pr-2"
                  style={{ 
                    color: theme.colors.onSurfaceVariant,
                    lineHeight: '20px'
                  }}
                >
                  {timeUtils.minutesToTimeString(slot.startTime)}
                </div>
                
                {/* 空白时间段的占位 */}
                <div style={{ 
                  height: slot.isEmpty ? '30px' : `${Math.max(60, slot.events.length * 120)}px` 
                }} />
              </div>
            ))}
          </div>
        </div>

        {/* 右侧事件卡片区域 */}
        <div className="flex-1 pl-4 pr-4 pt-4 space-y-2">
          {timeSlots.map((slot, slotIndex) => (
            <div key={slotIndex} className="relative">
              {slot.isEmpty ? (
                /* 空白时间段 - 可点击添加事件 */
                <button
                  onClick={() => onAddEvent(slot.startTime)}
                  className="w-full py-6 px-4 rounded-lg border-2 border-dashed transition-all duration-200 hover:scale-[1.02] active:scale-[0.98]"
                  style={{
                    borderColor: theme.colors.primary + '40',
                    backgroundColor: theme.colors.primary + '08',
                    borderRadius: theme.radius.medium,
                    minHeight: '40px'
                  }}
                >
                  <div className="text-center">
                    <div className="text-2xl mb-1">➕</div>
                    <div 
                      className="text-sm font-medium"
                      style={{ color: theme.colors.onSurfaceVariant }}
                    >
                      点击添加事件
                    </div>
                    <div 
                      className="text-xs mt-1"
                      style={{ color: theme.colors.onSurfaceVariant }}
                    >
                      {formatTimeRange(slot.startTime, slot.endTime)}
                    </div>
                  </div>
                </button>
              ) : (
                /* 事件卡片区域 */
                <div className="space-y-3">
                  {slot.events.map((event) => {
                    const typeColor = getEventTypeColor(event);
                    const isCompleted = event.status === 'completed';

                    // 完成状态：颜色调暗 + 透明度降低；正常：直接用主题色
                    const cardBg    = isCompleted ? typeColor + 'AA' : typeColor;
                    const cardBgEnd = isCompleted ? typeColor + '88' : typeColor + 'CC';
                    // 所有文字统一白色
                    const WHITE     = '#FFFFFF';
                    const WHITE70   = 'rgba(255,255,255,0.70)';
                    const WHITE40   = 'rgba(255,255,255,0.40)';
                    const WHITE15   = 'rgba(255,255,255,0.15)';
                    const WHITE25   = 'rgba(255,255,255,0.25)';
                    return (
                    <div
                      key={event.id}
                      className={`relative group transition-all duration-200 hover:scale-[1.02] ${
                        selectedEvent === event.id ? 'scale-105 z-10' : ''
                      }`}
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedEvent(selectedEvent === event.id ? null : event.id);
                      }}
                    >
                      {/* 事件卡片 */}
                      <div
                          className="p-4 rounded-lg cursor-pointer relative overflow-hidden"
                          style={{
                            background: `linear-gradient(135deg, ${cardBg}, ${cardBgEnd})`,
                            borderRadius: theme.radius.medium,
                            boxShadow: selectedEvent === event.id
                              ? `0 6px 20px ${typeColor}80`
                              : `0 2px 8px ${typeColor}40`,
                            border: selectedEvent === event.id ? `1.5px solid ${typeColor}` : '1.5px solid transparent',
                          }}
                        >
                        {/* 事件内容 */}
                        <div className="relative z-10">
                          {/* ── 基础信息（始终显示） ── */}
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2 min-w-0 flex-1">
                              {(event as any).difficulty === 'hard' && (
                                <span className="text-base flex-shrink-0">🔥</span>
                              )}
                              <h3
                                className="font-semibold leading-tight truncate"
                                style={{
                                  fontSize: 15,
                                  color: WHITE,
                                  textDecoration: isCompleted ? 'line-through' : 'none',
                                  opacity: isCompleted ? 0.6 : 1,
                                }}
                              >
                                {event.title}
                              </h3>
                              {event.status === 'completed' && <span className="text-sm flex-shrink-0">✅</span>}
                              {event.status === 'postponed' && <span className="text-sm flex-shrink-0">⏰</span>}
                            </div>
                            {/* 右侧：时长 + 展开指示 */}
                            <div className="flex items-center gap-2 flex-shrink-0 ml-2">
                              <span
                                className="text-xs px-2 py-0.5 rounded-full"
                                style={{
                                  backgroundColor: WHITE25,
                                  color: WHITE,
                                  fontWeight: 600,
                                }}
                              >
                                {timeUtils.formatDuration(event.duration)}
                              </span>
                              <span
                                style={{
                                  color: WHITE70,
                                  fontSize: 18,
                                  display: 'inline-block',
                                  transform: selectedEvent === event.id ? 'rotate(90deg)' : 'rotate(0deg)',
                                  transition: 'transform 0.2s',
                                  fontWeight: 300,
                                }}
                              >›</span>
                            </div>
                          </div>

                          {/* ── 展开后显示：时间区间 + 描述 ── */}
                          {selectedEvent === event.id && (
                            <div className="mt-2" style={{ borderTop: `1px solid ${WHITE40}`, paddingTop: 8 }}>
                              <div className="text-xs mb-1" style={{ color: WHITE70 }}>
                                🕐 {formatTimeRange(event.startTime, event.startTime + event.duration)}
                              </div>
                              {(event as any).description && (
                                <p className="text-sm leading-relaxed" style={{ color: WHITE70 }}>
                                  {(event as any).description}
                                </p>
                              )}
                            </div>
                          )}

                          {/* 展开后的操作按钮行（全白色系，半透明背景区分层级） */}
                          {selectedEvent === event.id && (
                            <div className="mt-3 pt-3 flex gap-2 flex-wrap" style={{ borderTop: `1px solid ${WHITE25}` }}>
                              {event.status !== 'completed' && (
                                /* 1级：完成 - 白色实底 + 主题色字 */
                                <button
                                  onClick={(e) => { e.stopPropagation(); handleCompleteEvent(event.id); }}
                                  className="flex-1 py-2 rounded-full text-sm font-semibold transition-all duration-150 hover:scale-105 active:scale-95"
                                  style={{ background: WHITE, color: typeColor, border: 'none', minWidth: 70, cursor: 'pointer', fontWeight: 700, boxShadow: `0 2px 8px ${WHITE40}` }}
                                >✓ 完成</button>
                              )}
                              {/* 2级：编辑 - 白色描边 */}
                              <button
                                onClick={(e) => { e.stopPropagation(); onEditEvent(event); }}
                                className="flex-1 py-2 rounded-full text-sm font-semibold transition-all duration-150 hover:scale-105 active:scale-95"
                                style={{ background: 'transparent', color: WHITE, border: `1.5px solid ${WHITE}`, minWidth: 70, cursor: 'pointer', fontWeight: 600 }}
                                onMouseEnter={e => { e.currentTarget.style.background = WHITE15; }}
                                onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; }}
                              >✏️ 编辑</button>
                              {/* 3级：决策 - 白色描边 */}
                              {onOpenDecision && (
                                <button
                                  onClick={(e) => { e.stopPropagation(); onOpenDecision(event.id, event.title); }}
                                  className="flex-1 py-2 rounded-full text-sm font-semibold transition-all duration-150 hover:scale-105 active:scale-95"
                                  style={{ background: 'transparent', color: WHITE, border: `1.5px solid ${WHITE}`, minWidth: 70, cursor: 'pointer', fontWeight: 600 }}
                                  onMouseEnter={e => { e.currentTarget.style.background = WHITE15; }}
                                  onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; }}
                                >🎯 决策</button>
                              )}
                            </div>
                          )}

                          {/* 该事件的历史决策记录（卡片展开时展示） */}
                          {selectedEvent === event.id && renderEventDecisions(
                            event.id,
                            decisions,
                            confirmDelDecision,
                            onDeleteDecision,
                            setConfirmDelDecision
                          )}
                        </div>
                      </div>
                    </div>
                    );
                  })}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* 鼓励语句动画 */}
      {showEncouragement && (
        <div 
          className="fixed inset-0 flex items-center justify-center pointer-events-none"
          style={{ zIndex: theme.zIndex.toast }}
        >
          <div 
            className="px-6 py-3 rounded-full text-xl font-bold animate-bounce"
            style={{
              backgroundColor: theme.colors.success + '20',
              color: theme.colors.success,
              borderRadius: theme.radius.button,
              boxShadow: theme.shadows.heavy
            }}
          >
            {showEncouragement}
          </div>
        </div>
      )}
    </div>
  );
};