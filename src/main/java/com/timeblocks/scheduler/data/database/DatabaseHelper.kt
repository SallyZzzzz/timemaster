package com.timeblocks.scheduler.data.database

import android.content.Context
import android.database.sqlite.SQLiteDatabase
import android.database.sqlite.SQLiteOpenHelper

/**
 * TimeBlocks数据库辅助类
 */
class DatabaseHelper(context: Context) : SQLiteOpenHelper(context, DATABASE_NAME, null, DATABASE_VERSION) {
    
    companion object {
        const val DATABASE_NAME = "timeblocks.db"
        const val DATABASE_VERSION = 1
        
        // 表名
        const val TABLE_EVENTS = "events"
        const val TABLE_TEMPLATES = "templates"
        const val TABLE_EVENT_TYPES = "event_types"
        const val TABLE_EVENT_ACTIONS = "event_actions"
        
        // 事件表字段
        const val COLUMN_ID = "id"
        const val COLUMN_TITLE = "title"
        const val COLUMN_DATE = "date"
        const val COLUMN_START_TIME = "start_time"
        const val COLUMN_DURATION = "duration"
        const val COLUMN_COLOR = "color"
        const val COLUMN_REMINDER_MINUTES = "reminder_minutes"
        const val COLUMN_NOTES = "notes"
        const val COLUMN_STATUS = "status"
        const val COLUMN_CREATED_AT = "created_at"
        const val COLUMN_UPDATED_AT = "updated_at"
        
        // 模板表字段
        const val COLUMN_NAME = "name"
        const val COLUMN_DAY_OF_WEEK = "day_of_week"
        const val COLUMN_TEMPLATE_DATA = "template_data"
        
        // 事件类型表字段
        const val COLUMN_DEFAULT_COLOR = "default_color"
        const val COLUMN_DEFAULT_DURATION = "default_duration"
        const val COLUMN_IS_CUSTOM = "is_custom"
        
        // 操作日志表字段
        const val COLUMN_EVENT_ID = "event_id"
        const val COLUMN_ACTION_TYPE = "action_type"
        const val COLUMN_ORIGINAL_DATE = "original_date"
        const val COLUMN_ORIGINAL_START_TIME = "original_start_time"
        const val COLUMN_NEW_START_TIME = "new_start_time"
        const val COLUMN_ACTION_DATE = "action_date"
    }
    
    override fun onCreate(db: SQLiteDatabase) {
        createTables(db)
        insertDefaultData(db)
    }
    
    override fun onUpgrade(db: SQLiteDatabase, oldVersion: Int, newVersion: Int) {
        db.execSQL("DROP TABLE IF EXISTS $TABLE_EVENT_ACTIONS")
        db.execSQL("DROP TABLE IF EXISTS $TABLE_EVENT_TYPES")
        db.execSQL("DROP TABLE IF EXISTS $TABLE_TEMPLATES")
        db.execSQL("DROP TABLE IF EXISTS $TABLE_EVENTS")
        onCreate(db)
    }
    
    private fun createTables(db: SQLiteDatabase) {
        // 创建事件表
        db.execSQL("""
            CREATE TABLE $TABLE_EVENTS (
                $COLUMN_ID INTEGER PRIMARY KEY AUTOINCREMENT,
                $COLUMN_TITLE TEXT NOT NULL,
                $COLUMN_DATE TEXT NOT NULL,
                $COLUMN_START_TIME INTEGER NOT NULL,
                $COLUMN_DURATION INTEGER NOT NULL,
                $COLUMN_COLOR INTEGER NOT NULL,
                $COLUMN_REMINDER_MINUTES INTEGER,
                $COLUMN_NOTES TEXT,
                $COLUMN_STATUS INTEGER DEFAULT 0,
                $COLUMN_CREATED_AT DATETIME DEFAULT CURRENT_TIMESTAMP,
                $COLUMN_UPDATED_AT DATETIME DEFAULT CURRENT_TIMESTAMP
            )
        """)
        
        // 创建模板表
        db.execSQL("""
            CREATE TABLE $TABLE_TEMPLATES (
                $COLUMN_ID INTEGER PRIMARY KEY AUTOINCREMENT,
                $COLUMN_NAME TEXT NOT NULL,
                $COLUMN_DAY_OF_WEEK INTEGER NOT NULL,
                $COLUMN_TEMPLATE_DATA TEXT NOT NULL,
                $COLUMN_CREATED_AT DATETIME DEFAULT CURRENT_TIMESTAMP
            )
        """)
        
        // 创建事件类型表
        db.execSQL("""
            CREATE TABLE $TABLE_EVENT_TYPES (
                $COLUMN_ID INTEGER PRIMARY KEY AUTOINCREMENT,
                $COLUMN_NAME TEXT UNIQUE NOT NULL,
                $COLUMN_DEFAULT_COLOR INTEGER,
                $COLUMN_DEFAULT_DURATION INTEGER,
                $COLUMN_IS_CUSTOM INTEGER DEFAULT 1
            )
        """)
        
        // 创建操作日志表
        db.execSQL("""
            CREATE TABLE $TABLE_EVENT_ACTIONS (
                $COLUMN_ID INTEGER PRIMARY KEY AUTOINCREMENT,
                $COLUMN_EVENT_ID INTEGER NOT NULL,
                $COLUMN_ACTION_TYPE INTEGER NOT NULL,
                $COLUMN_ORIGINAL_DATE TEXT NOT NULL,
                $COLUMN_ORIGINAL_START_TIME INTEGER,
                $COLUMN_NEW_START_TIME INTEGER,
                $COLUMN_ACTION_DATE DATETIME DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY ($COLUMN_EVENT_ID) REFERENCES $TABLE_EVENTS ($COLUMN_ID)
            )
        """)
        
        // 创建索引
        db.execSQL("CREATE INDEX idx_events_date ON $TABLE_EVENTS($COLUMN_DATE)")
        db.execSQL("CREATE INDEX idx_events_status ON $TABLE_EVENTS($COLUMN_STATUS)")
        db.execSQL("CREATE INDEX idx_templates_day_of_week ON $TABLE_TEMPLATES($COLUMN_DAY_OF_WEEK)")
    }
    
    private fun insertDefaultData(db: SQLiteDatabase) {
        // 插入预设事件类型
        val defaultEventTypes = listOf(
            "('用餐', 1, 30, 0)",
            "('洗衣', 2, 45, 0)",
            "('晾晒', 2, 15, 0)",
            "('学习', 3, 120, 0)",
            "('工作', 4, 240, 0)",
            "('运动', 5, 60, 0)",
            "('休息', 6, 30, 0)",
            "('阅读', 7, 60, 0)",
            "('购物', 8, 90, 0)"
        )
        
        for (eventType in defaultEventTypes) {
            db.execSQL("""
                INSERT INTO $TABLE_EVENT_TYPES 
                ($COLUMN_NAME, $COLUMN_DEFAULT_COLOR, $COLUMN_DEFAULT_DURATION, $COLUMN_IS_CUSTOM) 
                VALUES $eventType
            """)
        }
    }
}