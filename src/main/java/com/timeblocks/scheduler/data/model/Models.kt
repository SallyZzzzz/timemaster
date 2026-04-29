package com.timeblocks.scheduler.data.model

/**
 * 事件数据模型
 */
data class Event(
    val id: Long = 0,
    val title: String,
    val date: String,  // 格式: YYYY-MM-DD
    val startTime: Int,  // 分钟数(0-1439)
    val duration: Int,   // 持续时间(分钟)
    val color: Int,      // 颜色ID
    val reminderMinutes: Int?, // 提前提醒时间
    val notes: String?,
    val status: EventStatus = EventStatus.NORMAL,
    val createdAt: String = "",
    val updatedAt: String = ""
) {
    /**
     * 获取结束时间（分钟）
     */
    val endTime: Int
        get() = startTime + duration
    
    /**
     * 获取时间范围文本
     */
    fun getTimeRangeText(): String {
        val startHour = startTime / 60
        val startMinute = startTime % 60
        val endHour = endTime / 60
        val endMinute = endTime % 60
        
        return String.format("%02d:%02d-%02d:%02d", startHour, startMinute, endHour, endMinute)
    }
    
    /**
     * 获取开始时间文本
     */
    fun getStartTimeText(): String {
        val hour = startTime / 60
        val minute = startTime % 60
        return String.format("%02d:%02d", hour, minute)
    }
}

/**
 * 事件状态枚举
 */
enum class EventStatus(val value: Int) {
    NORMAL(0),      // 正常
    COMPLETED(1),   // 已完成
    SKIPPED(2)      // 已跳过
}

/**
 * 模板数据模型
 */
data class Template(
    val id: Long = 0,
    val name: String,
    val dayOfWeek: Int, // 1-7 (周一到周日)
    val templateData: String, // JSON格式的事件列表
    val createdAt: String = ""
)

/**
 * 事件类型数据模型
 */
data class EventType(
    val id: Long = 0,
    val name: String,
    val defaultColor: Int,
    val defaultDuration: Int,
    val isCustom: Boolean = true
)

/**
 * 操作日志数据模型
 */
data class EventAction(
    val id: Long = 0,
    val eventId: Long,
    val actionType: ActionType,
    val originalDate: String,
    val originalStartTime: Int?,
    val newStartTime: Int?,
    val actionDate: String = ""
)

/**
 * 操作类型枚举
 */
enum class ActionType(val value: Int) {
    COMPLETED(1),   // 完成
    SKIPPED(2),     // 跳过
    POSTPONED(3)    // 推迟
}

/**
 * 时间段数据模型
 */
data class TimeSlot(
    val start: Int,     // 开始时间（分钟）
    val duration: Int   // 持续时间（分钟）
) {
    val end: Int
        get() = start + duration
}