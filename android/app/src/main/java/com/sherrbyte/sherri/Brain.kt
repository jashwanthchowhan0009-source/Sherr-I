package com.sherrbyte.sherri

import org.json.JSONArray
import org.json.JSONObject
import java.net.HttpURLConnection
import java.net.URL

/** For commands the phone can't place by itself: Sherr I's server maps them to one action. */
object Brain {
    private const val URL_COMMAND = "https://sherr-i-app.vercel.app/api/command"

    fun ask(text: String, screen: List<String>, app: String): Cmd? = runCatching {
        val body = JSONObject()
            .put("text", text)
            .put("app", app)
            .put("screen", JSONArray(screen))
            .toString()
        val conn = (URL(URL_COMMAND).openConnection() as HttpURLConnection).apply {
            requestMethod = "POST"
            connectTimeout = 6000
            readTimeout = 12000
            doOutput = true
            setRequestProperty("Content-Type", "application/json")
        }
        conn.outputStream.use { it.write(body.toByteArray()) }
        if (conn.responseCode !in 200..299) return null
        val j = JSONObject(conn.inputStream.bufferedReader().use { it.readText() })
        Cmd(
            action = j.optString("action", "none"),
            target = j.optString("target", ""),
            index = j.optInt("index", 0),
            query = j.optString("query", j.optString("say", "")),
            app = j.optString("app", ""),
        )
    }.getOrNull()
}
