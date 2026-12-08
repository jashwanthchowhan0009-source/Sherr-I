package com.sherrbyte.sherri

import android.content.Context
import org.json.JSONArray
import org.json.JSONObject

/** Small on-phone memory: your name, what Sherr knows about you, and saved contacts. */
class Store(context: Context) {
    private val p = context.getSharedPreferences("sherr", Context.MODE_PRIVATE)

    var name: String
        get() = p.getString("name", "").orEmpty()
        set(v) = p.edit().putString("name", v.trim().take(40)).apply()

    var language: String
        get() = p.getString("language", "Hinglish").orEmpty()
        set(v) = p.edit().putString("language", v).apply()

    /** Outside agents the person said "always" to, e.g. {"kiwi":"always"}. */
    fun grants(): JSONObject = runCatching { JSONObject(p.getString("grants", "{}")) }.getOrDefault(JSONObject())

    fun allowAlways(agent: String) {
        p.edit().putString("grants", grants().put(agent, "always").toString()).apply()
    }

    fun memory(): List<String> = list("memory")

    fun remember(fact: String) {
        val all = memory().filterNot { it.equals(fact, ignoreCase = true) } + fact.take(160)
        p.edit().putString("memory", JSONArray(all.takeLast(60)).toString()).apply()
    }

    fun forget(fact: String) {
        val f = fact.lowercase()
        val keep = memory().filterNot { it.lowercase().contains(f) || f.contains(it.lowercase()) }
        p.edit().putString("memory", JSONArray(keep).toString()).apply()
    }

    fun contacts(): JSONArray = runCatching { JSONArray(p.getString("contacts", "[]")) }.getOrDefault(JSONArray())

    fun saveContact(name: String, phone: String) {
        val arr = JSONArray()
        val old = contacts()
        for (i in 0 until old.length()) {
            val c = old.optJSONObject(i) ?: continue
            if (!c.optString("name").equals(name, ignoreCase = true)) arr.put(c)
        }
        arr.put(JSONObject().put("name", name).put("phone", phone))
        p.edit().putString("contacts", arr.toString()).apply()
    }

    private fun list(key: String): List<String> = runCatching {
        val a = JSONArray(p.getString(key, "[]"))
        (0 until a.length()).map { a.getString(it) }
    }.getOrDefault(emptyList())
}
