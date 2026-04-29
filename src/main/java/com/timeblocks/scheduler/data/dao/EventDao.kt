package com.timeblocks.scheduler.data.dao

import android.content.ContentValues
import android.database.Cursor
import android.database.sqlite.SQLiteDatabase
import com.timeblocks.scheduler.data.database.DatabaseHelper
import com.timeblocks.scheduler.data.model.*
import java.text.SimpleDateFormat
import java.util.*

/**
 * 事件数据访问对象
 */
class EventDao(private val dbHelper: DatabaseHelper) {
    
    private val dateFormat = SimpleDateFormat("yyyy-MM-dd HH:mm:ss", Locale.getDefault())
    
    /**
     * 插入事件
     */
    fun insert(event: Event): Long {
        val db = dbHelper.writableDatabase
        val values = ContentValues().apply {
            put(DatabaseHelper.COLUMN_TITLE, event.title)
            put(DatabaseHelper.COLUMN_DATE, event.date)
            put(DatabaseHelper.COLUMN_START_TIME, event.startTime)
            put(DatabaseHelper.COLUMN_DURATION, event.duration)
            put(DatabaseHelper.COLUMN_COLOR, event.color)
            put(DatabaseHelper.COLUMN_REMINDER_MINUTES, event.reminderMinutes)
            put(DatabaseHelper.COLUMN_NOTES, event.notes)
            put(DatabaseHelper.COLUMN_STATUS, event.status.value)
        }
        
        return db.insert(DatabaseHelper.TABLE_EVENTS, null, values)
    }
    
    /**
     * 更新事件
     */
    fun update(event: Event): Int {
        val db = dbHelper.writableDatabase
        val values = ContentValues().apply {
            put(DatabaseHelper.COLUMN_TITLE, event.title)
            put(DatabaseHelper.COLUMN_DATE, event.date)
            put(DatabaseHelper.COLUMN_START_TIME, event.startTime)
            put(DatabaseHelper.COLUMN_DURATION, event.duration)
            put(DatabaseHelper.COLUMN_COLOR, event.color)
            put(DatabaseHelper.COLUMN_REMINDER_MINUTES, event.reminderMinutes)
            put(DatabaseHelper.COLUMN_NOTES, event.notes)
            put(DatabaseHelper.COLUMN_STATUS, event.status.value)
            put(DatabaseHelper.COLUMN_UPDATED_AT, dateFormat.format(Date()))
        }
        
        return db.update(
            DatabaseHelper.TABLE_EVENTS, 
            values, 
            "${DatabaseHelper.COLUMN_ID} = ?", 
            arrayOf(event.id.toString())
        )
    }
    
    /**
     * 删除事件
     */
    fun delete(eventId: Long): Int {
        val db = dbHelper.writableDatabase
        return db.delete(
            DatabaseHelper.TABLE_EVENTS,
            "${DatabaseHelper.COLUMN_ID} = ?",
            arrayOf(eventId.toString())
        )
    }
    
    /**
     * 根据ID获取事件
     */
    fun getById(eventId: Long): Event? {
        val db = dbHelper.readableDatabase
        val cursor = db.query(
            DatabaseHelper.TABLE_EVENTS,
            null,
            "${DatabaseHelper.COLUMN_ID} = ?",
            arrayOf(eventId.toString()),
            null,
            null,
            null
        )
        
        return cursor.use { 
            if (it.moveToFirst()) cursorToEvent(it) else null
        }
    }
    
    /**
     * 获取指定日期的所有事件
     */
    fun getEventsByDate(date: String): List<Event> {
        val db = dbHelper.readableDatabase
        val cursor = db.query(
            DatabaseHelper.TABLE_EVENTS,
            null,
            "${DatabaseHelper.COLUMN_DATE} = ?",
            arrayOf(date),
            null,
            null,
            "${DatabaseHelper.COLUMN_START_TIME} ASC"
        )
        
        val events = mutableListOf<Event>()
        cursor.use {
            while (it.moveToNext()) {
                events.add(cursorToEvent(it))
            }
        }
        return events
    }
    
    /**
     * 获取指定日期范围内的事件
     */
    fun getEventsByDateRange(startDate: String, endDate: String): List<Event> {
        val db = dbHelper.readableDatabase
        val cursor = db.query(
            DatabaseHelper.TABLE_EVENTS,
            null,
            "${DatabaseHelper.COLUMN_DATE} BETWEEN ? AND ?",
            arrayOf(startDate, endDate),
            null,
            null,
            "${DatabaseHelper.COLUMN_DATE} ASC, ${DatabaseHelper.COLUMN_START_TIME} ASC"
        )
        
        val events = mutableListOf<Event>()
        cursor.use {
            while (it.moveToNext()) {
                events.add(cursorToEvent(it))
            }
        }
        return events
    }
    
    /**
     * 更新事件状态
     */
    fun updateStatus(eventId: Long, status: EventStatus): Int {
        val db = dbHelper.writableDatabase
        val values = ContentValues().apply {
            put(DatabaseHelper.COLUMN_STATUS, status.value)
            put(DatabaseHelper.COLUMN_UPDATED_AT, dateFormat.format(Date()))
        }
        
        return db.update(
            DatabaseHelper.TABLE_EVENTS,
            values,
            "${DatabaseHelper.COLUMN_ID} = ?",
            arrayOf(eventId.toString())
        )
    }
    
    /**
     * 更新事件时间
     */
    fun updateTime(eventId: Long, startTime: Int, duration: Int): Int {
        val db = dbHelper.writableDatabase
        val values = ContentValues().apply {
            put(DatabaseHelper.COLUMN_START_TIME, startTime)
            put(DatabaseHelper.COLUMN_DURATION, duration)
            put(DatabaseHelper.COLUMN_UPDATED_AT, dateFormat.format(Date()))
        }
        
        return db.update(
            DatabaseHelper.TABLE_EVENTS,
            values,
            "${DatabaseHelper.COLUMN_ID} = ?",
            arrayOf(eventId.toString())
        )
    }
    
    /**
     * 获取指定日期的有效事件（排除已跳过的事件）
     */
    fun getActiveEventsByDate(date: String): List<Event> {
        val db = dbHelper.readableDatabase
        val cursor = db.query(
            DatabaseHelper.TABLE_EVENTS,
            null,
            "${DatabaseHelper.COLUMN_DATE} = ? AND ${DatabaseHelper.COLUMN_STATUS} != ?",
            arrayOf(date, EventStatus.SKIPPED.value.toString()),
            null,
            null,
            "${DatabaseHelper.COLUMN_START_TIME} ASC"
        )
        
        val events = mutableListOf<Event>()
        cursor.use {
            while (it.moveToNext()) {
                events.add(cursorToEvent(it))
            }
        }
        return events
    }
    
    /**
     * 将Cursor转换为Event对象
     */
    private fun cursorToEvent(cursor: Cursor): Event {
        return Event(
            id = cursor.getLong(cursor.getColumnIndexOrThrow(DatabaseHelper.COLUMN_ID)),
            title = cursor.getString(cursor.getColumnIndexOrThrow(DatabaseHelper.COLUMN_TITLE)),
            date = cursor.getString(cursor.getColumnIndexOrThrow(DatabaseHelper.COLUMN_DATE)),
            startTime = cursor.getInt(cursor.getColumnIndexOrThrow(DatabaseHelper.COLUMN_START_TIME)),
            duration = cursor.getInt(cursor.getColumnIndexOrThrow(DatabaseHelper.COLUMN_DURATION)),
            color = cursor.getInt(cursor.getColumnIndexOrThrow(DatabaseHelper.COLUMN_COLOR)),
            reminderMinutes = if (cursor.isNull(cursor.getColumnIndexOrThrow(DatabaseHelper.COLUMN_REMINDER_MINUTES))) null 
                            else cursor.getInt(cursor.getColumnIndexOrThrow(DatabaseHelper.COLUMN_REMINDER_MINUTES)),
            notes = cursor.getString(cursor.getColumnIndexOrThrow(DatabaseHelper.COLUMN_NOTES)),
            status = EventStatus.values().find { it.value == cursor.getInt(cursor.getColumnIndexOrThrow(DatabaseHelper.COLUMN_STATUS)) }
                ?: EventStatus.NORMAL,
            createdAt = cursor.getString(cursor.getColumnIndexOrThrow(DatabaseHelper.COLUMN_CREATED_AT)) ?: "",
            updatedAt = cursor.getString(cursor.getColumnIndexOrThrow(DatabaseHelper.COLUMN_UPDATED_AT)) ?: ""
        )
    }
}