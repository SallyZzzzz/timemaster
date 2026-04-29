package com.timeblocks.scheduler.ui.view

import android.animation.AnimatorSet
import android.animation.ObjectAnimator
import android.animation.ValueAnimator
import android.content.Context
import android.graphics.*
import android.os.Handler
import android.os.Looper
import android.util.AttributeSet
import android.view.MotionEvent
import android.view.View
import android.view.animation.AccelerateDecelerateInterpolator
import androidx.core.content.ContextCompat
import com.timeblocks.scheduler.R
import com.timeblocks.scheduler.data.model.Event
import com.timeblocks.scheduler.data.model.EventStatus
import kotlin.math.*

/**
 * 自定义时间网格视图
 * 支持15分钟精度的时间管理和拖拽操作
 */
class TimeGridView @JvmOverloads constructor(
    context: Context,
    attrs: AttributeSet? = null,
    defStyleAttr: Int = 0
) : View(context, attrs, defStyleAttr) {

    // 常量定义
    companion object {
        private const val GRID_MINUTES = 15 // 网格精度15分钟
        private const val HOURS_PER_DAY = 24
        private const val MINUTES_PER_HOUR = 60
        private const val TOTAL_MINUTES = HOURS_PER_DAY * MINUTES_PER_HOUR
        private const val TOTAL_GRIDS = TOTAL_MINUTES / GRID_MINUTES // 96个格子
        private const val TIME_LABEL_WIDTH = 60f // 时间标签宽度
        private const val GRID_HEIGHT = 60f // 每个网格高度
        private const val EVENT_PADDING = 4f // 事件块内边距
        private const val TOUCH_TOLERANCE = 20f // 触摸容差
    }

    // 绘制相关
    private val paint = Paint(Paint.ANTI_ALIAS_FLAG)
    private val textPaint = Paint(Paint.ANTI_ALIAS_FLAG)
    private val eventPaint = Paint(Paint.ANTI_ALIAS_FLAG)
    private val gridRect = RectF()
    private val eventRect = RectF()
    
    // 颜色定义
    private val gridLineColor = ContextCompat.getColor(context, R.color.grid_line)
    private val timeTextColor = ContextCompat.getColor(context, R.color.text_secondary)
    private val eventColors = arrayOf(
        ContextCompat.getColor(context, R.color.event_color_1),
        ContextCompat.getColor(context, R.color.event_color_2),
        ContextCompat.getColor(context, R.color.event_color_3),
        ContextCompat.getColor(context, R.color.event_color_4),
        ContextCompat.getColor(context, R.color.event_color_5),
        ContextCompat.getColor(context, R.color.event_color_6),
        ContextCompat.getColor(context, R.color.event_color_7),
        ContextCompat.getColor(context, R.color.event_color_8)
    )

    // 数据
    private var events = mutableListOf<Event>()
    private var selectedEvent: Event? = null
    private var isDragging = false
    private var dragStartX = 0f
    private var dragStartY = 0f
    private var dragType = DragType.NONE

    // 动画相关
    private val starPositions = mutableListOf<StarParticle>()
    private val animationHandler = Handler(Looper.getMainLooper())
    private var isAnimating = false

    // 回调接口
    private var onEventClickListener: ((Event) -> Unit)? = null
    private var onEventLongClickListener: ((Event) -> Unit)? = null
    private var onEmptyAreaClickListener: ((Int) -> Unit)? = null // 参数为点击位置的分钟数
    private var onEventDragListener: ((Event, Int, Int) -> Unit)? = null // event, newStartTime, newDuration

    enum class DragType {
        NONE, MOVE, RESIZE_TOP, RESIZE_BOTTOM
    }

    data class StarParticle(
        var x: Float,
        var y: Float,
        var vx: Float,
        var vy: Float,
        var alpha: Float,
        var scale: Float
    )

    init {
        setupPaints()
    }

    private fun setupPaints() {
        // 网格线画笔
        paint.apply {
            color = gridLineColor
            strokeWidth = 1f
            style = Paint.Style.STROKE
        }

        // 文字画笔
        textPaint.apply {
            color = timeTextColor
            textSize = 32f
            textAlign = Paint.Align.RIGHT
        }

        // 事件画笔
        eventPaint.apply {
            style = Paint.Style.FILL
            textSize = 28f
            textAlign = Paint.Align.LEFT
        }
    }

    override fun onMeasure(widthMeasureSpec: Int, heightMeasureSpec: Int) {
        val width = MeasureSpec.getSize(widthMeasureSpec)
        val height = (TOTAL_GRIDS * GRID_HEIGHT).toInt()
        setMeasuredDimension(width, height)
    }

    override fun onDraw(canvas: Canvas) {
        super.onDraw(canvas)
        drawTimeGrid(canvas)
        drawEvents(canvas)
        drawStarAnimation(canvas)
    }

    /**
     * 绘制时间网格
     */
    private fun drawTimeGrid(canvas: Canvas) {
        val width = width.toFloat()
        val contentWidth = width - TIME_LABEL_WIDTH

        for (i in 0..TOTAL_GRIDS) {
            val y = i * GRID_HEIGHT
            
            // 绘制网格线
            paint.strokeWidth = if (i % 4 == 0) 2f else 1f // 小时线加粗
            canvas.drawLine(TIME_LABEL_WIDTH, y, width, y, paint)

            // 绘制时间标签
            if (i % 4 == 0 && i < TOTAL_GRIDS) { // 每小时显示一次
                val hour = i / 4
                val timeText = String.format("%02d:00", hour)
                canvas.drawText(timeText, TIME_LABEL_WIDTH - 16f, y + 32f, textPaint)
            }
        }

        // 绘制垂直线
        canvas.drawLine(TIME_LABEL_WIDTH, 0f, TIME_LABEL_WIDTH, height.toFloat(), paint)
    }

    /**
     * 绘制事件块
     */
    private fun drawEvents(canvas: Canvas) {
        val contentWidth = width - TIME_LABEL_WIDTH

        for (event in events) {
            if (event.status == EventStatus.SKIPPED) continue // 跳过的事件不显示

            val startGrid = event.startTime / GRID_MINUTES
            val durationGrids = event.duration / GRID_MINUTES

            eventRect.set(
                TIME_LABEL_WIDTH + EVENT_PADDING,
                startGrid * GRID_HEIGHT + EVENT_PADDING,
                width - EVENT_PADDING,
                (startGrid + durationGrids) * GRID_HEIGHT - EVENT_PADDING
            )

            // 设置事件颜色
            val colorIndex = (event.color - 1).coerceIn(0, eventColors.size - 1)
            eventPaint.color = eventColors[colorIndex]

            // 如果是已完成状态，降低透明度
            if (event.status == EventStatus.COMPLETED) {
                eventPaint.alpha = (255 * 0.6f).toInt()
            } else {
                eventPaint.alpha = 255
            }

            // 绘制事件背景
            val cornerRadius = 8f
            canvas.drawRoundRect(eventRect, cornerRadius, cornerRadius, eventPaint)

            // 绘制事件文字
            eventPaint.color = Color.WHITE
            val titleY = eventRect.top + 32f
            val timeY = titleY + 28f

            canvas.drawText(event.title, eventRect.left + 12f, titleY, eventPaint)
            canvas.drawText(event.getTimeRangeText(), eventRect.left + 12f, timeY, eventPaint)

            // 绘制完成状态的删除线
            if (event.status == EventStatus.COMPLETED) {
                paint.color = Color.WHITE
                paint.strokeWidth = 3f
                canvas.drawLine(
                    eventRect.left + 12f, 
                    titleY - 8f,
                    eventRect.right - 12f, 
                    titleY - 8f, 
                    paint
                )
            }

            // 绘制操作按钮
            drawEventActionButtons(canvas, event, eventRect)
        }
    }

    /**
     * 绘制事件操作按钮
     */
    private fun drawEventActionButtons(canvas: Canvas, event: Event, eventRect: RectF) {
        if (event.status == EventStatus.COMPLETED) return

        val buttonSize = 24f
        val margin = 8f

        // 完成按钮 (右上角)
        val completeButtonRect = RectF(
            eventRect.right - buttonSize - margin,
            eventRect.top + margin,
            eventRect.right - margin,
            eventRect.top + margin + buttonSize
        )

        eventPaint.color = Color.parseColor("#4CAF50") // 绿色
        canvas.drawCircle(
            completeButtonRect.centerX(),
            completeButtonRect.centerY(),
            buttonSize / 2,
            eventPaint
        )

        // 绘制勾号
        eventPaint.color = Color.WHITE
        eventPaint.strokeWidth = 2f
        eventPaint.style = Paint.Style.STROKE
        val centerX = completeButtonRect.centerX()
        val centerY = completeButtonRect.centerY()
        canvas.drawLine(centerX - 6, centerY, centerX - 2, centerY + 4, eventPaint)
        canvas.drawLine(centerX - 2, centerY + 4, centerX + 6, centerY - 4, eventPaint)
        eventPaint.style = Paint.Style.FILL

        // 推迟按钮 (左上角)
        val postponeButtonRect = RectF(
            eventRect.left + margin,
            eventRect.top + margin,
            eventRect.left + margin + buttonSize,
            eventRect.top + margin + buttonSize
        )

        eventPaint.color = Color.parseColor("#FF9800") // 橙色
        canvas.drawCircle(
            postponeButtonRect.centerX(),
            postponeButtonRect.centerY(),
            buttonSize / 2,
            eventPaint
        )

        // 绘制时钟图标 (简化版)
        eventPaint.color = Color.WHITE
        eventPaint.strokeWidth = 1.5f
        eventPaint.style = Paint.Style.STROKE
        canvas.drawCircle(
            postponeButtonRect.centerX(),
            postponeButtonRect.centerY(),
            8f,
            eventPaint
        )
        // 时针
        canvas.drawLine(
            postponeButtonRect.centerX(),
            postponeButtonRect.centerY(),
            postponeButtonRect.centerX(),
            postponeButtonRect.centerY() - 4,
            eventPaint
        )
        eventPaint.style = Paint.Style.FILL
    }

    /**
     * 绘制星星动画
     */
    private fun drawStarAnimation(canvas: Canvas) {
        if (!isAnimating || starPositions.isEmpty()) return

        eventPaint.color = Color.parseColor("#FFD700") // 金色
        for (star in starPositions) {
            eventPaint.alpha = (star.alpha * 255).toInt()
            val size = star.scale * 12f
            
            // 绘制简单的星形 (用圆形代替)
            canvas.drawCircle(star.x, star.y, size, eventPaint)
        }
    }

    override fun onTouchEvent(event: MotionEvent): Boolean {
        when (event.action) {
            MotionEvent.ACTION_DOWN -> {
                dragStartX = event.x
                dragStartY = event.y
                handleTouchDown(event.x, event.y)
                return true
            }
            
            MotionEvent.ACTION_MOVE -> {
                if (isDragging) {
                    handleDrag(event.x, event.y)
                    invalidate()
                    return true
                }
            }
            
            MotionEvent.ACTION_UP -> {
                if (isDragging) {
                    handleDragEnd()
                } else {
                    handleClick(event.x, event.y)
                }
                resetDragState()
                return true
            }
            
            MotionEvent.ACTION_CANCEL -> {
                resetDragState()
                return true
            }
        }
        return super.onTouchEvent(event)
    }

    private fun handleTouchDown(x: Float, y: Float) {
        // 检查是否点击了事件
        val clickedEvent = getEventAtPosition(x, y)
        if (clickedEvent != null) {
            selectedEvent = clickedEvent
            
            // 检查是否点击了操作按钮
            if (isCompleteButtonClicked(x, y, clickedEvent)) {
                handleCompleteClick(clickedEvent)
                return
            }
            
            if (isPostponeButtonClicked(x, y, clickedEvent)) {
                handlePostponeClick(clickedEvent)
                return
            }
            
            // 开始拖拽
            isDragging = true
            dragType = DragType.MOVE
        }
    }

    private fun handleDrag(x: Float, y: Float) {
        selectedEvent?.let { event ->
            val deltaY = y - dragStartY
            val gridDelta = (deltaY / GRID_HEIGHT).roundToInt()
            
            if (gridDelta != 0) {
                val newStartTime = (event.startTime + gridDelta * GRID_MINUTES)
                    .coerceIn(0, TOTAL_MINUTES - event.duration)
                
                // 更新事件位置（这里应该通知数据层更新）
                onEventDragListener?.invoke(event, newStartTime, event.duration)
                dragStartY = y
            }
        }
    }

    private fun handleDragEnd() {
        // 拖拽结束的处理逻辑
        selectedEvent = null
    }

    private fun handleClick(x: Float, y: Float) {
        val clickedEvent = getEventAtPosition(x, y)
        if (clickedEvent != null) {
            onEventClickListener?.invoke(clickedEvent)
        } else {
            // 点击空白区域
            val gridIndex = (y / GRID_HEIGHT).toInt()
            val minutes = gridIndex * GRID_MINUTES
            if (minutes in 0 until TOTAL_MINUTES) {
                onEmptyAreaClickListener?.invoke(minutes)
            }
        }
    }

    private fun resetDragState() {
        isDragging = false
        dragType = DragType.NONE
        selectedEvent = null
        invalidate()
    }

    /**
     * 获取指定位置的事件
     */
    private fun getEventAtPosition(x: Float, y: Float): Event? {
        if (x < TIME_LABEL_WIDTH) return null
        
        for (event in events) {
            if (event.status == EventStatus.SKIPPED) continue
            
            val startGrid = event.startTime / GRID_MINUTES
            val durationGrids = event.duration / GRID_MINUTES
            val top = startGrid * GRID_HEIGHT
            val bottom = (startGrid + durationGrids) * GRID_HEIGHT
            
            if (y >= top && y <= bottom) {
                return event
            }
        }
        return null
    }

    private fun isCompleteButtonClicked(x: Float, y: Float, event: Event): Boolean {
        val startGrid = event.startTime / GRID_MINUTES
        val buttonCenterX = width - 20f // 右上角
        val buttonCenterY = startGrid * GRID_HEIGHT + 20f
        
        val distance = sqrt((x - buttonCenterX).pow(2) + (y - buttonCenterY).pow(2))
        return distance <= 24f
    }

    private fun isPostponeButtonClicked(x: Float, y: Float, event: Event): Boolean {
        val startGrid = event.startTime / GRID_MINUTES
        val buttonCenterX = TIME_LABEL_WIDTH + 20f // 左上角
        val buttonCenterY = startGrid * GRID_HEIGHT + 20f
        
        val distance = sqrt((x - buttonCenterX).pow(2) + (y - buttonCenterY).pow(2))
        return distance <= 24f
    }

    private fun handleCompleteClick(event: Event) {
        // 触发完成动画
        startCompleteAnimation(event)
        // 通知外部处理完成逻辑
        onEventClickListener?.invoke(event)
    }

    private fun handlePostponeClick(event: Event) {
        // 通知外部处理推迟逻辑
        onEventLongClickListener?.invoke(event)
    }

    /**
     * 开始完成动画
     */
    fun startCompleteAnimation(event: Event) {
        val startGrid = event.startTime / GRID_MINUTES
        val centerX = width / 2f
        val centerY = startGrid * GRID_HEIGHT + GRID_HEIGHT / 2

        // 创建星星粒子
        starPositions.clear()
        for (i in 0..8) {
            val angle = i * 45f * Math.PI / 180f
            val speed = 2f + Math.random().toFloat() * 2f
            starPositions.add(
                StarParticle(
                    x = centerX,
                    y = centerY,
                    vx = cos(angle).toFloat() * speed,
                    vy = sin(angle).toFloat() * speed,
                    alpha = 1f,
                    scale = 1f
                )
            )
        }

        isAnimating = true
        animateStars()
    }

    private fun animateStars() {
        val animator = ValueAnimator.ofFloat(0f, 1f)
        animator.duration = 1000
        animator.interpolator = AccelerateDecelerateInterpolator()
        
        animator.addUpdateListener { animation ->
            val progress = animation.animatedValue as Float
            
            for (star in starPositions) {
                star.x += star.vx * 3
                star.y += star.vy * 3
                star.alpha = 1f - progress
                star.scale = 1f + progress * 0.5f
            }
            
            invalidate()
            
            if (progress >= 1f) {
                isAnimating = false
                starPositions.clear()
            }
        }
        
        animator.start()
    }

    // 公共方法
    fun setEvents(eventList: List<Event>) {
        events.clear()
        events.addAll(eventList)
        invalidate()
    }

    fun addEvent(event: Event) {
        events.add(event)
        invalidate()
    }

    fun removeEvent(event: Event) {
        events.remove(event)
        invalidate()
    }

    fun updateEvent(event: Event) {
        val index = events.indexOfFirst { it.id == event.id }
        if (index != -1) {
            events[index] = event
            invalidate()
        }
    }

    // 设置回调
    fun setOnEventClickListener(listener: (Event) -> Unit) {
        onEventClickListener = listener
    }

    fun setOnEventLongClickListener(listener: (Event) -> Unit) {
        onEventLongClickListener = listener
    }

    fun setOnEmptyAreaClickListener(listener: (Int) -> Unit) {
        onEmptyAreaClickListener = listener
    }

    fun setOnEventDragListener(listener: (Event, Int, Int) -> Unit) {
        onEventDragListener = listener
    }
}