package com.sherrbyte.sherri

import android.Manifest
import android.accessibilityservice.AccessibilityService
import android.accessibilityservice.GestureDescription
import android.app.SearchManager
import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.Path
import android.graphics.Rect
import android.media.AudioManager
import android.net.Uri
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.provider.MediaStore
import android.provider.Settings
import android.view.KeyEvent
import android.view.accessibility.AccessibilityEvent
import android.view.accessibility.AccessibilityNodeInfo
import java.net.URLEncoder
import java.util.concurrent.Executors

/**
 * Sherr voice control. Uses Android Accessibility only to do what the person asks out loud:
 * open apps, scroll, tap, go back, type, and control media. Nothing on screen is stored.
 */
class SherrService : AccessibilityService() {

    companion object {
        @Volatile var running = false
            private set
    }

    private val main = Handler(Looper.getMainLooper())
    private val pool = Executors.newSingleThreadExecutor()
    private lateinit var bubble: Bubble
    private var listener: Listener? = null
    private var conversation: Conversation? = null

    override fun onServiceConnected() {
        running = true
        bubble = Bubble(this, onTap = { onBubbleTap() }, onDoubleTap = { onBubbleDoubleTap() })
        bubble.show()
        bubble.say("Tap: one command. Double-tap: let's talk", 4500)
    }

    override fun onAccessibilityEvent(event: AccessibilityEvent?) {}
    override fun onInterrupt() {}

    override fun onDestroy() {
        running = false
        listener?.destroy()
        conversation?.destroy()
        if (::bubble.isInitialized) bubble.hide()
        pool.shutdownNow()
        super.onDestroy()
    }

    private fun micOk(): Boolean {
        if (checkSelfPermission(Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED) return true
        bubble.say("Allow the mic in Sherr I first")
        startActivity(Intent(this, SetupActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
        return false
    }

    /** Double-tap: hands-free conversation until you say "bas" or tap once. */
    private fun onBubbleDoubleTap() {
        if (!micOk()) return
        listener?.takeIf { it.active }?.stop()
        val c = conversation ?: Conversation(this, bubble).also { conversation = it }
        if (c.on) c.end() else c.start()
    }

    private fun onBubbleTap() {
        conversation?.takeIf { it.on }?.let { it.end(); return }
        if (!micOk()) return
        val current = listener
        if (current?.active == true) { current.stop(); return }
        val l = current ?: Listener(
            this,
            onState = { bubble.setListening(it) },
            onPartial = { bubble.say(it, 6000) },
            onHeard = { handle(it) },
            onFail = { bubble.say(it) },
        ).also { listener = it }
        l.start()
    }

    // ------------------------------------------------------------ understanding
    fun handle(heard: String) {
        bubble.say("“$heard”")
        val local = Intents.parse(heard)
        if (local != null) {
            main.postDelayed({ bubble.say(runCommand(local)) }, 150)
            return
        }
        // Not a stock command: ask Sherr I's brain, showing it the buttons on screen.
        val labels = screenLabels()
        val app = rootInActiveWindow?.packageName?.toString().orEmpty()
        pool.execute {
            val cmd = Brain.ask(heard, labels, app)
            main.post {
                bubble.say(
                    when {
                        cmd == null -> "Couldn't reach Sherr I. Try: scroll, back, open YouTube"
                        cmd.action == "none" -> cmd.query.ifBlank { "Not sure what to do there" }
                        else -> runCommand(cmd)
                    },
                )
            }
        }
    }

    fun runCommand(c: Cmd): String = when (c.action) {
        "open" -> if (openApp(c.target)) "Opening ${c.target}" else "Couldn't find ${c.target}"
        "search" -> { search(c.app, c.query); "Searching ${c.query}" }
        "click" -> when {
            c.index != 0 -> if (clickNth(c.index)) "Opened" else "Couldn't find that item"
            clickText(c.target) -> "Tapped ${c.target}"
            else -> "No “${c.target}” on screen"
        }
        "type" -> if (typeText(c.query)) "Typed" else "Tap a text box first"
        "scroll" -> { scroll(c.target != "up"); if (c.target == "up") "Up" else "Down" }
        "swipe" -> { swipe(c.target != "down"); "Next" }
        "back" -> { performGlobalAction(GLOBAL_ACTION_BACK); "Back" }
        "home" -> { performGlobalAction(GLOBAL_ACTION_HOME); "Home" }
        "recents" -> { performGlobalAction(GLOBAL_ACTION_RECENTS); "Recent apps" }
        "notifications" -> { performGlobalAction(GLOBAL_ACTION_NOTIFICATIONS); "Notifications" }
        "media" -> { media(c.target); c.target.replaceFirstChar { it.uppercase() } }
        "volume" -> { volume(c.target); if (c.target == "mute") "Muted" else "Volume ${c.target}" }
        "none" -> "Okay"
        else -> "Not sure what to do there"
    }

    // ------------------------------------------------------------ actions
    private fun norm(s: String) = s.lowercase().replace(Regex("[^\\p{L}\\p{N} ]"), " ").replace(Regex("\\s+"), " ").trim()

    private val known = mapOf(
        "youtube" to "com.google.android.youtube", "yt" to "com.google.android.youtube",
        "whatsapp" to "com.whatsapp", "instagram" to "com.instagram.android", "insta" to "com.instagram.android",
        "chrome" to "com.android.chrome", "gmail" to "com.google.android.gm", "maps" to "com.google.android.apps.maps",
        "google maps" to "com.google.android.apps.maps", "spotify" to "com.spotify.music", "netflix" to "com.netflix.mediaclient",
        "swiggy" to "in.swiggy.android", "zomato" to "com.application.zomato", "phonepe" to "com.phonepe.app",
        "gpay" to "com.google.android.apps.nbu.paisa.user", "google pay" to "com.google.android.apps.nbu.paisa.user",
        "paytm" to "net.one97.paytm", "amazon" to "in.amazon.mShop.android.shopping", "flipkart" to "com.flipkart.android",
        "telegram" to "org.telegram.messenger", "snapchat" to "com.snapchat.android", "facebook" to "com.facebook.katana",
        "x" to "com.twitter.android", "twitter" to "com.twitter.android", "linkedin" to "com.linkedin.android",
        "uber" to "com.ubercab", "ola" to "com.olacabs.customer", "rapido" to "com.rapido.passenger",
        "irctc" to "cris.org.in.prs.ima", "makemytrip" to "com.makemytrip", "jiocinema" to "com.jio.media.ondemand",
        "hotstar" to "in.startv.hotstar", "jiohotstar" to "in.startv.hotstar", "play store" to "com.android.vending",
    )

    fun openApp(name: String): Boolean {
        val n = norm(name).removeSuffix(" app").trim()
        when (n) {
            "camera" -> return launch(Intent(MediaStore.INTENT_ACTION_STILL_IMAGE_CAMERA))
            "settings" -> return launch(Intent(Settings.ACTION_SETTINGS))
            "sherr", "sherr i", "sher", "sher i" -> return launch(Intent(this, MainActivity::class.java))
        }
        known[n]?.let { pkg -> packageManager.getLaunchIntentForPackage(pkg)?.let { return launch(it) } }
        val apps = packageManager.queryIntentActivities(
            Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER), 0,
        ).map { it to norm(it.loadLabel(packageManager).toString()) }
        val hit = apps.firstOrNull { it.second == n }
            ?: apps.firstOrNull { it.second.startsWith(n) }
            ?: apps.firstOrNull { n.length >= 3 && it.second.contains(n) }
            ?: return false
        val info = hit.first.activityInfo
        return launch(Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER).setClassName(info.packageName, info.name))
    }

    private fun launch(intent: Intent): Boolean = runCatching {
        startActivity(intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
        true
    }.getOrDefault(false)

    fun search(app: String, query: String) {
        val inYoutube = app.contains("youtube") ||
            (app.isBlank() && rootInActiveWindow?.packageName == "com.google.android.youtube")
        val q = URLEncoder.encode(query, "UTF-8")
        when {
            inYoutube -> {
                val i = Intent(Intent.ACTION_VIEW, Uri.parse("https://www.youtube.com/results?search_query=$q"))
                if (!launch(Intent(i).setPackage("com.google.android.youtube"))) launch(i)
            }
            app.contains("spotify") -> launch(Intent(Intent.ACTION_VIEW, Uri.parse("spotify:search:$query")))
            app.contains("amazon") -> launch(Intent(Intent.ACTION_VIEW, Uri.parse("https://www.amazon.in/s?k=$q")))
            app.contains("blinkit") -> launch(Intent(Intent.ACTION_VIEW, Uri.parse("https://blinkit.com/s/?q=$q")))
            app.contains("zepto") -> launch(Intent(Intent.ACTION_VIEW, Uri.parse("https://www.zeptonow.com/search?query=$q")))
            app.contains("instamart") -> launch(Intent(Intent.ACTION_VIEW, Uri.parse("https://www.swiggy.com/instamart/search?query=$q")))
            app.contains("swiggy") -> launch(Intent(Intent.ACTION_VIEW, Uri.parse("https://www.swiggy.com/search?query=$q")))
            app.contains("bigbasket") -> launch(Intent(Intent.ACTION_VIEW, Uri.parse("https://www.bigbasket.com/ps/?q=$q")))
            app.contains("1mg") -> launch(Intent(Intent.ACTION_VIEW, Uri.parse("https://www.1mg.com/search/all?name=$q")))
            app.contains("flipkart") -> launch(Intent(Intent.ACTION_VIEW, Uri.parse("https://www.flipkart.com/search?q=$q")))
            else -> if (!launch(Intent(Intent.ACTION_WEB_SEARCH).putExtra(SearchManager.QUERY, query))) {
                launch(Intent(Intent.ACTION_VIEW, Uri.parse("https://www.google.com/search?q=$q")))
            }
        }
    }

    private fun visibleNodes(root: AccessibilityNodeInfo?): List<AccessibilityNodeInfo> {
        val out = ArrayList<AccessibilityNodeInfo>()
        if (root == null) return out
        val queue = ArrayDeque<AccessibilityNodeInfo>()
        queue.add(root)
        while (queue.isNotEmpty() && out.size < 800) {
            val n = queue.removeFirst()
            if (n.isVisibleToUser) out.add(n)
            for (i in 0 until n.childCount) n.getChild(i)?.let { queue.add(it) }
        }
        return out
    }

    private fun label(n: AccessibilityNodeInfo): String =
        (n.text?.toString()?.takeIf { it.isNotBlank() } ?: n.contentDescription?.toString().orEmpty()).trim()

    private fun bounds(n: AccessibilityNodeInfo) = Rect().also { n.getBoundsInScreen(it) }

    private fun tap(n: AccessibilityNodeInfo): Boolean {
        var c: AccessibilityNodeInfo? = n
        while (c != null && !c.isClickable) c = c.parent
        if (c != null && c.performAction(AccessibilityNodeInfo.ACTION_CLICK)) return true
        val r = bounds(n)
        return gesture(Path().apply { moveTo(r.exactCenterX(), r.exactCenterY()) }, 60)
    }

    fun clickText(target: String): Boolean {
        val want = norm(target)
        if (want.isEmpty()) return false
        val nodes = visibleNodes(rootInActiveWindow).filter { label(it).isNotEmpty() }
        val hit = nodes.firstOrNull { norm(label(it)) == want }
            ?: nodes.firstOrNull { norm(label(it)).startsWith(want) }
            ?: nodes.firstOrNull { norm(label(it)).contains(want) }
            ?: nodes.firstOrNull { l -> want.split(" ").all { w -> norm(label(l)).contains(w) } }
            ?: return false
        return tap(hit)
    }

    /** "first video", "second result": the nth item in the main list on screen. */
    fun clickNth(index: Int): Boolean {
        val all = visibleNodes(rootInActiveWindow)
        val list = all.filter { it.isScrollable }.maxByOrNull { bounds(it).height() * bounds(it).width() }
        val minH = (48 * resources.displayMetrics.density).toInt()
        val items = (if (list != null) {
            (0 until list.childCount).mapNotNull { list.getChild(it) }
                .filter { it.isVisibleToUser && bounds(it).height() >= minH }
        } else {
            all.filter { it.isClickable && bounds(it).height() >= minH && label(it).isNotEmpty() }
        }).sortedWith(compareBy({ bounds(it).top }, { bounds(it).left }))
        if (items.isEmpty()) return false
        val pick = if (index < 0) items.last() else items.getOrNull(index - 1) ?: return false
        return tap(pick)
    }

    fun typeText(text: String): Boolean {
        val root = rootInActiveWindow ?: return false
        val field = root.findFocus(AccessibilityNodeInfo.FOCUS_INPUT)?.takeIf { it.isEditable }
            ?: visibleNodes(root).firstOrNull { it.isEditable }
            ?: return false
        val args = Bundle().apply {
            putCharSequence(AccessibilityNodeInfo.ACTION_ARGUMENT_SET_TEXT_CHARSEQUENCE, text)
        }
        return field.performAction(AccessibilityNodeInfo.ACTION_SET_TEXT, args)
    }

    fun scroll(down: Boolean): Boolean {
        val list = visibleNodes(rootInActiveWindow).filter { it.isScrollable }
            .maxByOrNull { bounds(it).height() * bounds(it).width() }
        val action = if (down) AccessibilityNodeInfo.ACTION_SCROLL_FORWARD else AccessibilityNodeInfo.ACTION_SCROLL_BACKWARD
        if (list != null && list.performAction(action)) return true
        return swipe(down)
    }

    /** Finger swipe: up = next item (reels, shorts, long pages). */
    fun swipe(up: Boolean): Boolean {
        val dm = resources.displayMetrics
        val x = dm.widthPixels / 2f
        val low = dm.heightPixels * 0.72f
        val high = dm.heightPixels * 0.28f
        return gesture(Path().apply { if (up) { moveTo(x, low); lineTo(x, high) } else { moveTo(x, high); lineTo(x, low) } }, 260)
    }

    private fun gesture(path: Path, ms: Long): Boolean =
        dispatchGesture(GestureDescription.Builder().addStroke(GestureDescription.StrokeDescription(path, 0, ms)).build(), null, null)

    fun media(kind: String) {
        val am = getSystemService(AudioManager::class.java)
        val code = when (kind) {
            "pause" -> KeyEvent.KEYCODE_MEDIA_PAUSE
            "play" -> KeyEvent.KEYCODE_MEDIA_PLAY
            "next" -> KeyEvent.KEYCODE_MEDIA_NEXT
            "previous" -> KeyEvent.KEYCODE_MEDIA_PREVIOUS
            else -> KeyEvent.KEYCODE_MEDIA_PLAY_PAUSE
        }
        am.dispatchMediaKeyEvent(KeyEvent(KeyEvent.ACTION_DOWN, code))
        am.dispatchMediaKeyEvent(KeyEvent(KeyEvent.ACTION_UP, code))
    }

    fun volume(kind: String) {
        val am = getSystemService(AudioManager::class.java)
        val dir = when (kind) {
            "up" -> AudioManager.ADJUST_RAISE
            "down" -> AudioManager.ADJUST_LOWER
            else -> AudioManager.ADJUST_TOGGLE_MUTE
        }
        repeat(if (kind == "mute") 1 else 2) {
            am.adjustStreamVolume(AudioManager.STREAM_MUSIC, dir, AudioManager.FLAG_SHOW_UI)
        }
    }

    /** What's tappable on screen, for Sherr I's brain to pick from. Only sent when the person speaks. */
    fun screenLabels(): List<String> =
        visibleNodes(rootInActiveWindow)
            .filter { (it.isClickable || it.isEditable) && label(it).isNotEmpty() }
            .map { label(it).take(80) }
            .distinct()
            .take(60)
}
