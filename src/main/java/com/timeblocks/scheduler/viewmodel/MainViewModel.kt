package com.timeblocks.scheduler.viewmodel

import androidx.lifecycle.LiveData
import androidx.lifecycle.MutableLiveData
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.timeblocks.scheduler.data.dao.EventDao
import com.timeblocks.scheduler.data.model.ActionType
import com.timeblocks.scheduler.data.model.Event
import com.timeblocks.scheduler.data.model.EventAction
import com.timeblocks.scheduler.data.model.EventStatus
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import java.text.SimpleDateFormat
import java.util.*

/**
 * 主界面ViewModel
 */
class MainViewModel(private val eventDao: EventDao) : ViewModel() {

    private val _events = MutableLiveData<List<Event>>()
    val events: LiveData<List<Event>> = _events

    private val _message = MutableLiveData<String>()
    val message: LiveData<String> = _message

    private val _isLoading = MutableLiveData<Boolean>()
    val isLoading: LiveData<Boolean> = _isLoading

    private val dateFormat = SimpleDateFormat("yyyy-MM-dd", Locale.getDefault())

    /**
     * 加载指定日期的事件
     */
    fun loadEventsForDate(date: String) {
        viewModelScope.launch {
            _isLoading.value = true
            try {
                val eventList = withContext(Dispatchers.IO) {
                    eventDao.getEventsByDate(date)
                }
                _events.value = eventList
            } catch (e: Exception) {
                _message.value = "加载事件失败: ${e.message}"
            } finally {
                _isLoading.value = false
            }
        }
    }

    /**
     * 创建新事件
     */
    fun createEvent(event: Event) {
        viewModelScope.launch {
            try {
                val eventId = withContext(Dispatchers.IO) {
                    eventDao.insert(event)
                }
                if (eventId > 0) {
                    _message.value = "事件创建成功"
                    // 重新加载当前日期的事件
                    loadEventsForDate(event.date)
                } else {
                    _message.value = "事件创建失败"
                }
            } catch (e: Exception) {
                _message.value = "创建事件失败: ${e.message}"
            }
        }
    }

    /**
     * 更新事件
     */
    fun updateEvent(event: Event) {
        viewModelScope.launch {
            try {
                val result = withContext(Dispatchers.IO) {
                    eventDao.update(event)
                }
                if (result > 0) {
                    _message.value = "事件更新成功"
                    // 重新加载当前日期的事件
                    loadEventsForDate(event.date)
                } else {
                    _message.value = "事件更新失败"
                }
            } catch (e: Exception) {
                _message.value = "更新事件失败: ${e.message}"
            }
        }
    }

    /**
     * 删除事件
     */
    fun deleteEvent(eventId: Long) {
        viewModelScope.launch {
            try {
                val event = withContext(Dispatchers.IO) {
                    eventDao.getById(eventId)
                }
                val result = withContext(Dispatchers.IO) {
                    eventDao.delete(eventId)
                }
                if (result > 0 && event != null) {
                    _message.value = "事件删除成功"
                    // 重新加载当前日期的事件
                    loadEventsForDate(event.date)
                } else {
                    _message.value = "事件删除失败"
                }
            } catch (e: Exception) {
                _message.value = "删除事件失败: ${e.message}"
            }
        }
    }

    /**
     * 完成事件
     */
    fun completeEvent(eventId: Long) {
        viewModelScope.launch {
            try {
                val event = withContext(Dispatchers.IO) {
                    eventDao.getById(eventId)
                }
                
                if (event != null) {
                    val result = withContext(Dispatchers.IO) {
                        eventDao.updateStatus(eventId, EventStatus.COMPLETED)
                    }
                    
                    if (result > 0) {
                        // 记录操作日志
                        recordEventAction(eventId, ActionType.COMPLETED, event.date, event.startTime)
                        
                        // 重新加载事件
                        loadEventsForDate(event.date)
                    } else {
                        _message.value = "完成操作失败"
                    }
                }
            } catch (e: Exception) {
                _message.value = "完成事件失败: ${e.message}"
            }
        }
    }

    /**
     * 跳过事件
     */
    fun skipEvent(eventId: Long) {
        viewModelScope.launch {
            try {
                val event = withContext(Dispatchers.IO) {
                    eventDao.getById(eventId)
                }
                
                if (event != null) {
                    val result = withContext(Dispatchers.IO) {
                        eventDao.updateStatus(eventId, EventStatus.SKIPPED)
                    }
                    
                    if (result > 0) {
                        // 记录操作日志
                        recordEventAction(eventId, ActionType.SKIPPED, event.date, event.startTime)
                        
                        _message.value = "事件已跳过"
                        // 重新加载事件
                        loadEventsForDate(event.date)
                    } else {
                        _message.value = "跳过操作失败"
                    }
                }
            } catch (e: Exception) {
                _message.value = "跳过事件失败: ${e.message}"
            }
        }
    }

    /**
     * 推迟事件
     */
    fun postponeEvent(eventId: Long, newStartTime: Int) {
        viewModelScope.launch {
            try {
                val event = withContext(Dispatchers.IO) {
                    eventDao.getById(eventId)
                }
                
                if (event != null) {
                    val result = withContext(Dispatchers.IO) {
                        eventDao.updateTime(eventId, newStartTime, event.duration)
                    }
                    
                    if (result > 0) {
                        // 记录操作日志
                        recordEventAction(
                            eventId, 
                            ActionType.POSTPONED, 
                            event.date, 
                            event.startTime, 
                            newStartTime
                        )
                        
                        // 重新加载事件
                        loadEventsForDate(event.date)
                    } else {
                        _message.value = "推迟操作失败"
                    }
                }
            } catch (e: Exception) {
                _message.value = "推迟事件失败: ${e.message}"
            }
        }
    }

    /**
     * 更新事件时间（拖拽操作）
     */
    fun updateEventTime(eventId: Long, newStartTime: Int, newDuration: Int) {
        viewModelScope.launch {
            try {
                val event = withContext(Dispatchers.IO) {
                    eventDao.getById(eventId)
                }
                
                if (event != null) {
                    val result = withContext(Dispatchers.IO) {
                        eventDao.updateTime(eventId, newStartTime, newDuration)
                    }
                    
                    if (result > 0) {
                        // 如果是改变开始时间，记录为推迟操作
                        if (newStartTime != event.startTime) {
                            recordEventAction(
                                eventId, 
                                ActionType.POSTPONED, 
                                event.date, 
                                event.startTime, 
                                newStartTime
                            )
                        }
                        
                        // 重新加载事件
                        loadEventsForDate(event.date)
                    }
                }
            } catch (e: Exception) {
                _message.value = "更新事件时间失败: ${e.message}"
            }
        }
    }

    /**
     * 获取指定日期范围的事件（用于模板功能）
     */
    fun loadEventsForDateRange(startDate: String, endDate: String): LiveData<List<Event>> {
        val result = MutableLiveData<List<Event>>()
        viewModelScope.launch {
            try {
                val eventList = withContext(Dispatchers.IO) {
                    eventDao.getEventsByDateRange(startDate, endDate)
                }
                result.value = eventList
            } catch (e: Exception) {
                _message.value = "加载事件范围失败: ${e.message}"
            }
        }
        return result
    }

    /**
     * 批量创建事件（用于模板应用）
     */
    fun createEvents(events: List<Event>) {
        viewModelScope.launch {
            try {
                var successCount = 0
                withContext(Dispatchers.IO) {
                    for (event in events) {
                        val eventId = eventDao.insert(event)
                        if (eventId > 0) {
                            successCount++
                        }
                    }
                }
                
                if (successCount == events.size) {
                    _message.value = "批量创建事件成功"
                } else {
                    _message.value = "部分事件创建失败 ($successCount/${events.size})"
                }
                
                // 重新加载当前显示的日期事件
                if (events.isNotEmpty()) {
                    loadEventsForDate(events.first().date)
                }
            } catch (e: Exception) {
                _message.value = "批量创建事件失败: ${e.message}"
            }
        }
    }

    /**
     * 记录事件操作日志
     */
    private suspend fun recordEventAction(
        eventId: Long,
        actionType: ActionType,
        originalDate: String,
        originalStartTime: Int?,
        newStartTime: Int? = null
    ) {
        try {
            withContext(Dispatchers.IO) {
                val action = EventAction(
                    eventId = eventId,
                    actionType = actionType,
                    originalDate = originalDate,
                    originalStartTime = originalStartTime,
                    newStartTime = newStartTime,
                    actionDate = dateFormat.format(Date())
                )
                // TODO: 实现ActionDao来保存操作日志
                // actionDao.insert(action)
            }
        } catch (e: Exception) {
            // 日志记录失败不影响主要操作
            e.printStackTrace()
        }
    }

    /**
     * 检查指定时间段是否有冲突
     */
    suspend fun checkTimeConflict(
        date: String,
        startTime: Int,
        duration: Int,
        excludeEventId: Long? = null
    ): Boolean {
        return withContext(Dispatchers.IO) {
            val events = eventDao.getActiveEventsByDate(date)
                .filter { excludeEventId == null || it.id != excludeEventId }
            
            val endTime = startTime + duration
            
            events.any { event ->
                val eventEndTime = event.startTime + event.duration
                !(endTime <= event.startTime || startTime >= eventEndTime)
            }
        }
    }
}