import React, { useState, useCallback, useEffect } from 'react';
import { Event, Reward, UserProfile, SmartPostponeEngine, timeUtils, EventType, DEFAULT_EVENT_TYPES } from './types';
import { EventTimeline } from './components/EventTimeline';
import { AddEventDialog } from './components/AddEventDialog';
import { EditEventDialog } from './components/EditEventDialog';
import { EventTypeManager } from './components/EventTypeManager';
import { WeekTabs } from './components/WeekTabs';
import { RewardSystem } from './components/RewardSystem';
import { DataManager } from './components/DataManager';
import { StorageIndicator } from './components/StorageIndicator';
import { MobileHeader } from './components/MobileHeader';
import { PointsScreen } from './components/PointsScreen';
import { MobileTabs } from './components/MobileTabs';
import { SimpleWeekTabs } from './components/SimpleWeekTabs';
import { ApplyMenu } from './components/ApplyMenu';
import { storageManager } from './utils/storage';
import { theme, generateCSSVariables } from './theme';
import { MicroDecisionHelper, DecisionRecord } from './components/MicroDecisionHelper';
import { DecisionHistory } from './components/DecisionHistory';
import { DecisionFeedback } from './components/DecisionFeedback';
import { QuickScheduleDialog, QuickEvent } from './components/QuickScheduleDialog';

// 生成示例数据
const generateMockEvents = (): Event[] => [];

const App: React.FC = () => {
  const [currentDate, setCurrentDate] = useState(() => timeUtils.getDateString(new Date()));
  const [events, setEvents] = useState<Event[]>(() => {
    const todayStr = timeUtils.getDateString(new Date());
    const stored = storageManager.loadEvents(todayStr);
    return stored || generateMockEvents();
  });
  
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [addDialogStartTime, setAddDialogStartTime] = useState<number>(0);
  const [showEditDialog, setShowEditDialog] = useState(false);
  const [editingEvent, setEditingEvent] = useState<Event | null>(null);
  const [showRewardSystem, setShowRewardSystem] = useState(false);
  const [showDataManager, setShowDataManager] = useState(false);
  const [lastSaved, setLastSaved] = useState<Date | undefined>();
  const [showPointsScreen, setShowPointsScreen] = useState(false);
  const [showApplyMenu, setShowApplyMenu] = useState(false);
  const [showDecisionHelper, setShowDecisionHelper] = useState(false);
  const [showDecisionHistory, setShowDecisionHistory] = useState(false);
  const [decisionEventId, setDecisionEventId] = useState<string>('');
  const [decisionEventTitle, setDecisionEventTitle] = useState<string>('');
  const [decisions, setDecisions] = useState<DecisionRecord[]>(() => {
    try {
      const stored = localStorage.getItem('timeblocks_decisions');
      return stored ? JSON.parse(stored) : [];
    } catch { return []; }
  });
  const [showDecisionFeedback, setShowDecisionFeedback] = useState(false);
  const [feedbackDecision, setFeedbackDecision] = useState<DecisionRecord | null>(null);

  // ── 快速排日程弹窗 ──
  const [showQuickSchedule, setShowQuickSchedule] = useState(false);

  // 事件类型状态
  const [eventTypes, setEventTypes] = useState<EventType[]>(() => {
    try {
      const stored = localStorage.getItem('timeblocks_event_types');
      const parsed: EventType[] = stored ? JSON.parse(stored) : null;
      if (parsed && parsed.length > 0) return parsed;
    } catch {}
    return DEFAULT_EVENT_TYPES;
  });
  const [showTypeManager, setShowTypeManager] = useState(false);

  // 监听 AddEventDialog 内联修改类型的广播事件
  useEffect(() => {
    const handler = (e: globalThis.Event) => {
      const types = (e as CustomEvent<EventType[]>).detail;
      if (types && types.length > 0) {
        setEventTypes(types);
        const defaultId = types.find(t => t.isDefault)?.id || types[0].id;
        const validIds = new Set(types.map(t => t.id));
        setEvents(prev => prev.map(ev =>
          ev.typeId && !validIds.has(ev.typeId)
            ? { ...ev, typeId: defaultId, color: types.find(t => t.id === defaultId)?.color || '#7BC5AE' }
            : ev
        ));
      }
    };
    window.addEventListener('eventTypesUpdated', handler);
    return () => window.removeEventListener('eventTypesUpdated', handler);
  }, []);

  const handleSaveEventTypes = useCallback((types: EventType[]) => {
    // 确保至少保留一个默认类型
    const hasDefault = types.some(t => t.isDefault);
    const final = hasDefault ? types : [DEFAULT_EVENT_TYPES[0], ...types];
    setEventTypes(final);
    localStorage.setItem('timeblocks_event_types', JSON.stringify(final));
    // 迁移：将已删除类型的事件重置为默认类型
    const defaultId = final.find(t => t.isDefault)?.id || final[0].id;
    const validIds = new Set(final.map(t => t.id));
    setEvents(prev => prev.map(e =>
      e.typeId && !validIds.has(e.typeId)
        ? { ...e, typeId: defaultId, color: final.find(t => t.id === defaultId)?.color || '#7BC5AE' }
        : e
    ));
  }, []);
  
  // ── 快速排日程批量导入 ──
  const handleQuickScheduleConfirm = useCallback((items: QuickEvent[]) => {
    const allDates = Array.from(new Set(items.map(i => i.dateStr)));
    // 按日期分组，分别保存
    allDates.forEach(dateStr => {
      const dayItems = items.filter(i => i.dateStr === dateStr);
      const type = eventTypes.find(t => t.isDefault) || eventTypes[0];
      const newEvents: Event[] = dayItems.map(item => ({
        id: Math.random().toString(36).substr(2, 9),
        title: item.title || item.rawText,
        startTime: item.startTime,
        duration: 60,
        category: 'other' as const,
        color: item.color || type?.color || '#1E7A64',
        typeId: item.typeId || type?.id || '',
        status: 'pending' as const,
        createdAt: new Date(),
        difficulty: 'normal',
        points: 1,
      } as any));
      // 如果是当前日期，直接更新状态
      if (dateStr === currentDate) {
        setEvents(prev => [...prev, ...newEvents]);
      } else {
        // 其他日期：先加载旧数据再合并保存
        const existing = storageManager.loadEvents(dateStr) || [];
        storageManager.saveEvents(dateStr, [...existing, ...newEvents]);
      }
    });
    // 当前日期的事件 storageManager 会通过 useEffect 自动保存
  }, [eventTypes, currentDate]);

  // 奖励系统状态
  const [userProfile, setUserProfile] = useState<UserProfile>(() => {
    const stored = storageManager.loadUserProfile();
    return stored || {
      totalPoints: 0,
      availablePoints: 0,
      redeemedRewards: [],
      completedHardTasks: 0
    };
  });

  const [rewards, setRewards] = useState<Reward[]>(() => {
    const stored = storageManager.loadRewards();
    return stored || [
      {
        id: 'reward1',
        title: '买想要的包包',
        description: '奖励自己一个心仪已久的包包',
        cost: 100,
        type: 'large',
        status: 'available'
      },
      {
        id: 'reward2',
        title: '看一场电影',
        description: '去电影院放松一下',
        cost: 50,
        type: 'medium',
        status: 'available'
      },
      {
        id: 'reward3',
        title: '买杯奶茶',
        description: '来一杯喜欢的奶茶',
        cost: 20,
        type: 'small',
        status: 'available'
      }
    ];
  });

  // 保存事件到本地存储（使用当前日期作为键）
  useEffect(() => {
    if (events.length > 0 || currentDate) { // 避免初始化时的空数组保存
      storageManager.saveEvents(currentDate, events);
      setLastSaved(new Date());
    }
  }, [events, currentDate]);

  // 保存用户资料和奖励数据
  useEffect(() => {
    storageManager.saveUserProfile(userProfile);
  }, [userProfile]);

  useEffect(() => {
    storageManager.saveRewards(rewards);
  }, [rewards]);

  // 生成新的事件ID
  const generateEventId = (): string => {
    return Math.random().toString(36).substr(2, 9);
  };

  // 移动事件
  const handleEventMove = useCallback((eventId: string, newStartTime: number) => {
    setEvents(prevEvents => 
      prevEvents.map(event => 
        event.id === eventId 
          ? { ...event, startTime: newStartTime }
          : event
      )
    );
  }, []);

  // 完成事件
  const handleEventComplete = useCallback((eventId: string) => {
    const event = events.find(e => e.id === eventId);
    if (!event || event.status === 'completed') return;

    // 计算积分奖励
    const isHardTask = (event as any).difficulty === 'hard';
    const pointsEarned = isHardTask ? 10 : 1;

    // 更新事件状态
    setEvents(prevEvents => 
      prevEvents.map(e => 
        e.id === eventId 
          ? { ...e, status: 'completed' as const }
          : e
      )
    );

    // 更新用户积分
    setUserProfile(prevProfile => ({
      ...prevProfile,
      totalPoints: prevProfile.totalPoints + pointsEarned,
      availablePoints: prevProfile.availablePoints + pointsEarned,
      completedHardTasks: isHardTask 
        ? prevProfile.completedHardTasks + 1 
        : prevProfile.completedHardTasks
    }));

    // 检查该事件是否有决策记录（取最新的那条）
    const storedDecisions: DecisionRecord[] = (() => {
      try {
        const stored = localStorage.getItem('timeblocks_decisions');
        return stored ? JSON.parse(stored) : [];
      } catch { return []; }
    })();
    const relatedDecision = storedDecisions.find(d => d.eventId === eventId && !d.satisfaction);
    if (relatedDecision) {
      // 延迟300ms等事件状态更新动画完成后再弹出反馈
      setTimeout(() => {
        setFeedbackDecision(relatedDecision);
        setShowDecisionFeedback(true);
      }, 400);
    } else if (isHardTask) {
      setTimeout(() => {
        alert(`🎉 恭喜！完成高难度任务获得 ${pointsEarned} 积分！`);
      }, 500);
    }
  }, [events]);

  // 奖励系统处理函数
  const handleUpdateUserProfile = useCallback((profile: UserProfile) => {
    setUserProfile(profile);
  }, []);

  const handleUpdateRewards = useCallback((newRewards: Reward[]) => {
    setRewards(newRewards);
  }, []);

  // 从积分页面打开奖励管理
  const handleManageRewardsFromPoints = useCallback(() => {
    setShowPointsScreen(false);
    setShowRewardSystem(true);
  }, []);

  // 跳过事件
  const handleEventSkip = useCallback((eventId: string) => {
    setEvents(prevEvents => 
      prevEvents.map(event => 
        event.id === eventId 
          ? { ...event, status: 'skipped' as const }
          : event
      )
    );
  }, []);

  // 推迟事件
  const handleEventPostpone = useCallback((eventId: string) => {
    const event = events.find(e => e.id === eventId);
    if (!event) return;

    const postponeEngine = new SmartPostponeEngine(events);
    const newStartTime = postponeEngine.findSmartPostponeTime(event, events);
    
    if (newStartTime !== -1) {
      setEvents(prevEvents => 
        prevEvents.map(e => 
          e.id === eventId 
            ? { ...e, startTime: newStartTime, status: 'postponed' as const }
            : e
        )
      );
    } else {
      alert('今天没有合适的时间段来重新安排这个事件');
    }
  }, [events]);

  // 添加新事件
  const handleAddEvent = useCallback((startTime: number) => {
    setAddDialogStartTime(startTime);
    setShowAddDialog(true);
  }, []);

  // 保存新事件
  const handleSaveEvent = useCallback((eventData: Omit<Event, 'id' | 'status' | 'createdAt'>) => {
    const newEvent: Event = {
      ...eventData,
      id: generateEventId(),
      status: 'pending',
      createdAt: new Date()
    };
    
    setEvents(prevEvents => [...prevEvents, newEvent]);
  }, []);

  // 编辑事件
  const handleEditEvent = useCallback((event: Event) => {
    setEditingEvent(event);
    setShowEditDialog(true);
  }, []);

  // 保存编辑的事件
  const handleSaveEditedEvent = useCallback((eventData: Omit<Event, 'id' | 'createdAt'>) => {
    if (!editingEvent) return;
    
    setEvents(prevEvents => 
      prevEvents.map(event => 
        event.id === editingEvent.id 
          ? { ...eventData, id: editingEvent.id, createdAt: event.createdAt }
          : event
      )
    );
  }, [editingEvent]);

  // 删除事件
  const handleDeleteEvent = useCallback(() => {
    if (!editingEvent) return;
    
    setEvents(prevEvents => 
      prevEvents.filter(event => event.id !== editingEvent.id)
    );
  }, [editingEvent]);

  // 切换日期
  const handleDateChange = useCallback((date: string) => {
    // 如果点击的就是当前日期，不做任何操作
    if (date === currentDate) return;

    // 保存当前日期的事件
    storageManager.saveEvents(currentDate, events);
    
    // 加载新日期的事件
    const stored = storageManager.loadEvents(date);
    setEvents(stored || []);
    setCurrentDate(date);
  }, [currentDate, events]);

  // 重置为示例数据
  const handleReset = useCallback(() => {
    if (window.confirm('确定要重置为示例数据吗？这将清除所有当前事件。')) {
      setEvents(generateMockEvents());
    }
  }, []);

  // 清空所有事件
  const handleClear = useCallback(() => {
    if (window.confirm('确定要清空所有事件吗？')) {
      setEvents([]);
    }
  }, []);

  // 应用当日模板到每周的这一天
  const handleApplyDayTemplate = useCallback(() => {
    if (events.length === 0) {
      alert('当前没有事件，无法创建模板');
      return;
    }

    const currentDateObj = timeUtils.fromDateString(currentDate);
    const weekday = timeUtils.formatWeekday(currentDateObj);
    
    const confirmed = window.confirm(`确定要将当前日程应用到每周的${weekday}吗？这将覆盖所有其他${weekday}的现有安排。`);
    
    if (confirmed) {
      // 创建模板（去除状态信息，保留基础事件数据）
      const template = events.map(event => ({
        title: event.title,
        startTime: event.startTime,
        duration: event.duration,
        category: event.category,
        color: event.color
      }));

      // 保存周模板
      const dayOfWeek = currentDateObj.getDay();
      storageManager.saveTemplate(dayOfWeek, template);
      
      alert(`${weekday}模板已保存！今后创建的${weekday}将自动使用此模板。`);
    }
  }, [events, currentDate]);

  // 应用整周模板到每一周
  const handleApplyWeekTemplate = useCallback(() => {
    const confirmed = window.confirm('确定要将本周的所有日程保存为模板并应用到每一周吗？这将覆盖现有的周模板。');
    
    if (confirmed) {
      const currentDateObj = timeUtils.fromDateString(currentDate);
      
      // 计算当周的第一天（周一）
      const currentDay = currentDateObj.getDay() === 0 ? 7 : currentDateObj.getDay();
      const mondayDate = new Date(currentDateObj);
      mondayDate.setDate(currentDateObj.getDate() - (currentDay - 1));
      
      let savedDays = 0;
      
      // 遍历一周的每一天
      for (let i = 0; i < 7; i++) {
        const date = new Date(mondayDate);
        date.setDate(mondayDate.getDate() + i);
        const dateStr = timeUtils.getDateString(date);
        
        // 获取该日期的事件
        const dayEvents = storageManager.loadEvents(dateStr) || [];
        
        if (dayEvents.length > 0) {
          // 创建模板
          const template = dayEvents.map(event => ({
            title: event.title,
            startTime: event.startTime,
            duration: event.duration,
            category: event.category,
            color: event.color
          }));
          
          // 保存模板（星期天是0，星期一是1...）
          const dayOfWeek = date.getDay();
          storageManager.saveTemplate(dayOfWeek, template);
          savedDays++;
        }
      }
      
      if (savedDays > 0) {
        alert(`成功保存了 ${savedDays} 天的模板！今后这些模板将自动应用到对应的星期几。`);
      } else {
        alert('本周没有找到任何事件，无法创建模板。');
      }
    }
  }, [currentDate]);

  // 打开决策助手
  const handleOpenDecisionHelper = useCallback((eventId: string, eventTitle: string) => {
    setDecisionEventId(eventId);
    setDecisionEventTitle(eventTitle);
    setShowDecisionHelper(true);
  }, []);

  // 保存决策记录
  const handleDecisionSaved = useCallback((decision: DecisionRecord) => {
    const updated = [decision, ...decisions];
    setDecisions(updated);
    localStorage.setItem('timeblocks_decisions', JSON.stringify(updated));
  }, [decisions]);

  // 保存反馈到决策记录
  const handleFeedbackSaved = useCallback((decisionId: string, satisfaction: number, feedbackText: string) => {
    const updated = decisions.map(d =>
      d.id === decisionId ? { ...d, satisfaction, feedback: feedbackText } : d
    );
    setDecisions(updated);
    localStorage.setItem('timeblocks_decisions', JSON.stringify(updated));
  }, [decisions]);

  // 删除决策记录
  const handleDeleteDecision = useCallback((decisionId: string) => {
    const updated = decisions.filter(d => d.id !== decisionId);
    setDecisions(updated);
    localStorage.setItem('timeblocks_decisions', JSON.stringify(updated));
  }, [decisions]);

  // 从决策历史跳转到事件
  const handleNavigateToEvent = useCallback((eventId: string, date: string) => {
    handleDateChange(date);
  }, []);

  // 统计信息
  const stats = {
    total: events.length,
    completed: events.filter(e => e.status === 'completed').length,
    pending: events.filter(e => e.status === 'pending').length,
    skipped: events.filter(e => e.status === 'skipped').length,
    postponed: events.filter(e => e.status === 'postponed').length
  };

  // 应用CSS变量
  useEffect(() => {
    const root = document.documentElement;
    const cssVars = generateCSSVariables();
    Object.entries(cssVars).forEach(([key, value]) => {
      root.style.setProperty(key, value);
    });
  }, []);

  return (
    <div 
      className="min-h-screen flex flex-col"
      style={{ 
        backgroundColor: theme.colors.background,
        fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif'
      }}
    >
      {/* 移动端头部 - 积分显示 */}
      <MobileHeader 
        points={userProfile.availablePoints}
        onShowPoints={() => setShowPointsScreen(true)}
      />

      {/* 简化的周导航 */}
      <SimpleWeekTabs
        currentDate={timeUtils.fromDateString(currentDate)}
        onDateChange={(date: Date) => handleDateChange(timeUtils.getDateString(date))}
      />

      {/* 事件时间线容器 - 可滚动，底部留出导航栏空间 */}
      <div 
        className="flex-1 overflow-hidden pb-20"
        style={{ backgroundColor: theme.colors.background }}
      >
        <div className="h-full overflow-y-auto">
          <EventTimeline
            events={events}
            decisions={decisions}
            eventTypes={eventTypes}
            onEventMove={handleEventMove}
            onEventComplete={handleEventComplete}
            onEventSkip={handleEventSkip}
            onEventPostpone={handleEventPostpone}
            onAddEvent={handleAddEvent}
            onEditEvent={handleEditEvent}
            onOpenDecision={handleOpenDecisionHelper}
            onDeleteDecision={handleDeleteDecision}
          />
        </div>
      </div>

      {/* 底部导航Tab - 固定在屏幕底部 */}
      <div 
        className="fixed bottom-0 left-0 right-0"
        style={{ zIndex: theme.zIndex.overlay }}
      >
        <MobileTabs
          onManageRewards={() => setShowRewardSystem(true)}
          onDataManage={() => setShowDataManager(true)}
          onAddEvent={() => handleAddEvent(Math.floor(new Date().getHours() * 60 + new Date().getMinutes() / 15) * 15)}
          onLongPressAdd={() => setShowQuickSchedule(true)}
          onClear={handleClear}
          onShowApplyMenu={() => setShowApplyMenu(true)}
          onShowDecisionHistory={() => setShowDecisionHistory(true)}
        />
      </div>

      {/* 事件类型管理弹窗 */}
      <EventTypeManager
        isOpen={showTypeManager}
        eventTypes={eventTypes}
        onClose={() => setShowTypeManager(false)}
        onSave={handleSaveEventTypes}
      />

      {/* 积分全屏界面 */}
      <PointsScreen
        isOpen={showPointsScreen}
        userProfile={userProfile}
        rewards={rewards}
        onClose={() => setShowPointsScreen(false)}
        onManageRewards={handleManageRewardsFromPoints}
      />

      {/* 添加事件对话框 */}
      <AddEventDialog
        isOpen={showAddDialog}
        startTime={addDialogStartTime}
        eventTypes={eventTypes}
        onClose={() => setShowAddDialog(false)}
        onSave={handleSaveEvent}
        onManageTypes={() => { setShowAddDialog(false); setShowTypeManager(true); }}
      />

      {/* 编辑事件对话框 */}
      <EditEventDialog
        isOpen={showEditDialog}
        event={editingEvent}
        eventTypes={eventTypes}
        onClose={() => setShowEditDialog(false)}
        onSave={handleSaveEditedEvent}
        onDelete={handleDeleteEvent}
        onOpenDecisionHelper={handleOpenDecisionHelper}
      />

      {/* 快速排日程弹窗 */}
      <QuickScheduleDialog
        visible={showQuickSchedule}
        eventTypes={eventTypes}
        onConfirmAll={handleQuickScheduleConfirm}
        onClose={() => setShowQuickSchedule(false)}
      />

      {/* 奖励系统弹窗 */}
      <RewardSystem
        isOpen={showRewardSystem}
        userProfile={userProfile}
        rewards={rewards}
        onUpdateProfile={handleUpdateUserProfile}
        onUpdateRewards={handleUpdateRewards}
        onClose={() => setShowRewardSystem(false)}
      />

      {/* 数据管理弹窗 */}
      <DataManager
        isOpen={showDataManager}
        onClose={() => setShowDataManager(false)}
      />

      {/* 应用模板菜单 */}
      <ApplyMenu
        isOpen={showApplyMenu}
        currentDay={timeUtils.formatWeekday(timeUtils.fromDateString(currentDate))}
        onClose={() => setShowApplyMenu(false)}
        onApplyDay={handleApplyDayTemplate}
        onApplyWeek={handleApplyWeekTemplate}
      />

      {/* 存储状态指示器 */}
      <StorageIndicator lastSaved={lastSaved} />

      {/* 决策助手弹窗 */}
      <MicroDecisionHelper
        isOpen={showDecisionHelper}
        eventId={decisionEventId}
        eventTitle={decisionEventTitle}
        pastDecisions={decisions.filter(d => d.eventId === decisionEventId)}
        allDecisions={decisions}
        onClose={() => setShowDecisionHelper(false)}
        onDecisionSaved={handleDecisionSaved}
      />

      {/* 决策历史弹窗 */}
      <DecisionHistory
        isOpen={showDecisionHistory}
        decisions={decisions}
        onClose={() => setShowDecisionHistory(false)}
        onDelete={handleDeleteDecision}
        onNavigateToEvent={handleNavigateToEvent}
      />

      {/* 决策反馈弹窗 - 完成有决策的事件时自动触发 */}
      <DecisionFeedback
        isOpen={showDecisionFeedback}
        decision={feedbackDecision}
        onClose={() => { setShowDecisionFeedback(false); setFeedbackDecision(null); }}
        onFeedbackSaved={handleFeedbackSaved}
      />
    </div>
  );
};

export default App;
