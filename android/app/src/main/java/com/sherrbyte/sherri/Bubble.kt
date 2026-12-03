package com.sherrbyte.sherri

import android.accessibilityservice.AccessibilityService
import android.annotation.SuppressLint
import android.graphics.PixelFormat
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.os.Handler
import android.os.Looper
import android.text.TextUtils
import android.view.Gravity
import android.view.MotionEvent
import android.view.View
import android.view.WindowManager
import android.widget.LinearLayout
import android.widget.TextView
import kotlin.math.abs

/** The floating "Sherr" button that sits over every app. Tap to talk, drag to move. */
class Bubble(
    private val service: AccessibilityService,
    private val onTap: () -> Unit,
    private val onDoubleTap: () -> Unit,
) {
    private val wm = service.getSystemService(WindowManager::class.java)
    private val dp = service.resources.displayMetrics.density
    private val main = Handler(Looper.getMainLooper())
    private val ink = 0xFF0B0B0B.toInt()
    private val white = 0xFFFFFFFF.toInt()
    private val accent = 0xFFF2A33A.toInt()

    private val pill = TextView(service).apply {
        setTextColor(white)
        textSize = 14f
        maxWidth = (260 * dp).toInt()
        maxLines = 3
        ellipsize = TextUtils.TruncateAt.END
        setPadding((14 * dp).toInt(), (9 * dp).toInt(), (14 * dp).toInt(), (9 * dp).toInt())
        background = GradientDrawable().apply { cornerRadius = 18 * dp; setColor(0xEB0B0B0B.toInt()) }
        visibility = View.GONE
    }
    private val circle = GradientDrawable().apply {
        shape = GradientDrawable.OVAL
        setColor(ink)
        setStroke((2 * dp).toInt(), white)
    }
    private val button = TextView(service).apply {
        text = "S"
        typeface = Typeface.create("cursive", Typeface.BOLD)
        textSize = 26f
        setTextColor(white)
        gravity = Gravity.CENTER
        background = circle
        elevation = 8 * dp
        contentDescription = "Talk to Sherr"
    }
    private val root = LinearLayout(service).apply {
        orientation = LinearLayout.VERTICAL
        gravity = Gravity.END
        addView(pill, LinearLayout.LayoutParams(LinearLayout.LayoutParams.WRAP_CONTENT, LinearLayout.LayoutParams.WRAP_CONTENT).apply {
            bottomMargin = (8 * dp).toInt()
        })
        addView(button, LinearLayout.LayoutParams((56 * dp).toInt(), (56 * dp).toInt()))
    }
    private val params = WindowManager.LayoutParams(
        WindowManager.LayoutParams.WRAP_CONTENT,
        WindowManager.LayoutParams.WRAP_CONTENT,
        WindowManager.LayoutParams.TYPE_ACCESSIBILITY_OVERLAY,
        WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE or WindowManager.LayoutParams.FLAG_NOT_TOUCH_MODAL,
        PixelFormat.TRANSLUCENT,
    ).apply {
        gravity = Gravity.TOP or Gravity.END
        x = (12 * dp).toInt()
        y = (260 * dp).toInt()
    }
    private var shown = false
    private val hidePill = Runnable { pill.visibility = View.GONE }
    private var talking = false
    private var lastTap = 0L
    private val singleTap = Runnable { onTap() }

    @SuppressLint("ClickableViewAccessibility")
    fun show() {
        if (shown) return
        var downX = 0f
        var downY = 0f
        var startX = 0
        var startY = 0
        var moved = false
        button.setOnTouchListener { _, e ->
            when (e.action) {
                MotionEvent.ACTION_DOWN -> {
                    downX = e.rawX; downY = e.rawY; startX = params.x; startY = params.y; moved = false; true
                }
                MotionEvent.ACTION_MOVE -> {
                    val dx = e.rawX - downX
                    val dy = e.rawY - downY
                    if (abs(dx) > 10 * dp || abs(dy) > 10 * dp) moved = true
                    if (moved) {
                        params.x = (startX - dx).toInt().coerceAtLeast(0)
                        params.y = (startY + dy).toInt().coerceAtLeast(0)
                        wm.updateViewLayout(root, params)
                    }
                    true
                }
                MotionEvent.ACTION_UP -> {
                    if (!moved) {
                        button.performClick()
                        val now = System.currentTimeMillis()
                        if (now - lastTap < 320) {
                            main.removeCallbacks(singleTap); lastTap = 0L; onDoubleTap()
                        } else {
                            lastTap = now; main.postDelayed(singleTap, 320)
                        }
                    }
                    true
                }
                else -> false
            }
        }
        wm.addView(root, params)
        shown = true
    }

    fun hide() {
        if (shown) runCatching { wm.removeView(root) }
        shown = false
    }

    /** Idle: black. Listening: orange. Talking mode: orange ring stays on so you know Sherr is in the chat. */
    private fun paint(fill: Int, ring: Int, textColor: Int, label: String = "S") {
        circle.setColor(fill)
        circle.setStroke((if (talking) 3 else 2).times(dp).toInt(), ring)
        button.setTextColor(textColor)
        button.text = label
    }

    fun setListening(on: Boolean) = main.post {
        if (on) { paint(accent, accent, ink); say("Listening…", 8000) }
        else paint(ink, if (talking) accent else white, white)
    }

    fun setTalking(on: Boolean) = main.post {
        talking = on
        paint(ink, if (on) accent else white, white)
    }

    fun setThinking(on: Boolean) = main.post {
        paint(ink, if (talking) accent else white, white, if (on) "…" else "S")
        if (on) say("Thinking…", 15000)
    }

    fun setSpeaking(on: Boolean) = main.post {
        paint(ink, if (talking) accent else white, if (on) accent else white)
    }

    fun say(message: String, ms: Long = 2800) = main.post {
        pill.text = message
        pill.visibility = View.VISIBLE
        main.removeCallbacks(hidePill)
        main.postDelayed(hidePill, ms)
    }
}
