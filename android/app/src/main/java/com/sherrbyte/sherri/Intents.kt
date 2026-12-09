package com.sherrbyte.sherri

/** One thing to do on the phone. */
data class Cmd(
    val action: String,          // open, search, click, type, scroll, swipe, back, home, recents, notifications, media, volume, none
    val target: String = "",     // app name, button text, media/volume kind, scroll direction
    val index: Int = 0,          // 1-based position for "first/second…", -1 = last
    val query: String = "",      // search or text to type
    val app: String = "",        // where to search
)

/**
 * Fast, offline understanding of everyday phone commands in English and Hinglish.
 * Anything it can't place goes to Sherr I's brain on the server, with the visible buttons.
 */
object Intents {
    private val ORDINALS = mapOf(
        "first" to 1, "1st" to 1, "pehla" to 1, "pehli" to 1, "pehle" to 1, "pahla" to 1, "pahli" to 1, "top" to 1,
        "second" to 2, "2nd" to 2, "doosra" to 2, "dusra" to 2, "doosri" to 2, "dusri" to 2,
        "third" to 3, "3rd" to 3, "teesra" to 3, "tisra" to 3, "teesri" to 3,
        "fourth" to 4, "4th" to 4, "chautha" to 4, "chauthi" to 4,
        "fifth" to 5, "5th" to 5, "paanchva" to 5, "panchva" to 5,
        "last" to -1, "aakhri" to -1, "akhri" to -1,
    )
    private val ITEM = Regex("\\b(video|wala|wali|vala|vali|option|result|item|post|song|link|reel|short)\\b")

    private fun has(t: String, vararg words: String) = words.any { Regex("(^|\\s)${Regex.escape(it)}(\\s|$)").containsMatchIn(t) }

    private fun ordinal(t: String): Int? {
        for ((w, n) in ORDINALS) if (has(t, w)) return n
        return null
    }

    private fun clean(s: String) = s.replace(Regex("\\b(please|plz|na|zara|jaldi|the|app)\\b"), " ").replace(Regex("\\s+"), " ").trim()

    fun parse(raw: String): Cmd? {
        val t = raw.lowercase().replace(Regex("[.!?,\"]"), " ").replace(Regex("\\s+"), " ").trim()
        if (t.isEmpty()) return null

        if (has(t, "stop listening", "cancel", "kuch nahi", "nothing", "never mind")) return Cmd("none")

        // search: "search lo-fi music on youtube", "youtube pe arijit songs chalao", "play despacito on youtube"
        Regex("^(?:search|search for|find|dhundho|dhoondo|khojo)\\s+(.+?)(?:\\s+(?:on|in|pe|par)\\s+(youtube|google|spotify|instagram|amazon|flipkart|blinkit|zepto|swiggy|zomato|instamart|bigbasket|1mg))?$").find(t)?.let {
            return Cmd("search", query = clean(it.groupValues[1]), app = it.groupValues[2])
        }
        Regex("^(youtube|google|spotify|amazon|flipkart|blinkit|zepto|swiggy|zomato|instamart|bigbasket|1mg)\\s+(?:pe|par|me|mein|on)\\s+(.+?)\\s+(?:search\\s*karo|search|dhundho|dhoondo|chalao|lagao|bajao|play\\s*karo|order\\s*karo|mangao|mangwao)$").find(t)?.let {
            return Cmd("search", query = clean(it.groupValues[2]), app = it.groupValues[1])
        }
        Regex("^(.+?)\\s+(?:search\\s*karo|search\\s*kar\\s*do|dhundho|dhoondo)$").find(t)?.let {
            return Cmd("search", query = clean(it.groupValues[1]))
        }
        Regex("^(?:play|chalao|lagao|bajao)\\s+(.+?)\\s+(?:on|pe|par)\\s+(youtube|spotify)$").find(t)?.let {
            return Cmd("search", query = clean(it.groupValues[1]), app = it.groupValues[2])
        }

        // "pehla video kholo", "click the second one", "teesra wala"
        val ord = ordinal(t)
        if (ord != null && (ITEM.containsMatchIn(t) || has(t, "kholo", "open", "click", "tap", "select", "chalao", "one"))) {
            return Cmd("click", index = ord)
        }

        // open
        Regex("^(?:open|launch|start|kholo)\\s+(.+)$").find(t)?.let { return Cmd("open", target = clean(it.groupValues[1])) }
        Regex("^(.+?)\\s+(?:kholo|khol\\s*do|open\\s*karo|open\\s*kar\\s*do|open|launch\\s*karo|start\\s*karo)$").find(t)?.let {
            return Cmd("open", target = clean(it.groupValues[1]))
        }

        // click / tap
        Regex("^(?:click|tap|press|select)(?:\\s+on)?\\s+(.+)$").find(t)?.let { return Cmd("click", target = clean(it.groupValues[1])) }
        Regex("^(.+?)\\s+(?:pe|par|pr)\\s+(?:click|tap|press)(?:\\s*(?:karo|kar\\s*do|kro))?$").find(t)?.let { return Cmd("click", target = clean(it.groupValues[1])) }
        Regex("^(.+?)\\s+(?:dabao|daba\\s*do|select\\s*karo)$").find(t)?.let { return Cmd("click", target = clean(it.groupValues[1])) }

        // type
        Regex("^(?:type|likho|write)\\s+(.+)$").find(t)?.let { return Cmd("type", query = it.groupValues[1].trim()) }
        Regex("^(.+?)\\s+(?:likho|type\\s*karo|likh\\s*do)$").find(t)?.let { return Cmd("type", query = it.groupValues[1].trim()) }

        // volume (before scroll: "volume down" has "down")
        if (has(t, "mute", "awaaz band", "awaz band", "chup")) return Cmd("volume", "mute")
        if (has(t, "volume up", "louder", "awaaz badhao", "awaz badhao", "awaaz tez", "awaz tez", "sound up", "volume badhao", "increase volume")) return Cmd("volume", "up")
        if (has(t, "volume down", "quieter", "awaaz kam", "awaz kam", "sound down", "volume kam", "decrease volume", "dheere")) return Cmd("volume", "down")

        // short videos / reels: swipe
        if (has(t, "next reel", "next short", "agla reel", "agli reel", "swipe up", "swipe")) return Cmd("swipe", "up")
        if (has(t, "previous reel", "previous short", "pichla reel", "pichli reel", "swipe down")) return Cmd("swipe", "down")

        // scroll
        if (has(t, "scroll up", "upar", "oopar", "upar karo", "go up", "up")) return Cmd("scroll", "up")
        if (has(t, "scroll", "scroll down", "neeche", "niche", "nīche", "down", "go down", "next page", "aur dikhao", "more")) return Cmd("scroll", "down")

        // navigation
        if (has(t, "back", "go back", "peeche", "piche", "wapas", "vapas", "wapas jao")) return Cmd("back")
        if (has(t, "home", "home screen", "go home")) return Cmd("home")
        if (has(t, "recent", "recents", "recent apps")) return Cmd("recents")
        if (has(t, "notification", "notifications")) return Cmd("notifications")

        // media
        if (has(t, "next", "next video", "next song", "agla", "agla video", "agla gaana", "skip")) return Cmd("media", "next")
        if (has(t, "previous", "previous video", "previous song", "pichla", "pichla gaana")) return Cmd("media", "previous")
        if (has(t, "pause", "ruko", "ruk jao", "rok do", "rok", "stop", "hold")) return Cmd("media", "pause")
        if (has(t, "play", "resume", "chalao", "chalu", "chalu karo", "continue", "start again", "phir se")) return Cmd("media", "play")

        return null
    }
}
