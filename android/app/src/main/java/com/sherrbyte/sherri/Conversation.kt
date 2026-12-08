package com.sherrbyte.sherri

import android.content.Intent
import android.net.Uri
import android.os.Handler
import android.os.Looper
import android.provider.AlarmClock
import android.speech.tts.TextToSpeech
import android.speech.tts.UtteranceProgressListener
import org.json.JSONArray
import org.json.JSONObject
import java.net.HttpURLConnection
import java.net.URL
import java.time.Instant
import java.time.OffsetDateTime
import java.time.ZoneId
import java.util.Locale
import java.util.concurrent.Executors

/**
 * Double-tap mode: a real back-and-forth. Sherr listens, answers out loud,
 * then listens again by itself, until you say "bas" / "bye" or tap the bubble.
 */
class Conversation(private val svc: SherrService, private val bubble: Bubble) : TextToSpeech.OnInitListener {
    private val main = Handler(Looper.getMainLooper())
    private val pool = Executors.newSingleThreadExecutor()
    private val store = Store(svc)
    private val history = ArrayList<JSONObject>()
    private var tts: TextToSpeech? = TextToSpeech(svc, this)
    private var ttsReady = false
    private var listener: Listener? = null
    private var misses = 0
    var on = false
        private set

    private val ends = setOf("bas", "bus", "bye", "bye bye", "ok bye", "okay bye", "goodbye", "stop", "band karo", "bas karo",
        "that's all", "that is all", "thats all", "stop talking", "chup", "chup ho jao", "thank you bye", "thanks bye", "ruk jao bas")
    private var pendingConsent: JSONObject? = null
    private val yes = Regex("\\b(haan|ha|han|yes|ok|okay|theek|thik|kar do|karo|sure|allow|hamesha|always|chalega)\\b")
    private val always = Regex("\\b(hamesha|always|har baar)\\b")
    private val questionStart = Regex("^(what|why|how|who|when|where|which|tell|explain|kya|kaise|kyun|kyu|kaun|kab|kahan|kitna|kitne|batao|samjhao)\\b")

    override fun onInit(status: Int) {
        if (status != TextToSpeech.SUCCESS) return
        tts?.language = Locale("en", "IN")
        tts?.setSpeechRate(1.05f)
        tts?.setOnUtteranceProgressListener(object : UtteranceProgressListener() {
            override fun onStart(utteranceId: String?) {}
            override fun onDone(utteranceId: String?) { main.post { afterSpeaking() } }
            @Deprecated("Deprecated in Java")
            override fun onError(utteranceId: String?) { main.post { afterSpeaking() } }
        })
        ttsReady = true
    }

    fun start() {
        on = true
        misses = 0
        bubble.setTalking(true)
        val name = store.name
        speak(if (name.isNotBlank()) "Haan $name, bolo" else "Haan, bolo")
    }

    fun end(message: String = "Okay, baad mein milte hain") {
        if (!on) return
        on = false
        listener?.stop()
        tts?.stop()
        bubble.setTalking(false)
        bubble.say(message)
    }

    fun destroy() {
        on = false
        listener?.destroy()
        tts?.shutdown()
        pool.shutdownNow()
    }

    private fun listen() {
        if (!on) return
        val l = listener ?: Listener(
            svc,
            onState = { bubble.setListening(it) },
            onPartial = { bubble.say(it, 6000) },
            onHeard = { heard(it) },
            onFail = { missed() },
        ).also { listener = it }
        l.start()
    }

    private fun missed() {
        if (!on) return
        misses++
        if (misses >= 2) end("Main yahin hoon. Double-tap karke bulao") else main.postDelayed({ listen() }, 300)
    }

    private fun heard(text: String) {
        if (!on) return
        misses = 0
        bubble.say("“$text”", 6000)
        val t = text.lowercase().replace(Regex("[.!?,]"), "").trim()
        if (t in ends) { speak("Okay, bye!"); on = false; bubble.setTalking(false); return }

        // Answering "may I ask <agent>?" out loud.
        pendingConsent?.let { consent ->
            pendingConsent = null
            if (!yes.containsMatchIn(t)) { speak("Theek hai, kuch share nahi kiya."); return }
            if (always.containsMatchIn(t)) store.allowAlways(consent.optString("agent"))
            bubble.setThinking(true)
            pool.execute {
                val summary = approve(consent)
                main.post { bubble.setThinking(false); if (on) speak(summary) }
            }
            return
        }

        // Short phone commands ("scroll down", "YouTube kholo") are done right away, then Sherr keeps listening.
        val short = t.split(" ").size <= 5 && !questionStart.containsMatchIn(t)
        val cmd = if (short) Intents.parse(text) else null
        if (cmd != null && cmd.action != "none") {
            bubble.say(svc.runCommand(cmd))
            main.postDelayed({ listen() }, 900)
            return
        }

        bubble.setThinking(true)
        history.add(JSONObject().put("role", "user").put("content", text))
        pool.execute {
            val reply = ask()
            main.post {
                bubble.setThinking(false)
                if (!on) return@post
                if (reply == null) { speak("Network mein dikkat hai, ek baar phir bolo"); return@post }
                history.add(JSONObject().put("role", "assistant").put("content", reply.first))
                act(reply.second)
                pendingConsent = findConsent(reply.second)
                speak(if (pendingConsent != null) "${reply.first} ${consentQuestion(pendingConsent!!)}" else reply.first)
            }
        }
    }

    /** Ask Sherr I (same brain as the chat app), in voice mode so answers come short and speakable. */
    private fun ask(): Pair<String, JSONArray>? = runCatching {
        val body = JSONObject()
            .put("mode", "voice")
            .put("messages", JSONArray(history.takeLast(16)))
            .put("profile", JSONObject().put("name", store.name).put("language", store.language))
            .put("memory", JSONArray(store.memory()))
            .put("contacts", store.contacts())
            .put("learn", true)
            .put("agentGrants", store.grants())
        val conn = (URL("https://sherr-i-app.vercel.app/api/chat").openConnection() as HttpURLConnection).apply {
            requestMethod = "POST"
            connectTimeout = 8000
            readTimeout = 30000
            doOutput = true
            setRequestProperty("Content-Type", "application/json")
        }
        conn.outputStream.use { it.write(body.toString().toByteArray()) }
        val stream = if (conn.responseCode in 200..299) conn.inputStream else conn.errorStream
        val j = JSONObject(stream.bufferedReader().use { it.readText() })
        Pair(j.optString("reply", ""), j.optJSONArray("actions") ?: JSONArray())
    }.getOrNull()

    private fun findConsent(actions: JSONArray): JSONObject? {
        for (i in 0 until actions.length()) {
            val a = actions.optJSONObject(i) ?: continue
            if (a.optString("type") == "consent") return a
        }
        return null
    }

    private fun consentQuestion(a: JSONObject): String {
        val shares = a.optJSONArray("shares") ?: JSONArray()
        val what = (0 until shares.length()).joinToString(", ") { shares.getJSONObject(it).optString("label").lowercase() }
        return "${a.optString("agentName")} se poochun? Sirf $what share hoga, aapka naam aur number nahi. Haan ya na?"
    }

    /** They said yes: ask the outside agent with only the fields named on the card, and sum it up. */
    private fun approve(a: JSONObject): String = runCatching {
        val body = JSONObject().put("agent", a.optString("agent"))
            .put("tool", a.optJSONObject("call")?.optString("tool"))
            .put("args", a.optJSONObject("call")?.optJSONObject("args") ?: JSONObject())
        val conn = (URL("https://sherr-i-app.vercel.app/api/agent").openConnection() as HttpURLConnection).apply {
            requestMethod = "POST"; connectTimeout = 8000; readTimeout = 30000; doOutput = true
            setRequestProperty("Content-Type", "application/json")
        }
        conn.outputStream.use { it.write(body.toString().toByteArray()) }
        val j = JSONObject((if (conn.responseCode in 200..299) conn.inputStream else conn.errorStream).bufferedReader().use { it.readText() })
        val o = j.optJSONObject("action")?.optJSONArray("options")?.optJSONObject(0)
        if (o == null) "${a.optString("agentName")} pe abhi kuch nahi mila. Doosri date try karein?"
        else {
            val out = o.optJSONObject("out")
            "Sabse accha: ${out?.optString("airline")}, ${o.optString("price")}, ${out?.optString("dep")?.drop(11)?.take(5)} baje. Book karne ke liye Sherr I app kholo."
        }
    }.getOrDefault("${a.optString("agentName")} se abhi baat nahi ho paayi. Thodi der baad try karo.")

    /** Things the brain prepared. Sending and calling still open the app for your tap. */
    private fun act(actions: JSONArray) {
        for (i in 0 until actions.length()) {
            val a = actions.optJSONObject(i) ?: continue
            when (a.optString("type")) {
                "memory" -> if (a.optString("op") == "forget") store.forget(a.optString("text")) else store.remember(a.optString("text"))
                "save_contact" -> store.saveContact(a.optString("name"), a.optString("phone"))
                "whatsapp", "sms", "call" -> a.optString("url").takeIf { it.isNotBlank() }?.let { open(it) }
                "reminder" -> setAlarm(a.optString("text"), a.optString("at"))
            }
        }
    }

    private fun open(url: String) = runCatching {
        svc.startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(url)).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
    }

    /** Reminders become a phone alarm with your note (today or tomorrow), so they ring even offline. */
    private fun setAlarm(text: String, at: String) = runCatching {
        val time = runCatching { OffsetDateTime.parse(at).atZoneSameInstant(ZoneId.systemDefault()) }
            .getOrElse { Instant.parse(at).atZone(ZoneId.systemDefault()) }
        val intent = Intent(AlarmClock.ACTION_SET_ALARM)
            .putExtra(AlarmClock.EXTRA_HOUR, time.hour)
            .putExtra(AlarmClock.EXTRA_MINUTES, time.minute)
            .putExtra(AlarmClock.EXTRA_MESSAGE, text.take(60))
            .putExtra(AlarmClock.EXTRA_SKIP_UI, true)
            .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        svc.startActivity(intent)
    }

    private fun speak(text: String) {
        bubble.say(text, 9000)
        val clean = text
            .replace(Regex("https?://\\S+"), "")
            .replace(Regex("[*_#`>]"), "")
            .replace(Regex("[\\p{So}\\p{Cn}\\x{1F000}-\\x{1FAFF}]"), "")
            .replace("₹", "rupees ")
            .trim()
        if (!ttsReady || clean.isBlank()) { afterSpeaking(); return }
        bubble.setSpeaking(true)
        tts?.speak(clean, TextToSpeech.QUEUE_FLUSH, null, "sherr-${System.nanoTime()}")
    }

    private fun afterSpeaking() {
        bubble.setSpeaking(false)
        if (on) main.postDelayed({ listen() }, 250)
    }
}
