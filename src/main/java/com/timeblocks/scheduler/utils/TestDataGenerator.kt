package com.timeblocks.scheduler.utils

import com.timeblocks.scheduler.data.dao.EventDao
import com.timeblocks.scheduler.data.model.Event
import com.timeblocks.scheduler.data.model.EventStatus
import java.text.SimpleDateFormat
import java.util.*

/**
 * 测试数据生成器
 * 用于演示和测试功能
 */
object TestDataGenerator {
    
    private val dateFormat = SimpleDateFormat("yyyy-MM-dd", Locale.getDefault())
    
    /**
     * 生成今天的测试事件数据
     */
    fun generateTodayEvents(): List<Event> {
        val today = dateFormat.format(Date())
        
        return listOf(
            Event(
                title = "晨练",
                date = today,
                startTime = 6 * 60 + 30, // 6:30
                duration = 30,
                color = 1,
                reminderMinutes = 5,
                notes = "跑步30分钟"
            ),
            Event(
                title = "早餐",
                date = today,
                startTime = 7 * 60 + 30, // 7:30
                duration = 30,
                color = 2,
                reminderMinutes = 5,
                notes = "营养早餐"
            ),
            Event(
                title = "工作会议",
                date = today,
                startTime = 9 * 60, // 9:00
                duration = 90,
                color = 4,
                reminderMinutes = 15,
                notes = "项目评审会议"
            ),
            Event(
                title = "午餐",
                date = today,
                startTime = 12 * 60, // 12:00
                duration = 60,
                color = 2,
                reminderMinutes = 10,
                notes = null
            ),
            Event(
                title = "学习时间",
                date = today,
                startTime = 14 * 60, // 14:00
                duration = 120,
                color = 3,
                reminderMinutes = 5,
                notes = "Android开发学习"
            ),
            Event(
                title = "运动",
                date = today,
                startTime = 17 * 60, // 17:00
                duration = 60,
                color = 5,
                reminderMinutes = 10,
                notes = "健身房训练"
            ),
            Event(
                title = "晚餐",
                date = today,
                startTime = 19 * 60, // 19:00
                duration = 45,
                color = 2,
                reminderMinutes = 5,
                notes = null
            ),
            Event(
                title = "阅读",
                date = today,
                startTime = 21 * 60, // 21:00
                duration = 60,
                color = 7,
                reminderMinutes = 0,
                notes = "技术书籍阅读"
            )
        )
    }
    
    /**
     * 初始化测试数据到数据库
     */
    fun initializeTestData(eventDao: EventDao) {
        val events = generateTodayEvents()
        for (event in events) {
            eventDao.insert(event)
        }
    }
    
    /**
     * 生成一周的模板数据
     */
    fun generateWeeklyTemplate(): Map<Int, List<Event>> {
        val baseDate = "2026-04-07" // 假设的周一
        
        return mapOf(
            1 to generateWorkdayEvents(baseDate, 1), // 周一
            2 to generateWorkdayEvents(baseDate, 2), // 周二
            3 to generateWorkdayEvents(baseDate, 3), // 周三
            4 to generateWorkdayEvents(baseDate, 4), // 周四
            5 to generateWorkdayEvents(baseDate, 5), // 周五
            6 to generateWeekendEvents(baseDate, 6), // 周六
            7 to generateWeekendEvents(baseDate, 7)  // 周日
        )
    }
    
    private fun generateWorkdayEvents(baseDate: String, dayOffset: Int): List<Event> {
        val calendar = Calendar.getInstance().apply {
            time = SimpleDateFormat("yyyy-MM-dd", Locale.getDefault()).parse(baseDate)!!
            add(Calendar.DAY_OF_MONTH, dayOffset - 1)
        }
        val date = dateFormat.format(calendar.time)
        
        return listOf(
            Event(
                title = "晨练",
                date = date,
                startTime = 6 * 60 + 30,
                duration = 30,
                color = 1,
                reminderMinutes = 5,
                notes = null
            ),
            Event(
                title = "早餐",
                date = date,
                startTime = 7 * 60 + 30,
                duration = 30,
                color = 2,
                reminderMinutes = 5,
                notes = null
            ),
            Event(
                title = "工作",
                date = date,
                startTime = 9 * 60,
                duration = 240, // 4小时
                color = 4,
                reminderMinutes = 15,
                notes = "专注工作时间"
            ),
            Event(
                title = "午餐",
                date = date,
                startTime = 12 * 60 + 30,
                duration = 60,
                color = 2,
                reminderMinutes = 10,
                notes = null
            ),
            Event(
                title = "工作",
                date = date,
                startTime = 14 * 60,
                duration = 180, // 3小时
                color = 4,
                reminderMinutes = 0,
                notes = "下午工作时间"
            ),
            Event(
                title = "运动",
                date = date,
                startTime = 18 * 60,
                duration = 60,
                color = 5,
                reminderMinutes = 10,
                notes = null
            ),
            Event(
                title = "晚餐",
                date = date,
                startTime = 19 * 60 + 30,
                duration = 45,
                color = 2,
                reminderMinutes = 5,
                notes = null
            )
        )
    }
    
    private fun generateWeekendEvents(baseDate: String, dayOffset: Int): List<Event> {
        val calendar = Calendar.getInstance().apply {
            time = SimpleDateFormat("yyyy-MM-dd", Locale.getDefault()).parse(baseDate)!!
            add(Calendar.DAY_OF_MONTH, dayOffset - 1)
        }
        val date = dateFormat.format(calendar.time)
        
        return listOf(
            Event(
                title = "睡个懒觉",
                date = date,
                startTime = 8 * 60,
                duration = 60,
                color = 6,
                reminderMinutes = 0,
                notes = "周末放松时间"
            ),
            Event(
                title = "早午餐",
                date = date,
                startTime = 10 * 60,
                duration = 60,
                color = 2,
                reminderMinutes = 5,
                notes = null
            ),
            Event(
                title = "户外活动",
                date = date,
                startTime = 14 * 60,
                duration = 120,
                color = 8,
                reminderMinutes = 15,
                notes = "公园散步或户外运动"
            ),
            Event(
                title = "购物",
                date = date,
                startTime = 16 * 60 + 30,
                duration = 90,
                color = 3,
                reminderMinutes = 10,
                notes = "周末采购"
            ),
            Event(
                title = "晚餐",
                date = date,
                startTime = 18 * 60 + 30,
                duration = 60,
                color = 2,
                reminderMinutes = 5,
                notes = null
            ),
            Event(
                title = "娱乐时间",
                date = date,
                startTime = 20 * 60,
                duration = 120,
                color = 7,
                reminderMinutes = 0,
                notes = "电影或游戏时间"
            )
        )
    }
}