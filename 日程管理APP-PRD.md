# 日程管理手机APP PRD文档

## 1. 项目概述

### 1.1 项目名称
TimeBlocks - 智能日程管理APP

### 1.2 项目描述
一款基于时间块拖拽的日程管理手机应用，采用日历视图，以15分钟为最小时间单位，支持自定义事件、模板复制和智能提醒功能。

### 1.3 项目目标
- 提供直观的可视化日程管理体验
- 简化日程创建和编辑流程
- 提高用户时间管理效率
- 支持周期性日程的快速设置

### 1.4 目标用户
- 需要精细化时间管理的个人用户
- 生活规律化需求较高的用户
- 希望提升时间利用效率的用户群体

## 2. 功能需求

### 2.1 核心功能架构

```
日程管理APP
├── 日历视图模块
│   ├── 时间网格显示（15分钟单位）
│   ├── 日程事件块展示
│   └── 拖拽操作支持
├── 事件管理模块
│   ├── 自定义事件创建
│   ├── 事件模板管理
│   ├── 事件编辑功能
│   └── 事件状态操作（完成/跳过/推迟）
├── 模板复制模块
│   ├── 周模板创建
│   ├── 模板应用功能
│   └── 批量调整功能
├── 智能推迟引擎
│   ├── 空白时间段检测
│   ├── 最佳时间推荐
│   └── 冲突解决算法
└── 提醒通知模块
    ├── 定时提醒
    ├── 推送通知
    └── 提醒设置管理
```

### 2.2 详细功能规格

#### 2.2.1 日历视图 (主界面)

**视图结构**
- **时间轴**：左侧显示时间，从00:00到23:45，每15分钟一格
- **日期选择**：顶部日期切换器，支持滑动切换日期
- **事件展示**：时间网格中显示彩色事件块
- **视图模式**：日视图（主要）、周视图（可选）

**交互功能**
- 上下滚动查看不同时间段
- 左右滑动切换日期
- 点击空白区域创建新事件
- 长按事件块进入编辑模式

#### 2.2.2 事件块系统

**事件块属性**
- **标题**：用户自定义事件名称（如"用餐"、"洗衣"、"学习"）
- **时间**：开始时间和持续时长，最小单位15分钟
- **颜色**：8种预设颜色，便于分类识别
- **备注**：可选的详细说明信息
- **提醒设置**：提前提醒时间（0-60分钟可选）

**拖拽操作**
- **垂直拖拽**：调整事件时间（上下移动改变开始时间）
- **边缘拖拽**：调整事件时长（拖拽上下边缘改变持续时间）
- **整体拖拽**：保持时长不变，仅改变开始时间
- **视觉反馈**：拖拽时显示时间信息和网格对齐线

**事件状态操作**
- **完成操作**：
  - 点击事件块右上角的✓按钮标记为已完成
  - 事件块显示删除线效果，透明度降低至60%
  - 触发可爱动效：小星星从事件块中心向外散开，伴随轻微震动反馈
  - 随机显示鼓励文字："太棒了！🎉"、"又完成一项！💪"、"继续加油！⭐"
  - 完成状态仅对当天有效，不影响模板和后续日期
  
- **跳过操作**：
  - 长按事件块显示操作菜单，选择"跳过"选项
  - 事件块立即从当天日程中隐藏，释放时间块供其他安排
  - 跳过记录保存到操作日志，用于统计分析
  - 仅对当天生效，明天和周模板不受影响
  
- **推迟操作**：
  - 点击事件块左上角的⏰按钮或选择"推迟"选项
  - 系统智能搜索当天最近的可用时间段（需满足事件原始时长要求）
  - 自动将事件移动到找到的时间段，如果有冲突则寻找下一个可用段
  - 如当天无合适时间段，弹出提示："今日无合适时间，是否推迟到明天？"
  - 推迟操作仅影响当天实例，不修改周模板设定

#### 2.2.3 自定义事件管理

**事件模板库**
- **预设事件**：用餐、洗衣、晾晒、学习、工作、运动、休息等
- **自定义事件**：用户可创建个人专属事件类型
- **快速创建**：常用事件可设为收藏，快速添加

**事件编辑功能**
```
创建/编辑事件界面：
┌─────────────────────────┐
│ 事件名称: [用餐        ] │
│ 开始时间: [12:00       ] │
│ 持续时长: [30分钟  ▼]   │
│ 事件颜色: ●○○○○○○○     │
│ 提醒时间: [提前5分钟 ▼] │
│ 备注信息: [           ] │
│                         │
│   [保存]    [取消]     │
└─────────────────────────┘
```

#### 2.2.4 周模板功能

**模板创建流程**
1. 用户在某个周一设置完整日程
2. 系统提示"设为周一模板"
3. 用户确认后保存为周一模板
4. 支持创建周二到周日的不同模板

**模板应用**
- **一键应用**：选择空白日期，应用对应星期模板
- **批量应用**：选择日期范围，批量应用模板
- **智能跳过**：自动跳过已有安排的日期
- **微调功能**：应用模板后支持单独调整某天

**模板管理**
```
模板管理界面：
┌─────────────────────────┐
│ 我的模板                │
│                         │
│ 周一模板    [编辑][应用] │
│ │ 07:00 晨练 (30分钟)   │
│ │ 08:00 早餐 (30分钟)   │
│ │ 09:00 工作 (4小时)    │
│ │ ...                   │
│                         │
│ 周二模板    [编辑][应用] │
│ │ 暂未设置              │
│                         │
│ [创建新模板]            │
└─────────────────────────┘
```

#### 2.2.5 提醒通知系统

**提醒触发机制**
- **准时提醒**：事件开始时间点提醒
- **提前提醒**：用户设定的提前时间（1-60分钟）
- **智能提醒**：结合手机勿扰模式，智能选择提醒方式

**提醒方式**
- **推送通知**：系统通知栏推送
- **声音提醒**：可自定义提醒铃声
- **震动提醒**：配合声音或单独震动
- **屏幕提醒**：弹窗显示事件详情

**提醒内容**
```
通知示例：
┌─────────────────────────┐
│ 📅 TimeBlocks           │
│                         │
│ 🍽️ 该用餐啦！           │
│ 时间: 12:00-12:30       │
│ 备注: 记得补充维生素     │
│                         │
│ [稍后提醒] [完成] [编辑] │
└─────────────────────────┘
```

## 3. 技术架构

### 3.1 开发技术栈

**前端框架**
- **Android Native**：使用Kotlin/Java开发
- **UI Framework**：Android原生UI组件
- **动画框架**：属性动画系统实现拖拽效果

**数据存储**
- **本地数据库**：SQLite存储日程数据
- **SharedPreferences**：存储用户设置和偏好

**核心组件**
- **自定义View**：时间网格和事件块渲染
- **拖拽系统**：触摸事件处理和动画
- **通知服务**：AlarmManager + NotificationManager
- **时间计算**：时间转换和网格定位算法

### 3.2 核心算法

#### 时间网格计算
```kotlin
// 15分钟网格计算
fun timeToGridPosition(hour: Int, minute: Int): Int {
    val totalMinutes = hour * 60 + minute
    return totalMinutes / 15 // 返回网格位置
}

fun gridToTime(gridPosition: Int): Pair<Int, Int> {
    val totalMinutes = gridPosition * 15
    val hour = totalMinutes / 60
    val minute = totalMinutes % 60
    return Pair(hour, minute)
}
```

#### 拖拽冲突检测
```kotlin
fun checkTimeConflict(newEvent: Event, existingEvents: List<Event>): Boolean {
    return existingEvents.any { existing ->
        !(newEvent.endTime <= existing.startTime || 
          newEvent.startTime >= existing.endTime)
    }
}
```

#### 智能推迟算法
```kotlin
// 查找当天可用的时间段
fun findAvailableTimeSlots(
    date: String,
    requiredDuration: Int, // 分钟
    existingEvents: List<Event>
): List<TimeSlot> {
    val dayMinutes = 24 * 60 // 1440分钟
    val occupied = mutableListOf<IntRange>()
    
    // 收集已占用时间段
    existingEvents.filter { it.date == date && it.status != 2 } // 排除已跳过的事件
        .forEach { event ->
            val start = event.start_time
            val end = start + event.duration
            occupied.add(start until end)
        }
    
    // 合并重叠时间段
    val mergedOccupied = mergeTimeRanges(occupied)
    
    // 查找空白时间段
    val availableSlots = mutableListOf<TimeSlot>()
    var currentStart = 0
    
    for (range in mergedOccupied.sortedBy { it.first }) {
        if (currentStart < range.first) {
            val slotDuration = range.first - currentStart
            if (slotDuration >= requiredDuration) {
                availableSlots.add(TimeSlot(currentStart, slotDuration))
            }
        }
        currentStart = range.last + 1
    }
    
    // 检查最后一个时间段到当天结束
    if (currentStart < dayMinutes) {
        val slotDuration = dayMinutes - currentStart
        if (slotDuration >= requiredDuration) {
            availableSlots.add(TimeSlot(currentStart, slotDuration))
        }
    }
    
    return availableSlots.filter { it.duration >= requiredDuration }
}

// 寻找最佳推迟时间（优先选择最近的时间段）
fun findBestPostponeTime(
    currentTime: Int,
    requiredDuration: Int,
    availableSlots: List<TimeSlot>
): Int? {
    return availableSlots
        .filter { it.start > currentTime } // 只考虑当前时间之后的时间段
        .minByOrNull { it.start }?.start    // 选择最早的可用时间段
}

data class TimeSlot(val start: Int, val duration: Int)

// 合并重叠的时间范围
fun mergeTimeRanges(ranges: List<IntRange>): List<IntRange> {
    if (ranges.isEmpty()) return emptyList()
    
    val sorted = ranges.sortedBy { it.first }
    val merged = mutableListOf<IntRange>()
    var current = sorted.first()
    
    for (range in sorted.drop(1)) {
        if (range.first <= current.last + 1) {
            current = current.first..maxOf(current.last, range.last)
        } else {
            merged.add(current)
            current = range
        }
    }
    merged.add(current)
    return merged
}
```

## 4. 用户体验设计

### 4.1 界面设计原则

**简洁清晰**
- 主界面以日历网格为核心
- 使用直观的颜色编码区分不同事件
- 减少不必要的装饰元素

**操作流畅**
- 拖拽操作响应灵敏
- 平滑的动画过渡
- 触觉反馈增强操作感知

**信息层次**
- 重要信息优先显示
- 合理的信息密度
- 清晰的视觉层次

### 4.2 主界面布局

```
主界面结构：
┌─────────────────────────┐ ← 状态栏
│ 📅 2026年4月8日 星期二    │ ← 日期标题栏
│    ← 今天 →              │ ← 日期切换
├─────────────────────────┤
│06:00 ┌─────────────────┐ │ ← 时间轴+事件区域
│     │                 │ │
│06:15 │   🏃 晨练       │ │
│     │   (30分钟)      │ │
│06:30 └─────────────────┘ │
│06:45                     │
│07:00 ┌─────────────────┐ │
│     │   🍽️ 早餐       │ │
│07:15 └─────────────────┘ │
│07:30                     │
│...                      │
├─────────────────────────┤
│  [+] [模板] [设置]      │ ← 底部工具栏
└─────────────────────────┘
```

### 4.3 交互流程

#### 创建事件流程
```
用户操作流程：
1. 点击空白时间段 → 2. 弹出快速创建菜单 → 3. 选择事件类型
   ↓
4. 设置事件详情 → 5. 确认保存 → 6. 事件块显示在日历中
```

#### 模板应用流程
```
模板应用流程：
1. 进入模板管理 → 2. 选择要应用的模板 → 3. 选择目标日期
   ↓
4. 确认应用 → 5. 系统检测冲突 → 6. 完成应用/提示调整
```

## 5. 数据库设计

### 5.1 核心数据表

#### 事件表 (events)
```sql
CREATE TABLE events (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    date TEXT NOT NULL,
    start_time INTEGER NOT NULL,  -- 分钟数(0-1439)
    duration INTEGER NOT NULL,    -- 持续时间(分钟)
    color INTEGER NOT NULL,       -- 颜色ID
    reminder_minutes INTEGER,     -- 提前提醒时间
    notes TEXT,
    status INTEGER DEFAULT 0,     -- 0:正常 1:已完成 2:已跳过
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
```

#### 模板表 (templates)
```sql
CREATE TABLE templates (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    day_of_week INTEGER NOT NULL, -- 1-7 (周一到周日)
    template_data TEXT NOT NULL,  -- JSON格式的事件列表
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
```

#### 事件类型表 (event_types)
```sql
CREATE TABLE event_types (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT UNIQUE NOT NULL,
    default_color INTEGER,
    default_duration INTEGER,
    is_custom INTEGER DEFAULT 1
);
```

#### 操作日志表 (event_actions)
```sql
CREATE TABLE event_actions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    event_id INTEGER NOT NULL,
    action_type INTEGER NOT NULL,   -- 1:完成 2:跳过 3:推迟
    original_date TEXT NOT NULL,
    original_start_time INTEGER,
    new_start_time INTEGER,         -- 推迟操作的新时间
    action_date DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (event_id) REFERENCES events (id)
);
```

## 6. 开发计划

### 6.1 开发阶段

**Phase 1: 核心框架 (3天)**
- Android项目搭建
- 数据库设计和实现
- 基础UI框架搭建
- 时间网格视图实现

**Phase 2: 事件系统 (5天)**
- 事件创建和编辑功能
- 拖拽操作实现
- 事件块渲染和交互
- 时间计算和冲突检测
- 事件状态操作（完成/跳过/推迟）
- 智能推迟引擎和算法实现
- 动效系统（完成动画、鼓励文字）

**Phase 3: 模板功能 (3天)**
- 模板创建和管理
- 模板应用逻辑
- 批量操作功能

**Phase 4: 通知系统 (2天)**
- 提醒通知实现
- 系统通知集成
- 提醒设置管理

**Phase 5: 优化完善 (3天)**
- UI/UX优化
- 性能优化
- 测试和调试
- 打包APK

### 6.2 交付物清单

**代码资源**
- Android Studio项目源码
- 完整的Kotlin/Java代码
- 资源文件和布局
- 数据库脚本

**应用文件**
- 可直接安装的APK文件
- 应用图标和启动画面
- 必要的权限配置

**文档资料**
- 用户使用说明
- 功能演示截图
- 安装和使用指南

## 7. 风险评估与解决方案

### 7.1 技术风险

**拖拽性能问题**
- 风险：复杂拖拽可能影响界面流畅度
- 解决：优化渲染算法，使用硬件加速

**通知权限限制**
- 风险：Android系统通知权限限制
- 解决：引导用户开启通知权限，提供权限申请流程

### 7.2 用户体验风险

**学习成本问题**
- 风险：拖拽操作对部分用户可能不直观
- 解决：提供新手引导和操作提示

**数据丢失风险**
- 风险：应用卸载或系统问题导致数据丢失
- 解决：实现数据备份和恢复功能

## 8. 成功标准

### 8.1 功能标准
- ✅ 15分钟精度的时间管理
- ✅ 流畅的拖拽操作体验
- ✅ 可靠的模板复制功能
- ✅ 准确的定时提醒功能
- ✅ 稳定的本地数据存储

### 8.2 性能标准
- 应用启动时间 < 2秒
- 拖拽操作响应时间 < 100ms
- 数据库操作响应时间 < 200ms
- 内存占用 < 100MB
- APK大小 < 20MB

### 8.3 兼容性标准
- 支持Android 7.0 (API 24) 及以上版本
- 适配主流屏幕分辨率
- 支持深色模式
- 兼容不同厂商的Android系统

---

**文档版本**: v1.0  
**创建时间**: 2026年4月8日  
**预计开发周期**: 2-3周  
**目标用户群体**: 个人时间管理用户