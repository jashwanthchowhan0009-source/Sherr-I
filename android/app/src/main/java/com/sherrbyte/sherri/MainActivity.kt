package com.sherrbyte.sherri

import android.Manifest
import android.annotation.SuppressLint
import android.app.Activity
import android.app.AlarmManager
import android.app.PendingIntent
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.provider.Settings
import android.speech.tts.TextToSpeech
import android.speech.tts.UtteranceProgressListener
import android.view.View
import android.webkit.JavascriptInterface
import android.webkit.WebResourceRequest
import android.webkit.WebView
import android.webkit.WebViewClient
import org.json.JSONObject
import java.util.Locale

/**
 * The whole Sherr I app (chat, plans, permissions, memory) runs here,
 * using the phone's own mic, voice and notifications.
 */
class MainActivity : Activity(), TextToSpeech.OnInitListener {
    companion object {
        const val HOME = "https://sherr-i-app.vercel.app/"
        private const val HOST = "sherr-i-app.vercel.app"
    }

    private lateinit var web: WebView
    private var listener: Listener? = null
    private var tts: TextToSpeech? = null
    private var ttsReady = false
    private var pendingListenLang: String? = null

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        val prefs = getSharedPreferences("sherr", MODE_PRIVATE)
        if (!prefs.getBoolean("setupSeen", false)) {
            startActivity(Intent(this, SetupActivity::class.java))
        }
        window.statusBarColor = 0xFFFFFFFF.toInt()
        window.decorView.systemUiVisibility = View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR

        tts = TextToSpeech(this, this)
        web = WebView(this).apply {
            settings.javaScriptEnabled = true
            settings.domStorageEnabled = true
            settings.mediaPlaybackRequiresUserGesture = false
            settings.setSupportMultipleWindows(false)
            settings.userAgentString = settings.userAgentString + " SherrAndroid/1"
            setBackgroundColor(0xFFFFFFFF.toInt())
            addJavascriptInterface(Bridge(), "SherrAndroid")
            webViewClient = object : WebViewClient() {
                // Our pages stay inside; WhatsApp, calls, booking sites open in their own apps.
                override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean {
                    val uri = request.url
                    if ((uri.scheme == "https" || uri.scheme == "http") && uri.host == HOST) return false
                    runCatching { startActivity(Intent(Intent.ACTION_VIEW, uri).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)) }
                    return true
                }
            }
        }
        setContentView(web)
        web.loadUrl(intent?.getStringExtra("path")?.let { HOME.trimEnd('/') + it } ?: HOME)
        askNotificationPermission()
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        // Tapped a reminder: show the chat, where the reminder appears.
        intent.getStringExtra("path")?.let { web.loadUrl(HOME.trimEnd('/') + it) }
    }

    @Deprecated("Deprecated in Java")
    override fun onBackPressed() {
        if (web.canGoBack()) web.goBack() else super.onBackPressed()
    }

    override fun onResume() {
        super.onResume()
        js("window.renderTexts && renderTexts()")
    }

    override fun onDestroy() {
        listener?.destroy()
        tts?.shutdown()
        web.destroy()
        super.onDestroy()
    }

    override fun onInit(status: Int) {
        if (status != TextToSpeech.SUCCESS) return
        tts?.language = Locale("en", "IN")
        tts?.setSpeechRate(1.05f)
        tts?.setOnUtteranceProgressListener(object : UtteranceProgressListener() {
            override fun onStart(utteranceId: String?) {}
            override fun onDone(utteranceId: String?) { js("sherrNative.spoken()") }
            @Deprecated("Deprecated in Java")
            override fun onError(utteranceId: String?) { js("sherrNative.spoken()") }
        })
        ttsReady = true
    }

    private fun js(code: String) = runOnUiThread { if (::web.isInitialized) web.evaluateJavascript(code, null) }
    private fun jsString(s: String) = JSONObject.quote(s)

    private fun askNotificationPermission() {
        if (Build.VERSION.SDK_INT >= 33 && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
            requestPermissions(arrayOf(Manifest.permission.POST_NOTIFICATIONS), 7)
        }
    }

    override fun onRequestPermissionsResult(requestCode: Int, permissions: Array<out String>, grantResults: IntArray) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults)
        if (requestCode == 8) {
            val lang = pendingListenLang
            pendingListenLang = null
            if (grantResults.firstOrNull() == PackageManager.PERMISSION_GRANTED && lang != null) startListening(lang)
            else js("sherrNative.failed('mic')")
        }
    }

    private fun startListening(lang: String) {
        val l = listener ?: Listener(
            this,
            onState = {},
            onPartial = { js("sherrNative.partial(${jsString(it)})") },
            onHeard = { js("sherrNative.heard(${jsString(it)})") },
            onFail = { js("sherrNative.failed(${jsString(it)})") },
        ).also { listener = it }
        l.start(lang)
    }

    /** What the web app can ask the phone to do. */
    inner class Bridge {
        @JavascriptInterface
        fun listen(lang: String) = runOnUiThread {
            if (checkSelfPermission(Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) {
                pendingListenLang = lang
                requestPermissions(arrayOf(Manifest.permission.RECORD_AUDIO), 8)
            } else {
                startListening(lang)
            }
        }

        @JavascriptInterface
        fun stopListening() = runOnUiThread { listener?.stop() }

        @JavascriptInterface
        fun speak(text: String, lang: String) = runOnUiThread {
            if (!ttsReady) { js("sherrNative.spoken()"); return@runOnUiThread }
            val parts = lang.split("-")
            tts?.language = if (parts.size == 2) Locale(parts[0], parts[1]) else Locale("en", "IN")
            tts?.speak(text, TextToSpeech.QUEUE_FLUSH, null, "sherr-${System.nanoTime()}")
        }

        @JavascriptInterface
        fun stopSpeaking() = runOnUiThread { tts?.stop() }

        @JavascriptInterface
        fun remind(id: String, text: String, atMillis: Double) {
            val am = getSystemService(AlarmManager::class.java)
            am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, atMillis.toLong(), Reminders.pending(this@MainActivity, id, text))
        }

        @JavascriptInterface
        fun cancelReminder(id: String) {
            getSystemService(AlarmManager::class.java).cancel(Reminders.pending(this@MainActivity, id, ""))
        }

        @JavascriptInterface
        fun voiceControlOn(): Boolean = SherrService.running

        @JavascriptInterface
        fun openSetup() = runOnUiThread { startActivity(Intent(this@MainActivity, SetupActivity::class.java)) }

        @JavascriptInterface
        fun openAppSettings() = runOnUiThread {
            startActivity(Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:$packageName")))
        }
    }
}

/** Reminder alarms → a notification that opens Sherr I. */
object Reminders {
    fun pending(ctx: android.content.Context, id: String, text: String): PendingIntent {
        val i = Intent(ctx, ReminderReceiver::class.java).setAction("sherr.remind.$id").putExtra("id", id).putExtra("text", text)
        return PendingIntent.getBroadcast(ctx, id.hashCode(), i, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
    }
}
