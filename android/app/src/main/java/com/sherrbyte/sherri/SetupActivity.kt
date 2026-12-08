package com.sherrbyte.sherri

import android.Manifest
import android.app.Activity
import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.provider.Settings
import android.view.Gravity
import android.view.View
import android.widget.Button
import android.widget.EditText
import android.text.Editable
import android.text.TextWatcher
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.TextView

/** Two switches and you're set: mic, and Sherr voice control. Plain black on white, like the app. */
class SetupActivity : Activity() {
    private val ink = 0xFF0B0B0B.toInt()
    private val ink2 = 0xFF5F5F5C.toInt()
    private val soft = 0xFFF4F4F3.toInt()
    private val white = 0xFFFFFFFF.toInt()
    private val dp by lazy { resources.displayMetrics.density }
    private lateinit var micBtn: Button
    private lateinit var a11yBtn: Button
    private lateinit var micNote: TextView
    private lateinit var a11yNote: TextView

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        window.statusBarColor = white
        window.decorView.systemUiVisibility = View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR

        val col = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(px(24), px(36), px(24), px(32))
            setBackgroundColor(white)
        }
        col.addView(TextView(this).apply {
            text = "Sherr"
            typeface = Typeface.create("cursive", Typeface.BOLD)
            textSize = 44f
            setTextColor(ink)
        })
        col.addView(text("Talk to your phone. It does it.", 26f, ink, bold = true).apply { setPadding(0, px(6), 0, px(8)) })
        col.addView(text("Tap the Sherr bubble on any screen and say what you want: open an app, scroll, tap a button, go back, pause a video.", 16f, ink2))

        col.addView(gap(24))
        col.addView(text("What should Sherr call you?", 13f, ink2, bold = true))
        val store = Store(this)
        col.addView(EditText(this).apply {
            setText(store.name)
            hint = "Your name"
            textSize = 17f
            setTextColor(ink)
            setSingleLine()
            setPadding(px(16), px(12), px(16), px(12))
            background = GradientDrawable().apply { cornerRadius = px(14).toFloat(); setColor(soft) }
            layoutParams = LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT).apply { topMargin = px(8) }
            addTextChangedListener(object : TextWatcher {
                override fun afterTextChanged(e: Editable?) { store.name = e?.toString().orEmpty() }
                override fun beforeTextChanged(s: CharSequence?, a: Int, b: Int, c: Int) {}
                override fun onTextChanged(s: CharSequence?, a: Int, b: Int, c: Int) {}
            })
        })

        col.addView(gap(24))
        col.addView(text("1  Microphone", 13f, ink2, bold = true))
        micNote = text("", 15f, ink)
        col.addView(micNote)
        micBtn = button("Allow mic") { requestPermissions(arrayOf(Manifest.permission.RECORD_AUDIO), 1) }
        col.addView(micBtn)

        col.addView(gap(20))
        col.addView(text("2  Sherr voice control", 13f, ink2, bold = true))
        a11yNote = text("", 15f, ink)
        col.addView(a11yNote)
        a11yBtn = button("Turn on") { startActivity(Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS)) }
        col.addView(a11yBtn)
        col.addView(text("In the list, open \"Sherr voice control\" and switch it on.", 13f, ink2))
        if (Build.VERSION.SDK_INT >= 33) {
            col.addView(gap(12))
            col.addView(card("Switch greyed out?",
                "Android protects apps installed outside the Play Store. Tap the button below → ⋮ (top right) → \"Allow restricted settings\". Then come back and tap Turn on again."))
            col.addView(button("Open App info", filled = false) {
                startActivity(Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:$packageName")))
            })
        }

        col.addView(gap(28))
        col.addView(card("Two ways to talk",
            "Tap once: one command, like “scroll down”.\nDouble-tap: a real conversation. Sherr answers out loud and keeps listening. Say “bas” or tap once to stop."))
        col.addView(gap(16))
        col.addView(card("Try saying",
            "“Open YouTube”\n“Search arijit songs on YouTube”\n“Pehla video kholo”\n“Pause”  ·  “Chalao”  ·  “Next”\n“Scroll down”  ·  “Back”\n“Awaaz badhao”\n“Click Subscribe”"))

        col.addView(gap(16))
        col.addView(card("Your privacy",
            "Sherr reads the screen only when you speak a command, to find the right button. It never stores your screen, and it never pays, sends or deletes anything on its own."))

        col.addView(gap(24))
        col.addView(button("Continue to Sherr I") {
            getSharedPreferences("sherr", MODE_PRIVATE).edit().putBoolean("setupSeen", true).apply()
            startActivity(Intent(this, MainActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP))
            finish()
        })
        col.addView(text("By SherrByte", 12f, ink2).apply { gravity = Gravity.CENTER; setPadding(0, px(24), 0, 0) })

        setContentView(ScrollView(this).apply { setBackgroundColor(white); addView(col) })
    }

    override fun onResume() {
        super.onResume()
        refresh()
    }

    override fun onRequestPermissionsResult(requestCode: Int, permissions: Array<out String>, grantResults: IntArray) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults)
        refresh()
    }

    private fun refresh() {
        val mic = checkSelfPermission(Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED
        micNote.text = if (mic) "✓ Allowed" else "So Sherr can hear you when you tap the bubble."
        micBtn.visibility = if (mic) View.GONE else View.VISIBLE
        val on = SherrService.running
        a11yNote.text = if (on) "✓ On. Look for the Sherr bubble on the right." else "Lets Sherr scroll, tap and go back for you."
        a11yBtn.text = if (on) "Settings" else "Turn on"
    }

    // ---- tiny UI kit
    private fun px(v: Int) = (v * dp).toInt()
    private fun gap(h: Int) = View(this).apply { layoutParams = LinearLayout.LayoutParams(1, px(h)) }
    private fun text(s: String, size: Float, color: Int, bold: Boolean = false) = TextView(this).apply {
        text = s; textSize = size; setTextColor(color); setLineSpacing(0f, 1.25f)
        if (bold) typeface = Typeface.DEFAULT_BOLD
    }
    private fun button(label: String, filled: Boolean = true, onClick: () -> Unit) = Button(this).apply {
        text = label
        isAllCaps = false
        textSize = 16f
        setTextColor(if (filled) white else ink)
        background = GradientDrawable().apply {
            cornerRadius = px(28).toFloat()
            setColor(if (filled) ink else white)
            if (!filled) setStroke(px(1), 0xFFE9E9E7.toInt())
        }
        stateListAnimator = null
        layoutParams = LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, px(52)).apply { topMargin = px(10); bottomMargin = px(6) }
        setOnClickListener { onClick() }
    }
    private fun card(title: String, body: String) = LinearLayout(this).apply {
        orientation = LinearLayout.VERTICAL
        setPadding(px(18), px(16), px(18), px(16))
        background = GradientDrawable().apply { cornerRadius = px(18).toFloat(); setColor(soft) }
        addView(text(title, 13f, ink2, bold = true))
        addView(text(body, 15.5f, ink).apply { setPadding(0, px(6), 0, 0) })
    }
}
