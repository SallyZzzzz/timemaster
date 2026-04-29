package com.timeblocks.scheduler.ui

import android.Manifest
import android.content.pm.PackageManager
import android.os.Build
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.view.View
import android.widget.Toast
import androidx.activity.result.contract.ActivityResultContracts
import androidx.appcompat.app.AlertDialog
import androidx.appcompat.app.AppCompatActivity
import androidx.core.content.ContextCompat
import androidx.lifecycle.ViewModelProvider
import com.timeblocks.scheduler.R
import com.timeblocks.scheduler.data.database.DatabaseHelper
import com.timeblocks.scheduler.data.dao.EventDao
import com.timeblocks.scheduler.data.model.Event
import com.timeblocks.scheduler.data.model.EventStatus
import com.timeblocks.scheduler.databinding.ActivityMainBinding
import com.timeblocks.scheduler.utils.SmartPostponeEngine
import com.timeblocks.scheduler.utils.TestDataGenerator
import com.timeblocks.scheduler.viewmodel.MainViewModel
import com.timeblocks.scheduler.viewmodel.MainViewModelFactory
import java.text.SimpleDateFormat
import java.util.*

/**
 * 主界面Activity
 */
class MainActivity : AppCompatActivity() {

    private lateinit var binding: ActivityMainBinding
    private lateinit var viewModel: MainViewModel
    private lateinit var postponeEngine: SmartPostponeEngine
    
    private val dateFormat = SimpleDateFormat("yyyy-MM-dd", Locale.getDefault())
    private val displayDateFormat = SimpleDateFormat("yyyy年MM月dd日 EEEE", Locale.getDefault())
    private val timeFormat = SimpleDateFormat("HH:mm", Locale.getDefault())
    
    private var currentDate = Calendar.getInstance()
    private val encouragementTexts by lazy { 
        resources.getStringArray(R.array.encouragement_texts)
    }
    
    // 权限请求
    private val notificationPermissionLauncher = registerForActivityResult(
        ActivityResultContracts.RequestPermission()
    ) { isGranted ->
        if (!isGranted) {
            showNotificationPermissionDialog()
        }
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        binding = ActivityMainBinding.inflate(layoutInflater)
        setContentView(binding.root)
        
        setupViewModel()
        setupUI()
        setupTimeGrid()
        requestNotificationPermission()
        
        // 加载当天的事件
        loadEventsForCurrentDate()
    }

    private fun setupViewModel() {
        val dbHelper = DatabaseHelper(this)
        val eventDao = EventDao(dbHelper)
        val factory = MainViewModelFactory(eventDao)
        viewModel = ViewModelProvider(this, factory)[MainViewModel::class.java]
        postponeEngine = SmartPostponeEngine()
        
        // 初始化测试数据（仅在首次运行时）
        initTestDataIfNeeded(eventDao)
        
        // 观察数据变化
        viewModel.events.observe(this) { events ->
            binding.timeGridView.setEvents(events)
        }
        
        viewModel.message.observe(this) { message ->
            Toast.makeText(this, message, Toast.LENGTH_SHORT).show()
        }
    }

    private fun setupUI() {
        // 设置当前日期
        updateDateDisplay()
        
        // 日期导航按钮
        binding.btnPreviousDay.setOnClickListener {
            currentDate.add(Calendar.DAY_OF_MONTH, -1)
            updateDateAndLoadEvents()
        }
        
        binding.btnNextDay.setOnClickListener {
            currentDate.add(Calendar.DAY_OF_MONTH, 1)
            updateDateAndLoadEvents()
        }
        
        binding.btnToday.setOnClickListener {
            currentDate = Calendar.getInstance()
            updateDateAndLoadEvents()
        }
        
        // 底部按钮
        binding.btnAddEvent.setOnClickListener {
            showAddEventDialog()
        }
        
        binding.btnTemplates.setOnClickListener {
            showTemplateDialog()
        }
        
        binding.btnSettings.setOnClickListener {
            showSettingsDialog()
        }
    }

    private fun setupTimeGrid() {
        binding.timeGridView.apply {
            // 事件点击处理
            setOnEventClickListener { event ->
                when (event.status) {
                    EventStatus.NORMAL -> handleEventClick(event)
                    EventStatus.COMPLETED -> showEventDetails(event)
                    EventStatus.SKIPPED -> {} // 已跳过的事件不响应点击
                }
            }
            
            // 事件长按处理（推迟功能）
            setOnEventLongClickListener { event ->
                if (event.status == EventStatus.NORMAL) {
                    handlePostponeEvent(event)
                }
            }
            
            // 空白区域点击（创建事件）
            setOnEmptyAreaClickListener { minutes ->
                showAddEventDialog(minutes)
            }
            
            // 拖拽事件处理
            setOnEventDragListener { event, newStartTime, newDuration ->
                handleEventDrag(event, newStartTime, newDuration)
            }
        }
    }

    private fun updateDateDisplay() {
        binding.tvCurrentDate.text = displayDateFormat.format(currentDate.time)
    }

    private fun updateDateAndLoadEvents() {
        updateDateDisplay()
        loadEventsForCurrentDate()
    }

    private fun loadEventsForCurrentDate() {
        val dateString = dateFormat.format(currentDate.time)
        viewModel.loadEventsForDate(dateString)
    }

    private fun handleEventClick(event: Event) {
        // 显示事件操作菜单
        val options = arrayOf(
            getString(R.string.event_complete),
            getString(R.string.event_postpone),
            getString(R.string.event_skip),
            getString(R.string.event_edit),
            getString(R.string.event_delete)
        )
        
        AlertDialog.Builder(this)
            .setTitle(event.title)
            .setItems(options) { _, which ->
                when (which) {
                    0 -> handleCompleteEvent(event)
                    1 -> handlePostponeEvent(event)
                    2 -> handleSkipEvent(event)
                    3 -> showEditEventDialog(event)
                    4 -> handleDeleteEvent(event)
                }
            }
            .setNegativeButton(getString(R.string.cancel), null)
            .show()
    }

    private fun handleCompleteEvent(event: Event) {
        // 显示完成动画
        binding.timeGridView.startCompleteAnimation(event)
        
        // 显示随机鼓励文字
        showEncouragementText()
        
        // 添加震动反馈
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            // TODO: 添加震动反馈
        }
        
        // 更新事件状态
        viewModel.completeEvent(event.id)
    }

    private fun handlePostponeEvent(event: Event) {
        val currentDateString = dateFormat.format(currentDate.time)
        val allEvents = viewModel.events.value ?: emptyList()
        
        // 使用智能推迟引擎寻找合适的时间
        val availableSlots = postponeEngine.findAvailableTimeSlots(
            currentDateString,
            event.duration,
            allEvents
        )
        
        val bestTime = postponeEngine.findSmartPostponeTime(
            event.startTime,
            event.duration,
            availableSlots,
            event.title
        )
        
        if (bestTime != null) {
            // 推迟成功
            val newTimeText = String.format("%02d:%02d", bestTime / 60, bestTime % 60)
            Toast.makeText(
                this,
                getString(R.string.postpone_success, newTimeText),
                Toast.LENGTH_SHORT
            ).show()
            
            viewModel.postponeEvent(event.id, bestTime)
        } else {
            // 当天无合适时间，询问是否推迟到明天
            AlertDialog.Builder(this)
                .setTitle(getString(R.string.event_postpone))
                .setMessage(getString(R.string.postpone_to_tomorrow))
                .setPositiveButton(getString(R.string.postpone_confirm_tomorrow)) { _, _ ->
                    postponeToTomorrow(event)
                }
                .setNegativeButton(getString(R.string.cancel), null)
                .show()
        }
    }

    private fun handleSkipEvent(event: Event) {
        AlertDialog.Builder(this)
            .setTitle(getString(R.string.event_skip))
            .setMessage(getString(R.string.confirm_skip_event))
            .setPositiveButton(getString(R.string.ok)) { _, _ ->
                viewModel.skipEvent(event.id)
            }
            .setNegativeButton(getString(R.string.cancel), null)
            .show()
    }

    private fun handleDeleteEvent(event: Event) {
        AlertDialog.Builder(this)
            .setTitle(getString(R.string.delete))
            .setMessage(getString(R.string.confirm_delete_event))
            .setPositiveButton(getString(R.string.delete)) { _, _ ->
                viewModel.deleteEvent(event.id)
            }
            .setNegativeButton(getString(R.string.cancel), null)
            .show()
    }

    private fun handleEventDrag(event: Event, newStartTime: Int, newDuration: Int) {
        val currentDateString = dateFormat.format(currentDate.time)
        val allEvents = viewModel.events.value?.filter { it.id != event.id } ?: emptyList()
        
        // 检查时间冲突
        val hasConflict = postponeEngine.checkTimeConflict(newStartTime, newDuration, allEvents)
        
        if (hasConflict) {
            Toast.makeText(this, getString(R.string.error_time_conflict), Toast.LENGTH_SHORT).show()
            loadEventsForCurrentDate() // 重新加载数据恢复原位置
        } else {
            // 更新事件时间
            viewModel.updateEventTime(event.id, newStartTime, newDuration)
        }
    }

    private fun postponeToTomorrow(event: Event) {
        val tomorrowCalendar = Calendar.getInstance().apply {
            time = currentDate.time
            add(Calendar.DAY_OF_MONTH, 1)
        }
        val tomorrowDateString = dateFormat.format(tomorrowCalendar.time)
        
        // 创建明天的事件副本
        val tomorrowEvent = event.copy(
            id = 0, // 新事件
            date = tomorrowDateString,
            status = EventStatus.NORMAL
        )
        
        // 删除今天的事件，创建明天的事件
        viewModel.deleteEvent(event.id)
        viewModel.createEvent(tomorrowEvent)
        
        Toast.makeText(this, "事件已推迟到明天", Toast.LENGTH_SHORT).show()
    }

    private fun showEncouragementText() {
        val randomText = encouragementTexts.random()
        binding.tvEncouragement.apply {
            text = randomText
            visibility = View.VISIBLE
            alpha = 0f
            animate()
                .alpha(1f)
                .setDuration(300)
                .withEndAction {
                    Handler(Looper.getMainLooper()).postDelayed({
                        animate()
                            .alpha(0f)
                            .setDuration(500)
                            .withEndAction {
                                visibility = View.GONE
                            }
                    }, 2000)
                }
        }
    }

    private fun showEventDetails(event: Event) {
        val details = StringBuilder().apply {
            append("时间: ${event.getTimeRangeText()}\n")
            if (!event.notes.isNullOrEmpty()) {
                append("备注: ${event.notes}\n")
            }
            append("状态: ${getStatusText(event.status)}")
        }
        
        AlertDialog.Builder(this)
            .setTitle(event.title)
            .setMessage(details.toString())
            .setPositiveButton(getString(R.string.ok), null)
            .show()
    }

    private fun getStatusText(status: EventStatus): String {
        return when (status) {
            EventStatus.NORMAL -> getString(R.string.event_status_normal)
            EventStatus.COMPLETED -> getString(R.string.event_status_completed)
            EventStatus.SKIPPED -> getString(R.string.event_status_skipped)
        }
    }

    private fun showAddEventDialog(startMinutes: Int? = null) {
        // TODO: 实现添加事件对话框
        Toast.makeText(this, "添加事件功能开发中...", Toast.LENGTH_SHORT).show()
    }

    private fun showEditEventDialog(event: Event) {
        // TODO: 实现编辑事件对话框
        Toast.makeText(this, "编辑事件功能开发中...", Toast.LENGTH_SHORT).show()
    }

    private fun showTemplateDialog() {
        // TODO: 实现模板管理对话框
        Toast.makeText(this, "模板功能开发中...", Toast.LENGTH_SHORT).show()
    }

    private fun showSettingsDialog() {
        // TODO: 实现设置对话框
        Toast.makeText(this, "设置功能开发中...", Toast.LENGTH_SHORT).show()
    }

    private fun requestNotificationPermission() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            if (ContextCompat.checkSelfPermission(
                this,
                Manifest.permission.POST_NOTIFICATIONS
            ) != PackageManager.PERMISSION_GRANTED) {
                notificationPermissionLauncher.launch(Manifest.permission.POST_NOTIFICATIONS)
            }
        }
    }

    private fun showNotificationPermissionDialog() {
        AlertDialog.Builder(this)
            .setTitle("通知权限")
            .setMessage(getString(R.string.error_permission_notification))
            .setPositiveButton(getString(R.string.ok), null)
            .show()
    }
    
    /**
     * 初始化测试数据（仅在首次运行时）
     */
    private fun initTestDataIfNeeded(eventDao: EventDao) {
        val sharedPrefs = getSharedPreferences("timeblocks_prefs", MODE_PRIVATE)
        val isFirstRun = sharedPrefs.getBoolean("is_first_run", true)
        
        if (isFirstRun) {
            Thread {
                try {
                    TestDataGenerator.initializeTestData(eventDao)
                    sharedPrefs.edit().putBoolean("is_first_run", false).apply()
                } catch (e: Exception) {
                    e.printStackTrace()
                }
            }.start()
        }
    }
}
