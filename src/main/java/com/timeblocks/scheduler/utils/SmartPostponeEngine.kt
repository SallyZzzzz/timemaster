package com.timeblocks.scheduler.utils

import com.timeblocks.scheduler.data.model.Event
import com.timeblocks.scheduler.data.model.EventStatus
import com.timeblocks.scheduler.data.model.TimeSlot

/**
 * 智能推迟引擎
 * 负责寻找合适的时间段来推迟事件
 */
class SmartPostponeEngine {
    
    companion object {
        private const val DAY_MINUTES = 24 * 60 // 1440分钟
        private const val MIN_SLOT_DURATION = 15 // 最小时间段15分钟
    }
    
    /**
     * 查找当天可用的时间段
     */
    fun findAvailableTimeSlots(
        date: String,
        requiredDuration: Int,
        existingEvents: List<Event>
    ): List<TimeSlot> {
        val occupied = mutableListOf<IntRange>()
        
        // 收集已占用时间段（排除已跳过的事件）
        existingEvents.filter { it.date == date && it.status != EventStatus.SKIPPED }
            .forEach { event ->
                val start = event.startTime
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
        if (currentStart < DAY_MINUTES) {
            val slotDuration = DAY_MINUTES - currentStart
            if (slotDuration >= requiredDuration) {
                availableSlots.add(TimeSlot(currentStart, slotDuration))
            }
        }
        
        return availableSlots.filter { it.duration >= requiredDuration }
    }
    
    /**
     * 寻找最佳推迟时间
     * 优先选择最近的时间段
     */
    fun findBestPostponeTime(
        currentTime: Int,
        requiredDuration: Int,
        availableSlots: List<TimeSlot>
    ): Int? {
        return availableSlots
            .filter { it.start > currentTime } // 只考虑当前时间之后的时间段
            .minByOrNull { it.start }?.start    // 选择最早的可用时间段
    }
    
    /**
     * 寻找最佳推迟时间（智能模式）
     * 考虑用户习惯和时间段偏好
     */
    fun findSmartPostponeTime(
        currentTime: Int,
        requiredDuration: Int,
        availableSlots: List<TimeSlot>,
        eventTitle: String
    ): Int? {
        val futureSlots = availableSlots.filter { it.start > currentTime }
        if (futureSlots.isEmpty()) return null
        
        // 根据事件类型调整推迟策略
        return when {
            eventTitle.contains("用餐") -> findMealTime(futureSlots, requiredDuration)
            eventTitle.contains("工作") || eventTitle.contains("学习") -> 
                findWorkTime(futureSlots, requiredDuration)
            eventTitle.contains("运动") -> findExerciseTime(futureSlots, requiredDuration)
            eventTitle.contains("休息") -> findRestTime(futureSlots, requiredDuration)
            else -> futureSlots.minByOrNull { it.start }?.start
        }
    }
    
    /**
     * 检查时间冲突
     */
    fun checkTimeConflict(
        startTime: Int,
        duration: Int,
        existingEvents: List<Event>
    ): Boolean {
        val newEndTime = startTime + duration
        
        return existingEvents.any { existing ->
            if (existing.status == EventStatus.SKIPPED) return@any false
            
            val existingEnd = existing.startTime + existing.duration
            !(newEndTime <= existing.startTime || startTime >= existingEnd)
        }
    }
    
    /**
     * 合并重叠的时间范围
     */
    private fun mergeTimeRanges(ranges: List<IntRange>): List<IntRange> {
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
    
    /**
     * 为用餐事件寻找合适时间
     * 优先选择传统用餐时间段
     */
    private fun findMealTime(slots: List<TimeSlot>, duration: Int): Int? {
        val mealTimes = listOf(
            7 * 60 to 9 * 60,    // 早餐时间 7:00-9:00
            11 * 60 to 14 * 60,  // 午餐时间 11:00-14:00
            17 * 60 to 20 * 60   // 晚餐时间 17:00-20:00
        )
        
        for ((start, end) in mealTimes) {
            val suitableSlot = slots.find { slot ->
                slot.start <= start && slot.start + slot.duration >= start + duration
            }
            if (suitableSlot != null) {
                return maxOf(start, suitableSlot.start)
            }
        }
        
        return slots.minByOrNull { it.start }?.start
    }
    
    /**
     * 为工作/学习事件寻找合适时间
     * 优先选择工作时间段
     */
    private fun findWorkTime(slots: List<TimeSlot>, duration: Int): Int? {
        val workHours = listOf(
            9 * 60 to 12 * 60,   // 上午工作时间 9:00-12:00
            14 * 60 to 18 * 60   // 下午工作时间 14:00-18:00
        )
        
        for ((start, end) in workHours) {
            val suitableSlot = slots.find { slot ->
                slot.start <= start && slot.start + slot.duration >= start + duration
            }
            if (suitableSlot != null) {
                return maxOf(start, suitableSlot.start)
            }
        }
        
        return slots.minByOrNull { it.start }?.start
    }
    
    /**
     * 为运动事件寻找合适时间
     * 优先选择早晨或傍晚时间
     */
    private fun findExerciseTime(slots: List<TimeSlot>, duration: Int): Int? {
        val exerciseTimes = listOf(
            6 * 60 to 8 * 60,    // 晨练时间 6:00-8:00
            18 * 60 to 21 * 60   // 晚练时间 18:00-21:00
        )
        
        for ((start, end) in exerciseTimes) {
            val suitableSlot = slots.find { slot ->
                slot.start <= start && slot.start + slot.duration >= start + duration
            }
            if (suitableSlot != null) {
                return maxOf(start, suitableSlot.start)
            }
        }
        
        return slots.minByOrNull { it.start }?.start
    }
    
    /**
     * 为休息事件寻找合适时间
     * 优先选择下午或晚上时间
     */
    private fun findRestTime(slots: List<TimeSlot>, duration: Int): Int? {
        val restTimes = listOf(
            13 * 60 to 15 * 60,  // 午休时间 13:00-15:00
            21 * 60 to 23 * 60   // 晚休时间 21:00-23:00
        )
        
        for ((start, end) in restTimes) {
            val suitableSlot = slots.find { slot ->
                slot.start <= start && slot.start + slot.duration >= start + duration
            }
            if (suitableSlot != null) {
                return maxOf(start, suitableSlot.start)
            }
        }
        
        return slots.minByOrNull { it.start }?.start
    }
}