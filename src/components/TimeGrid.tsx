import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Event, Particle, timeUtils, getRandomEncouragement } from '../types';

interface TimeGridProps {
  events: Event[];
  onEventMove: (eventId: string, newStartTime: number) => void;
  onEventComplete: (eventId: string) => void;
  onEventSkip: (eventId: string) => void;
  onEventPostpone: (eventId: string) => void;
  onAddEvent: (startTime: number) => void;
  onEditEvent: (event: Event) => void;
}

// 从早上8点到晚上24点的时间配置
const START_HOUR = 8;
const END_HOUR = 24;
const VISIBLE_HOURS = END_HOUR - START_HOUR;
const GRID_HEIGHT = 20; // 缩短高度适合移动端
const GRID_COUNT = VISIBLE_HOURS * 4; // 16小时 * 4 = 64个时间块
const GRID_WIDTH = 600;

export const TimeGrid: React.FC<TimeGridProps> = ({
  events,
  onEventMove,
  onEventComplete,
  onEventSkip,
  onEventPostpone,
  onAddEvent,
  onEditEvent
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [draggedEvent, setDraggedEvent] = useState<string | null>(null);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  const [particles, setParticles] = useState<Particle[]>([]);
  const [showEncouragement, setShowEncouragement] = useState<string>('');
  const [selectedEvent, setSelectedEvent] = useState<string | null>(null);
  const [actionPosition, setActionPosition] = useState<{x: number, y: number} | null>(null);
  const animationRef = useRef<number>();

  // 将时间转换为画布坐标
  const timeToY = (minutes: number): number => {
    const hour = Math.floor(minutes / 60);
    const minute = minutes % 60;
    
    // 只显示8-24点，将时间映射到相对位置
    if (hour < START_HOUR) {
      // 早于8点的时间不显示，返回负值（超出可见范围）
      return -100;
    } else if (hour >= END_HOUR) {
      // 晚于24点的时间也不显示
      return GRID_COUNT * GRID_HEIGHT + 100;
    } else {
      // 8-24点的正常显示
      const relativeMinutes = (hour - START_HOUR) * 60 + minute;
      return (relativeMinutes / 15) * GRID_HEIGHT;
    }
  };

  // 将画布坐标转换为时间
  const yToTime = (y: number): number => {
    const relativeMinutes = Math.floor(y / GRID_HEIGHT) * 15;
    return START_HOUR * 60 + relativeMinutes;
  };

  // 绘制网格和事件
  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // 设置高DPI显示支持
    const devicePixelRatio = window.devicePixelRatio || 1;
    const displayWidth = canvas.offsetWidth;
    const displayHeight = canvas.offsetHeight;
    
    if (canvas.width !== displayWidth * devicePixelRatio || canvas.height !== displayHeight * devicePixelRatio) {
      canvas.width = displayWidth * devicePixelRatio;
      canvas.height = displayHeight * devicePixelRatio;
      canvas.style.width = displayWidth + 'px';
      canvas.style.height = displayHeight + 'px';
      ctx.scale(devicePixelRatio, devicePixelRatio);
    }

    ctx.clearRect(0, 0, displayWidth, displayHeight);

    // 绘制主时间区域背景（完整24小时）
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, GRID_COUNT * GRID_HEIGHT);

    // 绘制网格线
    ctx.strokeStyle = '#e5e7eb';
    ctx.lineWidth = 1;
    
    for (let i = 0; i <= GRID_COUNT; i++) {
      const y = i * GRID_HEIGHT;
      ctx.beginPath();
      ctx.moveTo(60, y);
      ctx.lineTo(canvas.width, y);
      ctx.stroke();
      
      // 每小时加粗线
      if (i % 4 === 0) {
        ctx.strokeStyle = '#d1d5db';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(60, y);
        ctx.lineTo(canvas.width, y);
        ctx.stroke();
        ctx.strokeStyle = '#e5e7eb';
        ctx.lineWidth = 1;
      }
    }

    // 绘制垂直边界线
    ctx.strokeStyle = '#d1d5db';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(60, 0);
    ctx.lineTo(60, GRID_COUNT * GRID_HEIGHT);
    ctx.moveTo(canvas.width, 0);
    ctx.lineTo(canvas.width, GRID_COUNT * GRID_HEIGHT);
    ctx.stroke();

    // 绘制时间标签
    ctx.fillStyle = '#6b7280';
    ctx.font = '12px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    ctx.textAlign = 'right';
    
    // 完整24小时时间标签
    for (let hour = START_HOUR; hour < END_HOUR; hour++) {
      const y = (hour - START_HOUR) * 4 * GRID_HEIGHT + 15;
      ctx.fillText(`${hour.toString().padStart(2, '0')}:00`, 50, y);
    }

    // 绘制当前时间线
    const currentMinutes = timeUtils.getCurrentMinutes();
    const currentHour = Math.floor(currentMinutes / 60);
    
    if (currentHour >= START_HOUR && currentHour < END_HOUR) {
      const currentY = timeToY(currentMinutes);
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(60, currentY);
      ctx.lineTo(canvas.width, currentY);
      ctx.stroke();

      // 当前时间标签
      ctx.fillStyle = '#ef4444';
      ctx.font = 'bold 12px Arial';
      ctx.textAlign = 'left';
      ctx.fillText(timeUtils.minutesToTimeString(currentMinutes), canvas.width + 5, currentY + 4);
    }

    // 绘制事件块
    events.forEach(event => {
      if (event.status === 'skipped') return;

      const y = timeToY(event.startTime);
      
      // 只绘制在可见时间范围内的事件
      if (y < 0 || y > GRID_COUNT * GRID_HEIGHT) return;
      
      const height = (event.duration / 15) * GRID_HEIGHT;
      const x = 70;
      const width = GRID_WIDTH - 80;

      // 事件背景色
      if (event.status === 'completed') {
        ctx.fillStyle = '#d1fae5';
      } else {
        ctx.fillStyle = event.color + '20'; // 20% 透明度
      }
      ctx.fillRect(x, y, width, height);

      // 事件边框
      ctx.strokeStyle = event.color;
      ctx.lineWidth = event.id === selectedEvent ? 3 : 2;
      ctx.strokeRect(x, y, width, height);

      // 事件标题
      ctx.fillStyle = event.status === 'completed' ? '#065f46' : '#374151';
      ctx.font = 'bold 14px Arial';
      ctx.textAlign = 'left';
      const titleY = y + 18;
      
      // 限制文字长度并为高难度任务预留空间
      const isHardTask = (event as any).difficulty === 'hard';
      const maxWidth = width - (isHardTask ? 36 : 16);
      const title = event.title.length > (isHardTask ? 8 : 12) 
        ? event.title.substring(0, (isHardTask ? 8 : 12)) + '...' 
        : event.title;
      
      // 高难度任务标识
      if (isHardTask) {
        ctx.font = '16px Arial';
        ctx.fillStyle = '#dc2626';
        ctx.fillText('🔥', x + 8, titleY);
        ctx.font = 'bold 14px Arial';
        ctx.fillStyle = event.status === 'completed' ? '#065f46' : '#374151';
        ctx.fillText(title, x + 28, titleY);
      } else {
        ctx.fillText(title, x + 8, titleY);
      }

      // 时间和持续时间信息
      if (height > 35) {
        ctx.font = '11px Arial';
        ctx.fillStyle = '#6b7280';
        const timeText = `${timeUtils.minutesToTimeString(event.startTime)} (${timeUtils.formatDuration(event.duration)})`;
        ctx.fillText(timeText, x + 8, titleY + 16);
      }

      // 状态标识
      if (event.status === 'completed') {
        ctx.fillStyle = '#10b981';
        ctx.font = 'bold 18px Arial';
        ctx.textAlign = 'right';
        ctx.fillText('✓', x + width - 10, titleY + 5);
      } else if (event.status === 'postponed') {
        ctx.fillStyle = '#8b5cf6';
        ctx.font = '14px Arial';
        ctx.textAlign = 'right';
        ctx.fillText('⏰', x + width - 10, titleY + 5);
      }

      // 选中状态的视觉反馈
      if (event.id === selectedEvent) {
        ctx.fillStyle = 'rgba(59, 130, 246, 0.1)';
        ctx.fillRect(x - 3, y - 3, width + 6, height + 6);
      }
    });

    // 绘制粒子动画
    particles.forEach(particle => {
      const alpha = particle.life / particle.maxLife;
      ctx.fillStyle = `rgba(255, 215, 0, ${alpha})`;
      ctx.beginPath();
      ctx.arc(particle.x, particle.y, 4 * alpha, 0, Math.PI * 2);
      ctx.fill();

      // 添加星形效果
      ctx.fillStyle = `rgba(255, 255, 255, ${alpha * 0.8})`;
      ctx.beginPath();
      ctx.arc(particle.x, particle.y, 2 * alpha, 0, Math.PI * 2);
      ctx.fill();
    });
  }, [events, particles, selectedEvent]);

  // 动画循环
  useEffect(() => {
    const animate = () => {
      draw();
      
      setParticles(prevParticles => {
        return prevParticles
          .map(particle => ({
            ...particle,
            x: particle.x + particle.vx,
            y: particle.y + particle.vy,
            vx: particle.vx * 0.98, // 添加阻力
            vy: particle.vy * 0.98,
            life: particle.life - 1
          }))
          .filter(particle => particle.life > 0);
      });

      animationRef.current = requestAnimationFrame(animate);
    };

    animate();
    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, [draw]);

  // 创建完成动画
  const createCompleteAnimation = (eventId: string) => {
    const event = events.find(e => e.id === eventId);
    if (!event) return;

    const centerX = GRID_WIDTH / 2;
    const centerY = timeToY(event.startTime) + (event.duration / 15) * GRID_HEIGHT / 2;

    const newParticles: Particle[] = [];
    for (let i = 0; i < 16; i++) {
      const angle = (i * 22.5) * Math.PI / 180;
      const speed = 3 + Math.random() * 3;
      newParticles.push({
        x: centerX,
        y: centerY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 40,
        maxLife: 40
      });
    }

    setParticles(prev => [...prev, ...newParticles]);
    
    const encouragement = getRandomEncouragement();
    setShowEncouragement(encouragement);
    setTimeout(() => setShowEncouragement(''), 2500);
  };

  // 处理鼠标点击事件（分离点击和拖拽）
  const handleCanvasClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    
    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    // 检查是否点击在事件上
    const clickedEvent = events.find(event => {
      if (event.status === 'skipped') return false;
      
      const eventY = timeToY(event.startTime);
      const eventHeight = (event.duration / 15) * GRID_HEIGHT;
      const eventX = 70;
      const eventWidth = GRID_WIDTH - 80;
      
      return x >= eventX && x <= eventX + eventWidth && y >= eventY && y <= eventY + eventHeight;
    });

    if (clickedEvent) {
      setSelectedEvent(clickedEvent.id);
      setActionPosition({ x: e.clientX, y: e.clientY });
    } else {
      // 点击空白区域，添加新事件
      if (y < GRID_COUNT * GRID_HEIGHT) {
        const startTime = yToTime(y);
        onAddEvent(timeUtils.alignToGrid(startTime));
      }
      setSelectedEvent(null);
      setActionPosition(null);
    }
  };

  // 处理鼠标按下事件（用于拖拽）
  const handleMouseDown = (e: React.MouseEvent) => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    // 只处理拖拽相关逻辑
    const clickedEvent = events.find(event => {
      if (event.status === 'skipped') return false;
      
      const eventY = timeToY(event.startTime);
      const eventHeight = (event.duration / 15) * GRID_HEIGHT;
      const eventX = 70;
      const eventWidth = GRID_WIDTH - 80;
      
      return x >= eventX && x <= eventX + eventWidth && y >= eventY && y <= eventY + eventHeight;
    });

    if (clickedEvent) {
      setDraggedEvent(clickedEvent.id);
      setDragOffset({
        x: x - 70,
        y: y - timeToY(clickedEvent.startTime)
      });
    }
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!draggedEvent) return;

    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const y = e.clientY - rect.top - dragOffset.y;
    
    const newStartTime = timeUtils.alignToGrid(yToTime(Math.max(0, y)));
    onEventMove(draggedEvent, newStartTime);
  };

  const handleMouseUp = () => {
    setDraggedEvent(null);
  };

  // 处理事件操作
  const handleEventAction = (eventId: string, action: 'complete' | 'skip' | 'postpone' | 'edit') => {
    const event = events.find(e => e.id === eventId);
    if (!event) return;

    switch (action) {
      case 'complete':
        createCompleteAnimation(eventId);
        onEventComplete(eventId);
        break;
      case 'skip':
        onEventSkip(eventId);
        break;
      case 'postpone':
        onEventPostpone(eventId);
        break;
      case 'edit':
        onEditEvent(event);
        break;
    }
    setSelectedEvent(null);
    setActionPosition(null);
  };

  return (
    <div className="relative" style={{ minHeight: `${GRID_COUNT * GRID_HEIGHT}px` }}>
      <canvas
        ref={canvasRef}
        width={GRID_WIDTH}
        height={GRID_COUNT * GRID_HEIGHT} // 完整16小时 (8AM-12AM)
        onClick={handleCanvasClick}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        className="border border-gray-300 cursor-pointer rounded-lg block"
        style={{ 
          width: '100%', 
          height: `${GRID_COUNT * GRID_HEIGHT}px`,
          display: 'block'
        }}
      />
      
      {/* 在事件块上显示操作按钮 */}
      {selectedEvent && actionPosition && (
        <div 
          className="fixed z-50 bg-white rounded-lg shadow-lg border p-2 flex gap-1"
          style={{ 
            left: actionPosition.x - 100, 
            top: actionPosition.y - 60,
            transform: 'translate(-50%, 0)'
          }}
        >
          <button
            onClick={() => handleEventAction(selectedEvent, 'complete')}
            className="px-2 py-1 bg-green-500 text-white rounded text-xs hover:bg-green-600 transition-colors"
            title="完成"
          >
            ✓
          </button>
          <button
            onClick={() => handleEventAction(selectedEvent, 'skip')}
            className="px-2 py-1 bg-yellow-500 text-white rounded text-xs hover:bg-yellow-600 transition-colors"
            title="跳过"
          >
            ⏭
          </button>
          <button
            onClick={() => handleEventAction(selectedEvent, 'postpone')}
            className="px-2 py-1 bg-blue-500 text-white rounded text-xs hover:bg-blue-600 transition-colors"
            title="推迟"
          >
            ⏰
          </button>
          <button
            onClick={() => handleEventAction(selectedEvent, 'edit')}
            className="px-2 py-1 bg-purple-500 text-white rounded text-xs hover:bg-purple-600 transition-colors"
            title="编辑"
          >
            ✏️
          </button>
        </div>
      )}

      {/* 鼓励语句动画 */}
      {showEncouragement && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div className="bg-green-100 text-green-800 px-6 py-3 rounded-full text-xl font-bold shadow-lg animate-bounce">
            {showEncouragement}
          </div>
        </div>
      )}
    </div>
  );
};