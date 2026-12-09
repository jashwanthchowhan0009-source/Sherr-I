// Sherr I — phone app (PWA). Talks to /api/chat and turns "actions" into tap-to-do cards.
const $ = (s, el = document) => el.querySelector(s);
const feed = $("#feed");
const input = $("#input");

// ------------------------------------------------------------------ storage
const store = {
  get(k, d) { try { const v = localStorage.getItem("sherr:" + k); return v ? JSON.parse(v) : d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem("sherr:" + k, JSON.stringify(v)); } catch { /* private mode */ } },
};

const D = {
  chat: "M4 6.5c0-1.4 1.1-2.5 2.5-2.5h11c1.4 0 2.5 1.1 2.5 2.5v7c0 1.4-1.1 2.5-2.5 2.5H10l-4.5 3.6V16H6.5C5.1 16 4 14.9 4 13.5z",
  mail: "M3.5 6.5h17v11h-17z M3.8 7l8.2 6.2L20.2 7",
  phone: "M6.6 3.8l2.6.4 1.2 3.4-1.8 1.4a11 11 0 0 0 6.4 6.4l1.4-1.8 3.4 1.2.4 2.6c-.3 1.2-1.4 2-2.7 1.9C10.3 18.6 5.4 13.7 4.7 6.5c-.1-1.3.7-2.4 1.9-2.7z",
  person: "M12 12.2a3.6 3.6 0 1 0 0-7.2 3.6 3.6 0 0 0 0 7.2z M5 20c.8-3.6 3.6-5.6 7-5.6s6.2 2 7 5.6",
  plane: "M2.8 13.2l6.8-1.6 4.9-7c.5-.8 1.8-.5 1.8.5l-.9 5.7 4.3-1.1c1-.3 1.7.8 1 1.5L19 13.6l-9.1 2.6-3.7 2.6.9-3.5z",
  train: "M7 3.5h10c1.4 0 2.5 1.1 2.5 2.5v8.5c0 1.4-1.1 2.5-2.5 2.5H7c-1.4 0-2.5-1.1-2.5-2.5V6c0-1.4 1.1-2.5 2.5-2.5z M4.6 10.5h14.8 M8.5 14.2h.01 M15.5 14.2h.01 M8 17l-2 3.5 M16 17l2 3.5",
  bus: "M5.5 4.5h13c.6 0 1 .4 1 1V17h-15V5.5c0-.6.4-1 1-1z M4.5 11h15 M7.5 20v-3 M16.5 20v-3 M8 14h.01 M16 14h.01",
  bed: "M3 18V7 M3 14h18v4 M21 14v-2.5c0-1.4-1.1-2.5-2.5-2.5H11v5 M7 12.2a1.9 1.9 0 1 0 0-3.8 1.9 1.9 0 0 0 0 3.8z",
  spark: "M12 3.5c.6 3.9 2.6 5.9 6.5 6.5-3.9.6-5.9 2.6-6.5 6.5-.6-3.9-2.6-5.9-6.5-6.5 3.9-.6 5.9-2.6 6.5-6.5z M18.5 16.5c.2 1.3.9 2 2.2 2.2-1.3.2-2 .9-2.2 2.2-.2-1.3-.9-2-2.2-2.2 1.3-.2 2-.9 2.2-2.2z",
  image: "M4 5.5h16v13H4z M4 15.5l4.5-4 3.5 3 3-2.5 5 4 M15.5 10.4a1.2 1.2 0 1 0 0-2.4 1.2 1.2 0 0 0 0 2.4z",
  video: "M4 8.5h16v10H4z M4 8.5l2.2-4h3.4L7.4 8.5 M11 8.5l2.2-4h3.4l-2.2 4 M10.5 11.5v4l3.5-2z",
  alarm: "M12 20.5a7 7 0 1 0 0-14 7 7 0 0 0 0 14z M12 10v3.6l2.4 1.4 M4.5 5.5l2.5-2 M19.5 5.5l-2.5-2",
  bag: "M5.5 8h13l-1 12h-11z M9 8V6.5a3 3 0 0 1 6 0V8",
  cart: "M3 4.5h2.2l2.1 10.2h10.4l2-7.2H6.4 M9.5 19.5a1 1 0 1 0 0-2 1 1 0 0 0 0 2z M16.5 19.5a1 1 0 1 0 0-2 1 1 0 0 0 0 2z",
  food: "M4 12.5h16a8 8 0 0 1-16 0z M7 9.5c0-1.5 1-2 1-3.5 M11 9.5c0-1.5 1-2 1-3.5 M15 9.5c0-1.5 1-2 1-3.5",
  car: "M5 16.5V12l1.8-4.6c.2-.5.7-.9 1.3-.9h7.8c.6 0 1.1.4 1.3.9L19 12v4.5 M5 12h14 M5 16.5h14 M7.5 19v-2.5 M16.5 19v-2.5 M8 14.2h.01 M16 14.2h.01",
  bill: "M6.5 3.5h11v17l-2.2-1.5-2.1 1.5-2.2-1.5-2.2 1.5-2.3-1.5z M9 8.5h6 M9 12h6 M9 15.5h3.5",
  pill: "M8.6 15.4l6.8-6.8a3.4 3.4 0 0 1 4.8 4.8l-6.8 6.8a3.4 3.4 0 0 1-4.8-4.8z M12 12l3.6 3.6",
  doctor: "M7 4v5a4 4 0 0 0 8 0V4 M11 13v2.5a4 4 0 0 0 8 0v-1.5 M19 12.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3z",
  ticket: "M4 7.5h16v3a1.8 1.8 0 0 0 0 3.6v3H4v-3a1.8 1.8 0 0 0 0-3.6z M14 7.5v10",
  list: "M9 6.5h11 M9 12h11 M9 17.5h11 M4 6.5l1 1 2-2 M4 12l1 1 2-2 M4 17.5l1 1 2-2",
};
const doodle = (k) => {
  const s = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  s.setAttribute("viewBox", "0 0 24 24"); s.setAttribute("class", "doodle"); s.setAttribute("aria-hidden", "true");
  const path = document.createElementNS("http://www.w3.org/2000/svg", "path"); path.setAttribute("d", D[k]); s.append(path);
  return s;
};

const POWER_GROUPS = [
  ["Talk", [
    ["whatsapp", "chat", "WhatsApp", "Writes the message, opens your WhatsApp. You tap send."],
    ["sms", "mail", "SMS", "From your own SIM."],
    ["call", "phone", "Calls", "Calls saved people with one tap."],
    ["contacts", "person", "Contacts", "Remembers numbers you tell it, on this phone only."],
  ]],
  ["Travel", [
    ["flights", "plane", "Flights", "MakeMyTrip, Google Flights"],
    ["trains", "train", "Trains", "ConfirmTkt / ixigo, IRCTC"],
    ["buses", "bus", "Buses", "redBus"],
    ["hotels", "bed", "Hotels", "MakeMyTrip, Booking.com, Google Hotels"],
  ]],
  ["AI", [
    ["models", "spark", "Claude · GPT · Gemini", "Ask any of them by name for a second opinion."],
    ["images", "image", "Images", "Creates pictures from a sentence."],
    ["videos", "video", "Higgsfield video", "Writes a pro video prompt, opens Higgsfield."],
  ]],
  ["Everyday", [
    ["reminders", "alarm", "Reminders", "Rings in the app + adds to Google Calendar."],
    ["apps", "bag", "Apps & shopping", "Amazon, Flipkart, Swiggy, Zomato, Uber, Maps, YouTube"],
  ]],
];
const ALL = POWER_GROUPS.flatMap(([, list]) => list.map((p) => p[0]));

let profile = store.get("profile", null);
let powers = store.get("powers", ALL);
let contacts = store.get("contacts", []);
let grants = store.get("grants", {});     // outside agents you've said "always" to, e.g. { kiwi: "always" }
let receipts = store.get("receipts", []); // what Sherr shared with which agent, and when
let memory = store.get("memory", []); // [{ id, text, at }] what Sherr I knows about you, on this phone
let learn = store.get("learn", true);
let history = store.get("history", []); // [{role, content, actions?}]
let reminders = store.get("reminders", []);
let trips = store.get("trips", []);
let tasks = store.get("tasks", []); // everyday jobs and plans: { id, domain, title, steps[{id,title,done,links}], ... } // saved trips: { id, mode, from, to, date, returnDate, adults, option, links, status }
let invite = store.get("invite", "");
let inviteNeeded = false;
let busy = false;

// ------------------------------------------------------------------- splash
(function splash() {
  const el = $("#splash");
  const seen = (() => { try { return sessionStorage.getItem("sherr:splash"); } catch { return null; } })();
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const hide = () => { el.classList.add("gone"); setTimeout(() => el.remove(), 600); };
  if (seen) return el.remove();
  try { sessionStorage.setItem("sherr:splash", "1"); } catch { /* ignore */ }
  el.addEventListener("click", hide);
  setTimeout(hide, reduce ? 500 : 3100);
})();

// ------------------------------------------------------------------ helpers
const h = (tag, attrs = {}, ...kids) => {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === "class") e.className = v;
    else if (k.startsWith("on")) e.addEventListener(k.slice(2), v);
    else if (v !== undefined && v !== null && v !== false) e.setAttribute(k, v === true ? "" : v);
  }
  for (const kid of kids.flat()) if (kid !== null && kid !== undefined && kid !== false) e.append(kid.nodeType ? kid : String(kid));
  return e;
};
const scrollDown = () => requestAnimationFrame(() => { feed.scrollTop = feed.scrollHeight; });
const fmtTime = (iso) => new Date(iso).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
const openUrl = (url) => { const a = h("a", { href: url, target: "_blank", rel: "noopener" }); document.body.append(a); a.click(); a.remove(); };
const canPick = () => "contacts" in navigator && "ContactsManager" in window;

function normalizePhone(raw) {
  let d = String(raw ?? "").replace(/\D/g, "");
  if (d.length === 11 && d.startsWith("0")) d = d.slice(1);
  if (d.length === 10) d = "91" + d;
  return d.length >= 11 && d.length <= 15 ? d : null;
}
function saveContact(name, phone) {
  const p = normalizePhone(phone);
  if (!name || !p) return;
  contacts = contacts.filter((c) => c.name.toLowerCase() !== name.toLowerCase());
  contacts.push({ name, phone: p });
  store.set("contacts", contacts);
}
function linkFor(type, phone, text) {
  const p = normalizePhone(phone);
  if (type === "whatsapp") return p ? `https://wa.me/${p}?text=${encodeURIComponent(text)}` : `https://wa.me/?text=${encodeURIComponent(text)}`;
  if (type === "sms") return `sms:${p ? "+" + p : ""}?body=${encodeURIComponent(text)}`;
  return p ? `tel:+${p}` : null;
}

// ------------------------------------------------------------------- render
function hideWelcome() { $("#welcome")?.remove(); }

function addRow(role, content, actions = []) {
  hideWelcome();
  const row = role === "user"
    ? h("div", { class: "row me" }, h("div", { class: "bubble" }, content))
    : h("div", { class: "row sherr" }, h("div", { class: "bubble" }, content));
  feed.append(row);
  if (actions.length) feed.append(h("div", { class: "cards" }, actions.map(renderAction).filter(Boolean)));
  scrollDown();
}

function renderAction(a) {
  switch (a.type) {
    case "whatsapp":
    case "sms": {
      const label = a.type === "whatsapp" ? "WhatsApp" : "SMS";
      let phone = a.phone;
      const box = h("textarea", { "aria-label": `${label} message` }); box.value = a.text || "";
      const send = h("button", { class: "btn go", type: "button" }, a.type === "whatsapp" ? "Send on WhatsApp" : "Send SMS");
      const status = h("span", { class: "note" });
      send.addEventListener("click", () => {
        openUrl(linkFor(a.type, phone, box.value));
        send.className = "btn done"; send.textContent = "✓ Opened " + label;
      });
      const pick = canPick() && !phone ? h("button", { class: "btn soft", type: "button", onclick: async () => {
        try {
          const [c] = await navigator.contacts.select(["name", "tel"], { multiple: false });
          if (c?.tel?.[0]) { phone = c.tel[0]; saveContact(a.to || c.name?.[0], phone); status.textContent = `To ${c.name?.[0] || phone}`; }
        } catch { /* cancelled */ }
      } }, "Pick contact") : null;
      return h("div", { class: "card" },
        h("div", { class: "kicker ask" }, "Needs your tap · " + label),
        h("h3", {}, a.to ? `To ${a.to}` : "Choose who in " + label),
        box, h("div", { class: "btns" }, send, pick), status,
        !phone ? h("div", { class: "note" }, a.type === "whatsapp" ? "No number saved, WhatsApp will ask you to pick the chat." : "Add the number in your SMS app.") : null);
    }
    case "call": {
      const btn = h("button", { class: "btn go", type: "button", onclick: () => { openUrl(a.url); btn.className = "btn done"; btn.textContent = "✓ Calling"; } }, `Call ${a.to || ""}`.trim());
      return h("div", { class: "card" }, h("div", { class: "kicker ask" }, "Needs your tap · Call"), h("h3", {}, a.to || "+" + a.phone), h("div", { class: "btns" }, btn));
    }
    case "trip":
      return tripCard(a);
    case "consent":
      return consentCard(a);
    case "task":
      return taskCard(a);
    case "links":
      return h("div", { class: "card" },
        h("div", { class: "kicker" }, "Ready"),
        h("h3", {}, a.title), a.detail ? h("div", { class: "sub" }, a.detail) : null,
        h("div", { class: "links" }, (a.links || []).map((l) => h("a", { href: l.url, target: "_blank", rel: "noopener" }, l.label))));
    case "reminder": {
      const on = pushOn();
      const upcoming = new Date(a.at) > new Date();
      const nudge = !on && pushOK && upcoming ? h("button", { class: "btn go", type: "button", onclick: async () => {
        nudge.disabled = true; nudge.textContent = "Turning on…";
        try { await enablePush(); nudge.className = "btn done"; nudge.textContent = "✓ I'll text you on time"; }
        catch (e) { nudge.disabled = false; nudge.textContent = "Text me when it's time"; note.textContent = pushError(e); }
      } }, "Text me when it's time") : null;
      const note = h("span", { class: "note" }, on && upcoming ? "I'll text you on time, even if the app is closed." : "");
      return h("div", { class: "card rem-card" },
        h("div", { class: "kicker" }, doodle("alarm"), "Reminder set"),
        h("div", { class: "rem-main" },
          h("div", { class: "rem-when" }, h("b", {}, clock(a.at)), h("small", {}, dayLabel(localDay(new Date(a.at))))),
          h("div", { class: "rem-what" }, h("h3", {}, a.text), h("small", {}, upcoming ? relTime(a.at) : "Done"))),
        h("div", { class: "btns" }, nudge,
          h("button", { class: "btn soft", type: "button", onclick: () => showTab("plans") }, "See in Plans"),
          a.calendarUrl ? h("a", { class: "btn soft", href: a.calendarUrl, target: "_blank", rel: "noopener" }, "Google Calendar") : null),
        note);
    }
    case "push_offer": {
      const yes = h("button", { class: "btn go", type: "button", onclick: async () => {
        yes.disabled = true; yes.textContent = "Turning on…"; store.set("pushAsked", true);
        try {
          brief = { ...brief, on: true }; store.set("brief", brief);
          await enablePush();
          yes.className = "btn done"; yes.textContent = "✓ Done, check your notifications"; no.remove();
        } catch (e) { brief = { ...brief, on: false }; store.set("brief", brief); yes.disabled = false; yes.textContent = "Yes, text me"; msg.textContent = pushError(e); }
      } }, "Yes, text me");
      const no = h("button", { class: "btn soft", type: "button", onclick: () => { store.set("pushAsked", true); card.remove(); } }, "Not now");
      const msg = h("span", { class: "note" }, iosNeedsInstall() ? "On iPhone, first add Sherr I to your Home Screen (Share → Add to Home Screen)." : "");
      const card = h("div", { class: "card" },
        h("div", { class: "kicker ask" }, "Needs your tap"),
        h("h3", {}, "Can I text you first?"),
        h("div", { class: "sub" }, "Reminders right on time, and a short good-morning brief at 8. Even when the app is closed."),
        h("div", { class: "btns" }, yes, no), msg);
      return card;
    }
    case "answer":
      return h("div", { class: "card" }, h("div", { class: "kicker" }, `${a.model} says`), h("div", { class: "answer" }, a.text));
    case "image":
      return h("div", { class: "card" }, h("div", { class: "kicker" }, "Image"),
        h("img", { class: "gen", src: a.src, alt: a.prompt || "Generated image" }),
        h("div", { class: "btns" }, h("a", { class: "btn soft", href: a.src, download: "sherr-i.png" }, "Save")));
    case "copy_open": {
      const btn = h("button", { class: "btn go", type: "button", onclick: async () => {
        try { await navigator.clipboard.writeText(a.text); } catch { /* still open */ }
        openUrl(a.url); btn.textContent = "✓ Copied, paste it in Higgsfield";
      } }, "Copy prompt & open Higgsfield");
      return h("div", { class: "card" }, h("div", { class: "kicker" }, a.title), h("div", { class: "prompt" }, a.text), h("div", { class: "btns" }, btn));
    }
    case "save_contact":
      return h("div", { class: "card" }, h("div", { class: "kicker" }, "Saved on this phone"), h("h3", {}, `${a.name} · +${a.phone}`));
    case "memory": {
      const undo = a.op === "forget" ? null : h("button", { class: "chip-btn", type: "button", onclick: () => {
        forget(a.text); chip.classList.add("off"); label.textContent = "Okay, forgot it"; undo.remove();
      } }, "Undo");
      const label = h("span", {}, a.op === "forget" ? `Forgot: ${a.text}` : `Remembered: ${a.text}`);
      const chip = h("div", { class: "mem-chip" }, h("i", { class: "dot", "aria-hidden": "true" }), label, undo,
        h("button", { class: "chip-btn", type: "button", onclick: () => openAbout() }, "See all"));
      return chip;
    }
    default:
      return null;
  }
}

// ------------------------------------------------------------------- memory
const norm = (t) => String(t).toLowerCase().replace(/[^\p{L}\p{N} ]/gu, " ").replace(/\s+/g, " ").trim();
function similar(a, b) {
  a = norm(a); b = norm(b);
  if (!a || !b) return false;
  if (a.includes(b) || b.includes(a)) return true;
  const A = new Set(a.split(" ")), B = new Set(b.split(" "));
  const both = [...A].filter((w) => B.has(w)).length;
  return both / Math.max(A.size, B.size) >= 0.6;
}
function remember(text) {
  text = String(text).trim().slice(0, 160);
  if (!text) return null;
  memory = memory.filter((m) => !similar(m.text, text)); // newest wording wins
  const m = { id: "m" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), text, at: new Date().toISOString() };
  memory.push(m);
  memory = memory.slice(-80);
  store.set("memory", memory); renderAbout();
  return m;
}
function forget(text) {
  const before = memory.length;
  memory = memory.filter((m) => !similar(m.text, text));
  store.set("memory", memory); renderAbout();
  return before - memory.length;
}

function applyActions(actions) {
  for (const a of actions) {
    if (a.type === "save_contact") saveContact(a.name, a.phone);
    if (a.type === "memory") a.op === "forget" ? forget(a.text) : remember(a.text);
    if (a.receipt) addReceipt(a.receipt);
    if (a.type === "reminder") addReminder(a.text, a.at);
    if (a.type === "task") saveTask(a);
  }
}

// ---------------------------------------------------------------- talking
async function send(text, opts = {}) {
  text = (text || "").trim();
  if (!text || busy) return null;
  if (!profile) return openOnboard();
  if (!$("#plans").hidden) showTab("chat");
  busy = true; $("#sendBtn").disabled = true;
  input.value = ""; autoGrow();
  history.push({ role: "user", content: text });
  addRow("user", text);
  const typing = h("div", { class: "row sherr" },
    h("div", { class: "bubble typing", "aria-label": "Sherr I is thinking" }, h("span"), h("span"), h("span")));
  feed.append(typing); scrollDown();

  try {
    const res = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json", ...(invite ? { "x-sherr-invite": invite } : {}) },
      body: JSON.stringify({
        messages: history.slice(-20).map(({ role, content }) => ({ role, content })),
        profile, powers, contacts, learn,
        memory: memory.map((m) => m.text),
        agentGrants: grants,
        ...(opts.voice ? { mode: "voice" } : {}),
      }),
    });
    const data = await res.json().catch(() => ({}));
    typing.remove();
    if (res.status === 401 && data.error === "invite_required") {
      history.pop(); store.set("history", history);
      inviteNeeded = true; openOnboard("That invite code didn't work. Check it and try again.");
      return;
    }
    const reply = data.reply || "Kuch gadbad ho gayi, phir try karo 🙏";
    const actions = Array.isArray(data.actions) ? data.actions : [];
    applyActions(actions);
    history.push({ role: "assistant", content: reply, actions });
    store.set("history", history.slice(-80));
    addRow("assistant", reply, actions);
    return { reply, actions };
  } catch {
    typing.remove();
    addRow("assistant", "Internet nahi mil raha. Connection check karke phir bhejo.");
    return { reply: "Internet nahi mil raha.", actions: [], failed: true };
  } finally {
    busy = false; $("#sendBtn").disabled = false;
  }
}

function autoGrow() { input.style.height = "auto"; input.style.height = Math.min(input.scrollHeight, 140) + "px"; }
input.addEventListener("input", autoGrow);
input.addEventListener("keydown", (e) => { if (e.key === "Enter" && !e.shiftKey && !matchMedia("(pointer:coarse)").matches) { e.preventDefault(); send(input.value); } });
$("#composer").addEventListener("submit", (e) => { e.preventDefault(); send(input.value); });

// ------------------------------------------------------------------- voice
// One tap: say one thing. Double-tap: a real conversation. Sherr answers out loud and keeps listening.
// In the Android app the phone's own mic and voice are used (window.SherrAndroid).
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
const Native = window.SherrAndroid || null;
const voiceLang = () => ({ Hindi: "hi-IN", Telugu: "te-IN", Tamil: "ta-IN" }[profile?.language] || "en-IN");
let nativeWait = null;
window.sherrNative = {
  heard: (t) => { const w = nativeWait; nativeWait = null; w?.resolve(String(t || "")); },
  partial: (t) => { if (talk.on) input.value = t; },
  failed: () => { const w = nativeWait; nativeWait = null; w?.resolve(""); },
  spoken: () => { const w = nativeWait; nativeWait = null; w?.resolve(); },
};
const voice = {
  ok: !!(Native || SR),
  listen() {
    if (Native) return new Promise((resolve) => { nativeWait = { resolve }; Native.listen(voiceLang()); });
    return new Promise((resolve) => {
      const rec = new SR();
      rec.lang = voiceLang(); rec.interimResults = true;
      let said = "";
      rec.onresult = (e) => { said = Array.from(e.results).map((r) => r[0].transcript).join(" "); input.value = said; autoGrow(); };
      rec.onend = () => resolve(said.trim());
      rec.onerror = () => {};
      voice.stop = () => { try { rec.abort(); } catch { /* ignore */ } resolve(""); };
      rec.start();
    });
  },
  speak(text) {
    const clean = String(text).replace(/https?:\/\/\S+/g, "").replace(/[*_#`>]/g, "").replace(/\p{Extended_Pictographic}/gu, "").replace(/₹/g, "rupees ").trim();
    if (!clean) return Promise.resolve();
    if (Native) return new Promise((resolve) => { nativeWait = { resolve }; Native.speak(clean, voiceLang()); });
    if (!("speechSynthesis" in window)) return Promise.resolve();
    return new Promise((resolve) => {
      const u = new SpeechSynthesisUtterance(clean);
      u.lang = voiceLang();
      const v = speechSynthesis.getVoices().find((x) => x.lang === u.lang) || speechSynthesis.getVoices().find((x) => x.lang.startsWith(u.lang.slice(0, 2)));
      if (v) u.voice = v;
      u.rate = 1.05;
      u.onend = u.onerror = () => resolve();
      speechSynthesis.cancel(); speechSynthesis.speak(u);
    });
  },
  stop() {},
  hush() { if (Native) { Native.stopSpeaking(); Native.stopListening(); } else if ("speechSynthesis" in window) speechSynthesis.cancel(); voice.stop(); nativeWait?.resolve(""); nativeWait = null; },
};

const talk = { on: false, misses: 0 };
const ENDS = new Set(["bas", "bus", "bye", "bye bye", "ok bye", "okay bye", "goodbye", "stop", "band karo", "bas karo", "thats all", "that's all", "thank you bye", "thanks bye", "chup"]);
const YES = /\b(haan|ha|han|yes|ok|okay|theek|thik|kar do|karo|sure|allow|hamesha|always|chalega)\b/i;
const ALWAYS = /\b(hamesha|always|har baar)\b/i;
const talkBar = h("div", { class: "talk-bar", hidden: true },
  h("i", { class: "dot", "aria-hidden": "true" }), h("span", { id: "talkState" }, "Listening…"),
  h("button", { type: "button", class: "chip-btn", onclick: () => stopTalk() }, "Stop"));
$("#composer").before(talkBar);
const setTalk = (state) => { $("#talkState").textContent = state; $("#micBtn").classList.toggle("live", state === "Listening…"); };

function stopTalk(msg) {
  talk.on = false; voice.hush();
  talkBar.hidden = true; $("#micBtn").classList.remove("live");
  if (msg) addRow("assistant", msg);
}
async function startTalk() {
  if (!voice.ok) { input.placeholder = "Voice needs Chrome on Android. Type instead."; input.focus(); return; }
  if (!profile) return openOnboard();
  if (!$("#plans").hidden) showTab("chat");
  talk.on = true; talk.misses = 0; talkBar.hidden = false;
  setTalk("Speaking…");
  await voice.speak(profile?.name ? `Haan ${profile.name}, bolo` : "Haan, bolo");
  while (talk.on) {
    setTalk("Listening…");
    const said = await voice.listen();
    input.value = ""; autoGrow();
    if (!talk.on) break;
    if (!said) { if (++talk.misses >= 2) { stopTalk("Main yahin hoon. Mic pe double-tap karke bulao."); break; } continue; }
    talk.misses = 0;
    if (ENDS.has(said.toLowerCase().replace(/[.!?,]/g, "").trim())) { setTalk("Speaking…"); await voice.speak("Okay, bye!"); stopTalk(); break; }
    setTalk("Thinking…");
    const r = await send(said, { voice: true });
    if (!talk.on || !r) break;
    setTalk("Speaking…");
    await voice.speak(r.reply);
    const consent = r.actions.find((a) => a.type === "consent");
    if (consent && talk.on) await consentByVoice(consent);
  }
}
// Same permission card, answered out loud.
async function consentByVoice(a) {
  const what = a.shares.map((x) => x.label.toLowerCase()).join(", ");
  await voice.speak(`${a.agentName} se poochun? Sirf ${what} share hoga, aapka naam aur number nahi. Haan ya na?`);
  setTalk("Listening…");
  const ans = await voice.listen();
  input.value = "";
  if (!talk.on) return;
  if (!YES.test(ans)) { setTalk("Speaking…"); await voice.speak("Theek hai, kuch share nahi kiya."); return; }
  setTalk("Thinking…");
  const result = await consentHandlers.get(a)?.(ALWAYS.test(ans));
  setTalk("Speaking…");
  const o = result?.options?.[0];
  await voice.speak(o
    ? `Sabse accha: ${o.out.airline}, ${o.price}, ${hhmm(o.out.dep)} baje. Saare options screen pe hain.`
    : `${a.agentName} se abhi jawab nahi mila. Apps ke links screen pe hain.`);
}

// One tap = one message. Two quick taps = conversation.
let micTimer = null;
$("#micBtn").addEventListener("click", () => {
  if (talk.on) { stopTalk(); return; }
  if (micTimer) { clearTimeout(micTimer); micTimer = null; startTalk(); return; }
  micTimer = setTimeout(async () => {
    micTimer = null;
    if (!voice.ok) { input.placeholder = "Voice needs Chrome on Android. Type instead."; input.focus(); return; }
    $("#micBtn").classList.add("live");
    const said = await voice.listen();
    $("#micBtn").classList.remove("live");
    if (said) send(said);
  }, 280);
});

// ------------------------------------------------------------------ powers
function renderPowers() {
  $("#powerCount").textContent = powers.length;
  const list = $("#powerList"); list.replaceChildren();
  for (const [group, items] of POWER_GROUPS) {
    list.append(h("div", { class: "group" }, h("h4", {}, group), items.map(([id, ico, name, desc]) => {
      const cb = h("input", { type: "checkbox", id: "p-" + id, "aria-label": name });
      cb.checked = powers.includes(id);
      cb.addEventListener("change", () => {
        powers = cb.checked ? [...new Set([...powers, id])] : powers.filter((p) => p !== id);
        store.set("powers", powers); $("#powerCount").textContent = powers.length;
      });
      return h("div", { class: "power" }, doodle(ico),
        h("div", { class: "txt" }, h("b", {}, name), h("small", {}, desc)),
        h("label", { class: "switch" }, cb, h("span")));
    })));
  }
}
const sheet = (id, open) => { $(id).hidden = !open; };
$("#powersBtn").addEventListener("click", () => sheet("#powers", true));
$("#powers").addEventListener("click", (e) => { if (e.target.id === "powers" || e.target.closest("[data-close]")) sheet("#powers", false); });
$("#editProfile").addEventListener("click", () => { sheet("#powers", false); openOnboard(); });
$("#clearChat").addEventListener("click", () => { history = []; store.set("history", []); location.reload(); });

// -------------------------------------------------------------- onboarding
function openOnboard(err) {
  $("#obName").value = profile?.name || "";
  $("#obLang").value = profile?.language || "Hinglish";
  $("#obInvite").value = invite || "";
  $("#inviteRow").hidden = !inviteNeeded;
  $("#obErr").hidden = !err; $("#obErr").textContent = err || "";
  sheet("#onboard", true);
  setTimeout(() => $("#obName").focus(), 50);
}
$("#obForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const name = $("#obName").value.trim();
  if (!name) { $("#obErr").hidden = false; $("#obErr").textContent = "Enter your name"; return; }
  profile = { name, language: $("#obLang").value };
  store.set("profile", profile);
  if (inviteNeeded) { invite = $("#obInvite").value.trim().toUpperCase(); store.set("invite", invite); }
  sheet("#onboard", false);
  greet();
  setTimeout(offerPush, 400);
});

// ------------------------------------------------------------------- start
const EXAMPLES = [
  ["cart", "Ghar ka saaman: doodh, ande, bread, tamatar"],
  ["car", "Airport ke liye cab chahiye"],
  ["bill", "Bijli ka bill bharna hai"],
  ["list", "Amma ke birthday ki planning karo"],
  ["chat", "Papa ko WhatsApp: 8 baje tak ghar aa jaunga"],
  ["train", "Kal Anantapur se Hyderabad ki train"],
  ["image", "Make an image of a white tiger in Hyderabad rain"],
  ["alarm", "Remind me to call Amma at 7 pm"],
];
function greet() {
  const tasks = $("#tasks");
  if (!tasks) return;
  const p = $("#welcome p");
  if (profile?.name) p.textContent = `Namaste ${profile.name}. Tell it what you need, like you'd text a friend. Or double-tap the mic and just talk.`;
  tasks.replaceChildren(...EXAMPLES.map(([icon, t]) => h("button", { class: "task", type: "button", onclick: () => send(t) }, doodle(icon), h("span", {}, t))));
}

// ------------------------------------------------------------------- theme
let theme = store.get("theme", "system");
const darkMQ = matchMedia("(prefers-color-scheme: dark)");
function applyTheme() {
  const root = document.documentElement;
  if (theme === "system") delete root.dataset.theme; else root.dataset.theme = theme;
  const dark = theme === "dark" || (theme === "system" && darkMQ.matches);
  root.dataset.resolved = dark ? "dark" : "light";
  $("#themeColor")?.setAttribute("content", dark ? "#0b0b0b" : "#ffffff");
  document.querySelectorAll("[data-theme-opt]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.themeOpt === theme)));
}
document.querySelectorAll("[data-theme-opt]").forEach((b) => b.addEventListener("click", () => { theme = b.dataset.themeOpt; store.set("theme", theme); applyTheme(); }));
darkMQ.addEventListener?.("change", applyTheme);
applyTheme();

function checkReminders() {
  let changed = false;
  for (const r of reminders) {
    if (!r.done && new Date(r.at) <= new Date()) {
      r.done = true; changed = true;
      if (r.pushed) continue; // the notification + chat message come from Sherr I's push
      addRow("assistant", "⏰ " + r.text);
      if ("Notification" in window && Notification.permission === "granted") {
        try { new Notification("Sherr I", { body: r.text, icon: "/icons/icon-192.png" }); } catch { /* ignore */ }
      }
      navigator.vibrate?.([200, 100, 200]);
    }
  }
  if (changed) { reminders = reminders.filter((r) => !r.done || Date.now() - new Date(r.at) < 7 * 864e5); store.set("reminders", reminders); renderPlans(); }
}


// ------------------------------------------------------------------ Plans
// Reminders and trips as a real system: one timeline you can see, change and tick off.
const pad = (n) => String(n).padStart(2, "0");
const localDay = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
function dayLabel(ymd) {
  if (!ymd) return "Pick a date";
  if (ymd === localDay(new Date())) return "Today";
  if (ymd === localDay(new Date(Date.now() + 864e5))) return "Tomorrow";
  const [y, m, d] = ymd.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" });
}
const clock = (iso) => new Date(iso).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" });
const hhmm = (local) => (local ? local.slice(11, 16) : "");
const durText = (m) => `${Math.floor(m / 60)}h${m % 60 ? ` ${m % 60}m` : ""}`;
function relTime(iso) {
  const m = Math.round((new Date(iso) - Date.now()) / 60000);
  if (m < 1) return "now";
  if (m < 60) return `in ${m} min`;
  const hr = Math.round(m / 60);
  if (hr < 24) return `in ${hr} hr${hr > 1 ? "s" : ""}`;
  const d = Math.round(hr / 24);
  return `in ${d} day${d > 1 ? "s" : ""}`;
}
const MODE = { flight: ["plane", "Flight"], train: ["train", "Train"], bus: ["bus", "Bus"], hotel: ["bed", "Stay"] };
const uid = (p) => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

// In the Android app, reminders ring as phone notifications (no web push inside the app).
function nativeRemind(r) {
  if (!window.SherrAndroid) return;
  try {
    window.SherrAndroid.cancelReminder(r.id);
    if (!r.done && new Date(r.at) > new Date()) { window.SherrAndroid.remind(r.id, r.text, Date.parse(r.at)); r.native = true; }
  } catch { /* older app */ }
}
function addReminder(text, at) {
  const r = { id: uid("r"), text, at, done: false };
  reminders.push(r);
  nativeRemind(r);
  store.set("reminders", reminders);
  if (pushOn()) pushApi({ op: "remind", sub: pushState.sub, id: r.id, text: r.text, at: r.at })
    .then(() => { r.pushed = true; store.set("reminders", reminders); renderPlans(); }).catch(() => {});
  renderPlans();
  return r;
}
// A scheduled text can't be recalled one by one, so after a change we move to a fresh line and re-send what's left.
let resyncTimer;
function resyncSoon() { clearTimeout(resyncTimer); resyncTimer = setTimeout(() => { if (pushOn()) rotatePush().catch(() => {}); }, 1200); }
function updateReminder(r, patch) {
  Object.assign(r, patch);
  if (patch.at) r.done = false;
  nativeRemind(r);
  store.set("reminders", reminders); renderPlans();
  if (r.pushed) resyncSoon();
}
function deleteReminder(r) {
  try { window.SherrAndroid?.cancelReminder(r.id); } catch { /* ignore */ }
  reminders = reminders.filter((x) => x !== r);
  store.set("reminders", reminders); renderPlans();
  if (r.pushed) resyncSoon();
}

// ---- trips
const tripKey = (a, o) => [a.mode, a.from, a.to, a.date, o?.id || ""].join("|").toLowerCase();
function tripStart(t) {
  if (t.option?.out?.dep) return new Date(t.option.out.dep + "+05:30");
  if (t.date) return new Date(t.date + "T09:00:00");
  return new Date(8.64e15);
}
const tripOver = (t) => (t.returnDate || t.date) && (t.returnDate || t.date) < localDay(new Date());
function saveTrip(a, o) {
  const key = tripKey(a, o);
  if (trips.some((t) => t.key === key)) return;
  trips.push({ id: uid("t"), key, mode: a.mode, from: a.from || null, to: a.to, date: a.date, returnDate: a.returnDate || null,
    adults: a.adults || 1, option: o || null, links: o ? [{ label: a.source || "Book", url: o.bookUrl }, ...(a.links || [])] : a.links || [], status: "planned", source: a.source || null });
  store.set("trips", trips); renderPlans();
}
function tripMeta(a) {
  if (a.mode === "hotel") return `${dayLabel(a.date)} → ${dayLabel(a.returnDate)} · ${a.adults || 2} guests`;
  return [dayLabel(a.date), a.returnDate && `back ${dayLabel(a.returnDate)}`, (a.adults || 1) > 1 && `${a.adults} travellers`].filter(Boolean).join(" · ");
}
function saveBtn(a, o) {
  const saved = () => trips.some((t) => t.key === tripKey(a, o));
  const b = h("button", { class: saved() ? "btn done" : "btn soft", type: "button", onclick: () => {
    saveTrip(a, o); b.className = "btn done"; b.textContent = "✓ In Plans";
  } }, saved() ? "✓ In Plans" : "Save to Plans");
  return b;
}
function legLine(l, label) {
  const plus = l.arr && l.dep && l.arr.slice(0, 10) > l.dep.slice(0, 10) ? h("sup", {}, "+1") : null;
  return h("div", { class: "leg" },
    label ? h("small", { class: "leg-label" }, label) : null,
    h("div", { class: "leg-times" },
      h("div", { class: "pt" }, h("b", {}, hhmm(l.dep)), h("small", {}, l.from || "")),
      h("div", { class: "line" }, h("small", {}, durText(l.mins)), h("i"),
        h("small", {}, l.stops ? `${l.stops} stop${l.stops > 1 ? "s" : ""}${l.via?.length ? " · " + l.via.join(", ") : ""}` : "Non-stop")),
      h("div", { class: "pt end" }, h("b", {}, hhmm(l.arr), plus), h("small", {}, l.to || ""))));
}
function fareRow(a, o) {
  return h("div", { class: "fare" },
    h("div", { class: "fare-top" },
      h("span", { class: "air" }, o.out.airline),
      o.tag ? h("span", { class: "tag" }, o.tag) : null,
      h("b", { class: "price" }, o.price)),
    legLine(o.out, o.back ? "Going" : null),
    o.back ? legLine(o.back, "Return") : null,
    o.bags ? h("small", { class: "bags" }, `${o.bags.cabin} cabin bag${o.bags.checked ? ` · ${o.bags.checked} checked` : ""} included`) : null,
    h("div", { class: "btns" }, h("a", { class: "btn go", href: o.bookUrl, target: "_blank", rel: "noopener" }, "Book"), saveBtn(a, o)));
}
function tripCard(a) {
  const [ico, label] = MODE[a.mode] || MODE.flight;
  const live = (a.options || []).length > 0;
  return h("div", { class: "card trip" },
    h("div", { class: "kicker" }, live ? h("i", { class: "live", "aria-hidden": "true" }) : null, live ? `Live from ${a.source}` : label),
    h("div", { class: "trip-head" }, doodle(ico),
      h("div", {}, h("b", {}, a.from ? `${a.from} → ${a.to}` : a.to), h("small", {}, tripMeta(a)))),
    live ? h("div", { class: "fares" }, a.options.map((o) => fareRow(a, o))) : null,
    !live ? h("div", { class: "btns" }, saveBtn(a, null)) : null,
    h("div", { class: "app-chips" }, h("small", {}, live ? "Also check" : "Seats and prices on"),
      (a.links || []).map((l) => h("a", { class: "chip", href: l.url, target: "_blank", rel: "noopener" }, l.label))),
    live ? h("span", { class: "note" }, "Prices can change. You book and pay on the site.") : null,
    a.receipt ? sharedLine(a.receipt) : null);
}

// ---- the Plans view
function remRow(r) {
  const past = r.done || new Date(r.at) <= new Date();
  const edit = h("div", { class: "row-edit", hidden: true });
  const toggleEdit = () => {
    if (!edit.hidden) { edit.hidden = true; return; }
    const d = new Date(r.at); const val = `${localDay(d)}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
    const inp = h("input", { type: "datetime-local", value: val, class: "mini", "aria-label": "New time" });
    edit.replaceChildren(inp, h("button", { class: "btn go sm", type: "button", onclick: () => {
      if (!inp.value) return;
      const at = new Date(inp.value);
      if (at <= new Date()) { inp.setCustomValidity("Pick a time in the future"); inp.reportValidity(); return; }
      updateReminder(r, { at: at.toISOString() });
    } }, "Save"));
    edit.hidden = false;
  };
  return h("div", { class: "plan-row" + (past ? " past" : "") },
    h("div", { class: "when" }, h("b", {}, clock(r.at))),
    h("div", { class: "what" },
      h("b", {}, r.text),
      h("small", {}, past ? "Done" : relTime(r.at) + (r.pushed ? " · I'll text you" : "")),
      h("div", { class: "row-acts" },
        past
          ? h("button", { type: "button", onclick: () => addReminder(r.text, new Date(Date.now() + 10 * 60000).toISOString()) }, "Again in 10 min")
          : h("button", { type: "button", onclick: () => updateReminder(r, { done: true }) }, "Done"),
        !past ? h("button", { type: "button", onclick: toggleEdit }, "Change time") : null,
        h("button", { type: "button", class: "del", onclick: () => deleteReminder(r) }, "Delete")),
      edit));
}
function ticket(t) {
  const [ico, label] = MODE[t.mode] || MODE.flight;
  const o = t.option;
  const remindAt = o?.out?.dep ? new Date(new Date(o.out.dep + "+05:30").getTime() - 3 * 3600e3)
    : t.date ? new Date(t.date + "T08:00:00") : null;
  const status = h("span", { class: "status" + (t.status === "booked" ? " ok" : "") }, t.status === "booked" ? "Booked" : "Planned");
  return h("div", { class: "ticket" },
    h("div", { class: "ticket-top" }, doodle(ico), h("small", {}, label + (o ? " · " + o.out.airline : "")), status),
    h("div", { class: "ticket-route" + (o ? "" : " cities") },
      t.from ? h("div", {}, h("b", {}, o?.out?.from || t.from), o ? h("small", {}, t.from) : null) : null,
      t.from ? h("span", { class: "arrow", "aria-hidden": "true" }, "→") : null,
      h("div", { class: t.from ? "end" : "" }, h("b", {}, o?.out?.to || t.to), o ? h("small", {}, t.to) : null)),
    h("div", { class: "ticket-meta" },
      h("span", {}, tripMeta(t)),
      o ? h("span", {}, `${hhmm(o.out.dep)} → ${hhmm(o.out.arr)}`) : null,
      o ? h("b", {}, o.price) : null),
    h("div", { class: "row-acts" },
      t.links?.[0] ? h("a", { href: t.links[0].url, target: "_blank", rel: "noopener" }, t.status === "booked" ? "Open" : "Book") : null,
      h("button", { type: "button", onclick: () => { t.status = t.status === "booked" ? "planned" : "booked"; store.set("trips", trips); renderPlans(); } },
        t.status === "booked" ? "Not booked yet" : "I booked it"),
      remindAt && remindAt > new Date() ? h("button", { type: "button", onclick: (e) => {
        addReminder(t.mode === "flight" ? `Leave for the airport: ${t.from} → ${t.to}` : `${label} today: ${t.from ? t.from + " → " : ""}${t.to}`, remindAt.toISOString());
        e.target.textContent = "✓ Reminder set"; e.target.disabled = true;
      } }, o ? "Remind me 3h before" : "Remind me that morning") : null,
      h("button", { type: "button", class: "del", onclick: () => { trips = trips.filter((x) => x !== t); store.set("trips", trips); renderPlans(); } }, "Remove")));
}
function renderPlans() {
  const box = $("#plans"); if (!box) return;
  const now = Date.now();
  const upcomingRems = reminders.filter((r) => !r.done && new Date(r.at) > now - 60000);
  const upcomingTrips = trips.filter((t) => !tripOver(t));
  const items = [
    ...upcomingRems.map((r) => ({ t: new Date(r.at), day: localDay(new Date(r.at)), el: () => remRow(r) })),
    ...upcomingTrips.map((t) => ({ t: tripStart(t), day: t.date || "", el: () => ticket(t) })),
  ].sort((a, b) => a.t - b.t);
  const openTasks = tasks.filter((t) => progress(t)[0] < progress(t)[1]);
  const count = items.length + openTasks.length;
  $("#plansCount").textContent = count ? String(count) : "";
  const todayN = items.filter((i) => i.day === localDay(new Date())).length;
  const head = h("div", { class: "plans-head" },
    h("small", {}, new Date().toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" })),
    h("h1", {}, count ? (todayN ? `${todayN} thing${todayN > 1 ? "s" : ""} today` : "All clear today") : "Nothing planned yet"),
    h("p", { class: "muted" }, count ? [openTasks.length && `${openTasks.length} task${openTasks.length === 1 ? "" : "s"} in progress`, `${upcomingRems.length} reminder${upcomingRems.length === 1 ? "" : "s"}`, upcomingTrips.length && `${upcomingTrips.length} trip${upcomingTrips.length === 1 ? "" : "s"}`].filter(Boolean).join(" · ") : "Ask Sherr I and it lands here."));
  const groups = [];
  let cur;
  for (const it of items) {
    if (!cur || cur.day !== it.day) { cur = { day: it.day, rows: [] }; groups.push(cur); }
    cur.rows.push(it.el());
  }
  const body = groups.map((g) => h("section", { class: "plan-day" }, h("h4", {}, g.day ? dayLabel(g.day) : "No date yet"), g.rows));
  const empty = !count ? h("div", { class: "plans-empty" },
    [["cart", "Ghar ka saaman: doodh, ande, bread"], ["alarm", "Remind me to pay rent on the 5th at 10am"], ["list", "Plan a 3-day Goa trip"], ["car", "Cab to the railway station"]].map(([ic, q]) =>
      h("button", { class: "try", type: "button", onclick: () => { showTab("chat"); send(q); } }, doodle(ic), h("span", {}, q)))) : null;
  const done = [...reminders.filter((r) => r.done || new Date(r.at) <= now - 60000)].sort((a, b) => new Date(b.at) - new Date(a.at));
  const past = trips.filter(tripOver);
  const history = done.length || past.length ? h("details", { class: "plan-done" },
    h("summary", {}, `Done · ${done.length + past.length}`), done.map(remRow), past.map(ticket)) : null;
  const doing = openTasks.length ? h("section", { class: "plan-day" }, h("h4", {}, "In progress"), openTasks.map(taskMini)) : null;
  const doneTasks = tasks.filter((t) => progress(t)[0] === progress(t)[1]);
  const finished = doneTasks.length ? h("details", { class: "plan-done" }, h("summary", {}, `Finished tasks · ${doneTasks.length}`), doneTasks.slice(0, 20).map(taskMini)) : null;
  box.replaceChildren(...[head, doing, ...body, empty, history, finished].filter(Boolean));
}

// ---- tabs
function showTab(tab) {
  const plans = tab === "plans";
  $("#plans").hidden = !plans; feed.hidden = plans;
  document.querySelectorAll("[data-tab]").forEach((b) => b.setAttribute("aria-selected", String(b.dataset.tab === tab)));
  if (plans) renderPlans(); else scrollDown();
  store.set("tab", tab);
}
document.querySelectorAll("[data-tab]").forEach((b) => b.addEventListener("click", () => showTab(b.dataset.tab)));

// ------------------------------------------------------------- life tasks
// Every everyday job becomes a task: what's needed, the right apps, and a check-in later.
function saveTask(a) {
  if (tasks.some((t) => t.id === a.id)) return;
  tasks = [structuredClone(a), ...tasks].slice(0, 100);
  store.set("tasks", tasks);
  if (a.followUp?.inMin) addReminder(a.followUp.text, new Date(Date.now() + a.followUp.inMin * 60000).toISOString());
  for (const st of a.steps || []) if (st.when && new Date(st.when) > new Date()) addReminder(`${a.title}: ${st.title}`, st.when);
  renderPlans();
}
const taskOf = (id) => tasks.find((t) => t.id === id);
const progress = (t) => [(t.steps || []).filter((x) => x.done).length, (t.steps || []).length];
function setStep(a, stepId, done) {
  for (const t of [a, taskOf(a.id)].filter(Boolean)) { const st = t.steps.find((x) => x.id === stepId); if (st) st.done = done; }
  store.set("tasks", tasks); store.set("history", history.slice(-80));
  renderPlans();
}
function stepRow(a, st, onChange) {
  const cb = h("input", { type: "checkbox", "aria-label": st.title });
  cb.checked = !!st.done;
  cb.addEventListener("change", () => { setStep(a, st.id, cb.checked); onChange?.(); });
  const links = st.links || [];
  return h("div", { class: "step" + (st.done ? " done" : "") },
    h("label", { class: "tick" }, cb, h("span")),
    h("div", { class: "step-body" },
      h("span", {}, st.title, st.when ? h("small", {}, ` · ${dayLabel(localDay(new Date(st.when)))} ${clock(st.when)}`) : null),
      links.length && !st.done ? h("div", { class: "app-chips" },
        links.map((l, i) => h("a", { class: i === 0 ? "btn go sm" : "chip", href: l.url, target: "_blank", rel: "noopener" }, i === 0 ? `Open ${l.label}` : l.label))) : null));
}
function taskCard(a) {
  const card = h("div", { class: "card task-card" });
  const draw = () => {
    const live = taskOf(a.id) || a;
    const [d, n] = progress(live);
    const copy = live.items?.length ? h("button", { class: "chip-btn", type: "button", onclick: async (e) => {
      try { await navigator.clipboard.writeText(live.items.join("\n")); e.target.textContent = "Copied ✓"; } catch { e.target.textContent = "Couldn't copy"; }
    } }, "Copy list") : null;
    card.replaceChildren(...[
      h("div", { class: "kicker" }, doodle(live.icon || "list"), live.label || "Task"),
      h("h3", {}, live.title),
      live.sub ? h("small", { class: "muted" }, live.sub) : null,
      live.items?.length ? h("div", { class: "items" }, live.items.map((x) => h("span", {}, x)), copy) : null,
      h("div", { class: "steps" }, live.steps.map((st) => stepRow(live, st, draw))),
      h("div", { class: "task-foot" },
        h("div", { class: "bar" }, h("i", { style: `width:${n ? Math.round((d / n) * 100) : 0}%` })),
        h("small", {}, d === n ? "All done ✓" : `${d} of ${n} done · in Plans${live.followUp ? " · I'll check in later" : ""}`)),
    ].filter(Boolean));
  };
  draw();
  return card;
}
function taskMini(t) {
  const [d, n] = progress(t);
  const next = t.steps.find((x) => !x.done);
  const link = next?.links?.[0];
  return h("div", { class: "task-mini" },
    h("div", { class: "tm-top" }, doodle(t.icon || "list"), h("b", {}, t.title), h("small", {}, `${d}/${n}`)),
    h("div", { class: "bar" }, h("i", { style: `width:${n ? Math.round((d / n) * 100) : 0}%` })),
    next ? h("small", { class: "muted" }, `Next: ${next.title}`) : null,
    h("div", { class: "row-acts" },
      link ? h("a", { href: link.url, target: "_blank", rel: "noopener" }, `Open ${link.label}`) : null,
      next ? h("button", { type: "button", onclick: () => setStep(t, next.id, true) }, "Mark next done") : null,
      h("button", { type: "button", onclick: () => { t.steps.forEach((x) => { x.done = true; }); store.set("tasks", tasks); renderPlans(); } }, "All done"),
      h("button", { type: "button", class: "del", onclick: () => { tasks = tasks.filter((x) => x !== t); store.set("tasks", tasks); renderPlans(); } }, "Remove")));
}

// ------------------------------------------------- talking to other agents
// Before Sherr talks to another company's agent, you see exactly what goes out and say yes.
// "2026-12-20, back 2026-12-24" → "Sun, 20 Dec, back Thu, 24 Dec"
const nice = (v) => String(v).replace(/\d{4}-\d{2}-\d{2}/g, (d) => dayLabel(d));
function addReceipt(r) {
  receipts = [r, ...receipts].slice(0, 100);
  store.set("receipts", receipts);
  renderAgents();
}
function sharedLine(r) {
  return h("div", { class: "receipt" },
    h("i", { class: "lock", "aria-hidden": "true" }),
    h("span", {}, `Shared with ${r.agentName}: ${r.shared.map((x) => x.label.toLowerCase()).join(", ")}. Not shared: ${r.withheld.join(", ")}.`));
}
const consentHandlers = new WeakMap();
function consentCard(a) {
  const card = h("div", { class: "card consent" });
  const draw = () => {
    if (a.declined) {
      card.replaceChildren(
        h("div", { class: "kicker" }, "Nothing shared"),
        h("h3", {}, `Okay, I didn't contact ${a.agentName}.`),
        h("div", { class: "app-chips" }, h("small", {}, "Check yourself on"),
          (a.links || []).map((l) => h("a", { class: "chip", href: l.url, target: "_blank", rel: "noopener" }, l.label))));
      return;
    }
    const msg = h("span", { class: "note" });
    const go = async (always) => {
      btns.querySelectorAll("button").forEach((b) => { b.disabled = true; });
      once.textContent = `Asking ${a.agentName}…`;
      if (always) { grants = { ...grants, [a.agent]: "always" }; store.set("grants", grants); renderAgents(); }
      try {
        const r = await fetch("/api/agent", { method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ agent: a.agent, tool: a.call.tool, args: a.call.args }) });
        const j = await r.json();
        if (!r.ok || !j.action) throw new Error(j.error || "failed");
        if (j.action.receipt) addReceipt(j.action.receipt);
        // This card becomes the answer, in the chat and in history.
        for (const k of Object.keys(a)) delete a[k];
        Object.assign(a, j.action);
        store.set("history", history.slice(-80));
        card.replaceWith(renderAction(a));
        return a;
      } catch {
        btns.querySelectorAll("button").forEach((b) => { b.disabled = false; });
        once.textContent = "Allow once";
        msg.textContent = `Couldn't reach ${a.agentName} right now. Try again, or use the apps below.`;
        return null;
      }
    };
    consentHandlers.set(a, go);
    const once = h("button", { class: "btn go", type: "button", onclick: () => go(false) }, "Allow once");
    const btns = h("div", { class: "btns" }, once,
      h("button", { class: "btn soft", type: "button", onclick: () => go(true) }, `Always allow ${a.agentName}`),
      h("button", { class: "btn soft", type: "button", onclick: () => { a.declined = true; store.set("history", history.slice(-80)); draw(); } }, "No"));
    card.replaceChildren(
      h("div", { class: "kicker ask" }, "Needs your OK"),
      h("h3", {}, `Ask ${a.agentName}'s agent for ${a.does}?`),
      h("div", { class: "share-box" },
        h("small", {}, "Sherr will share only"),
        a.shares.map((x) => h("div", { class: "share-row" }, h("span", {}, x.label), h("b", {}, nice(x.value))))),
      h("small", { class: "withheld" }, `Won't share: ${a.withheld.join(", ")}.`),
      btns, msg,
      a.links?.length ? h("div", { class: "app-chips" }, h("small", {}, "Or check yourself"),
        a.links.map((l) => h("a", { class: "chip", href: l.url, target: "_blank", rel: "noopener" }, l.label))) : null);
  };
  draw();
  return card;
}

// Powers → Agents: who Sherr may talk to, and a record of every share.
const AGENTS = [
  { id: "kiwi", name: "Kiwi.com", does: "Live flight prices", live: true },
  { id: "swiggy", name: "Swiggy", does: "Food and groceries", live: false },
  { id: "zomato", name: "Zomato", does: "Food ordering", live: false },
  { id: "makemytrip", name: "MakeMyTrip", does: "Flights, hotels, trains", live: false },
];
function renderAgents() {
  const box = $("#agentsBox"); if (!box) return;
  const rows = AGENTS.map((ag) => {
    if (!ag.live) return h("div", { class: "power off" }, h("div", { class: "txt" }, h("b", {}, ag.name), h("small", {}, `${ag.does} · coming soon`)));
    const cb = h("input", { type: "checkbox", "aria-label": `Always allow ${ag.name}` });
    cb.checked = grants[ag.id] === "always";
    cb.addEventListener("change", () => {
      grants = { ...grants }; if (cb.checked) grants[ag.id] = "always"; else delete grants[ag.id];
      store.set("grants", grants); renderAgents();
    });
    const n = receipts.filter((r) => r.agent === ag.id).length;
    return h("div", { class: "power" },
      h("div", { class: "txt" }, h("b", {}, ag.name),
        h("small", {}, `${ag.does} · ${cb.checked ? "allowed without asking" : "asks you every time"}${n ? ` · shared ${n}×` : ""}`)),
      h("label", { class: "switch" }, cb, h("span")));
  });
  const log = receipts.length ? h("details", { class: "receipts" },
    h("summary", {}, `What Sherr shared · ${receipts.length}`),
    receipts.slice(0, 20).map((r) => h("div", { class: "receipt-row" },
      h("small", {}, `${new Date(r.at).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })} · ${r.agentName}`),
      h("span", {}, r.shared.map((x) => `${x.label}: ${nice(x.value)}`).join(" · "))))) : null;
  box.replaceChildren(h("h4", {}, "Agents Sherr talks to"),
    h("small", { class: "note" }, "Sherr asks before sharing anything, and only shares what the task needs."), ...rows, ...(log ? [log] : []));
}

// ------------------------------------------------------------- About you
// Everything Sherr I knows about you, in one place you can read, fix and wipe.
function openAbout() { sheet("#powers", false); renderAbout(); sheet("#about", true); }
function renderAbout() {
  const list = $("#memList"); if (!list) return;
  $("#aboutCount") && ($("#aboutCount").textContent = memory.length ? `${memory.length} thing${memory.length > 1 ? "s" : ""}` : "Nothing yet");
  $("#aboutBasics").replaceChildren(
    h("div", { class: "basic" }, h("small", {}, "Name"), h("b", {}, profile?.name || "—")),
    h("div", { class: "basic" }, h("small", {}, "Talks in"), h("b", {}, profile?.language || "—")),
    h("div", { class: "basic" }, h("small", {}, "Contacts"), h("b", {}, String(contacts.length))));
  list.replaceChildren(...(memory.length ? [...memory].reverse().map((m) => h("div", { class: "mem" },
    h("span", {}, m.text),
    h("button", { class: "icon-btn sm", type: "button", "aria-label": `Forget: ${m.text}`, onclick: () => { forget(m.text); } }, "✕")))
    : [h("p", { class: "muted empty" }, "Nothing yet. Just talk normally, or teach me here: \"I'm vegetarian\", \"Amma's birthday is 12 March\", \"I work in Hyderabad\".")]));
  const cb = $("#learnToggle"); if (cb) cb.checked = learn;
}
$("#aboutRow")?.addEventListener("click", openAbout);
$("#about")?.addEventListener("click", (e) => { if (e.target.id === "about" || e.target.closest("[data-close]")) sheet("#about", false); });
$("#memForm")?.addEventListener("submit", (e) => {
  e.preventDefault();
  const v = $("#memInput").value.trim();
  if (!v) return;
  if (/\b(password|passcode|otp|cvv|aadhaa?r)\b|\b\d{4}[ -]?\d{4}[ -]?\d{4}\b/i.test(v)) { $("#memNote").textContent = "I don't keep passwords, OTPs or ID/card numbers. Keep those safe with you."; return; }
  remember(v); $("#memInput").value = ""; $("#memNote").textContent = "";
});
$("#learnToggle")?.addEventListener("change", (e) => { learn = e.target.checked; store.set("learn", learn); });
$("#forgetAll")?.addEventListener("click", () => {
  if (!memory.length) return;
  if (!confirm("Forget everything Sherr I knows about you?")) return;
  memory = []; store.set("memory", memory); renderAbout();
});

// ------------------------------------------------------- Sherr I texts you
// Like a person would: reminders on time and a morning brief, as real notifications, app open or not.
const pushOK = "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
const iosNeedsInstall = () => /iphone|ipad|ipod/i.test(navigator.userAgent) && !(matchMedia("(display-mode: standalone)").matches || navigator.standalone);
let pushState = store.get("push", null); // { sub, key }
let brief = store.get("brief", { on: false, time: "08:00", city: "" });
const pushOn = () => !!(pushOK && pushState?.sub && Notification.permission === "granted");

function keyBytes(b64) {
  const s = b64.replace(/-/g, "+").replace(/_/g, "/");
  const raw = atob(s + "=".repeat((4 - (s.length % 4)) % 4));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
}
async function pushApi(body) {
  const r = await fetch("/api/push", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || "push_failed");
  return j;
}
function pushError(e) {
  const m = String(e?.message || e);
  if (m === "denied") return "Notifications are blocked. Allow them for this site in your browser settings, then try again.";
  if (m === "unsupported") return iosNeedsInstall() ? "On iPhone, add Sherr I to your Home Screen first (Share → Add to Home Screen)." : "This browser can't receive notifications. Try Chrome.";
  if (m === "push_not_configured") return "Notifications aren't set up on the server yet.";
  return "Couldn't turn it on. Check your internet and try again.";
}
async function subscribe(fresh = false) {
  const reg = await navigator.serviceWorker.ready;
  const { publicKey } = await fetch("/api/push").then((r) => r.json());
  if (!publicKey) throw new Error("push_not_configured");
  let sub = await reg.pushManager.getSubscription();
  if (sub && (fresh || pushState?.key !== publicKey)) { await sub.unsubscribe().catch(() => {}); sub = null; }
  if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(publicKey) });
  pushState = { sub: sub.toJSON(), key: publicKey };
  store.set("push", pushState);
  return pushState.sub;
}
async function startBrief(sub) {
  const res = await pushApi({ op: "brief", sub, id: "b" + Date.now().toString(36), time: brief.time, tzOffset: -new Date().getTimezoneOffset(),
    city: brief.city, name: profile?.name, language: profile?.language });
  if (res.city) brief.city = res.city;
  store.set("brief", brief);
  return res;
}
// Re-register everything pending on the current subscription (after turning on, or after it changed).
async function resync(sub) {
  for (const r of reminders) {
    if (r.done || new Date(r.at) <= new Date()) continue;
    if (!r.id) r.id = "r" + Math.random().toString(36).slice(2, 10);
    try { await pushApi({ op: "remind", sub, id: r.id, text: r.text, at: r.at }); r.pushed = true; } catch { /* keeps local ring */ }
  }
  store.set("reminders", reminders);
  if (brief.on) await startBrief(sub);
}
async function enablePush() {
  if (!pushOK) throw new Error("unsupported");
  const perm = await Notification.requestPermission();
  if (perm !== "granted") throw new Error("denied");
  const sub = await subscribe(true); // fresh, so no old schedule can double up
  await pushApi({ op: "hello", sub, name: profile?.name });
  await resync(sub);
  renderTexts();
}
// Turning something off = a fresh subscription. Old scheduled texts then bounce and stop by themselves.
async function rotatePush() {
  const sub = await subscribe(true);
  await resync(sub);
}
async function disablePush() {
  const reg = await navigator.serviceWorker.ready;
  await (await reg.pushManager.getSubscription())?.unsubscribe().catch(() => {});
  pushState = null; store.set("push", null);
  for (const r of reminders) r.pushed = false;
  store.set("reminders", reminders);
}

function renderTexts() {
  const box = $("#textsYou"); if (!box) return;
  if (window.SherrAndroid) {
    const on = (() => { try { return window.SherrAndroid.voiceControlOn(); } catch { return false; } })();
    box.replaceChildren(h("h4", {}, "On this phone"),
      h("div", { class: "power" }, doodle("alarm"), h("div", { class: "txt" }, h("b", {}, "Reminders ring here"), h("small", {}, "As phone notifications, even when Sherr I is closed."))),
      h("div", { class: "power" }, doodle("chat"), h("div", { class: "txt" }, h("b", {}, "Voice control"),
        h("small", {}, on ? "On. Tap the Sherr bubble on any app; double-tap to talk." : "Scroll, tap and open apps by voice, from any screen.")),
        h("button", { class: "btn soft sm", type: "button", onclick: () => window.SherrAndroid.openSetup() }, on ? "Settings" : "Turn on")));
    return;
  }
  const status = h("small", { class: "note" });
  const mkSwitch = (checked, label, onchange) => {
    const cb = h("input", { type: "checkbox", "aria-label": label }); cb.checked = checked;
    cb.addEventListener("change", async () => {
      cb.disabled = true; status.textContent = "";
      try { await onchange(cb.checked); } catch (e) { cb.checked = !cb.checked; status.textContent = pushError(e); }
      cb.disabled = false; renderTexts();
    });
    return h("label", { class: "switch" }, cb, h("span"));
  };
  const on = pushOn();
  const notif = h("div", { class: "power" }, doodle("chat"),
    h("div", { class: "txt" }, h("b", {}, "Texts you first"), h("small", {}, "Reminders right on time, even when the app is closed.")),
    pushOK ? mkSwitch(on, "Texts you first", async (v) => { if (v) await enablePush(); else { brief = { ...brief, on: false }; store.set("brief", brief); await disablePush(); } }) : null);
  const time = h("input", { type: "time", value: brief.time, "aria-label": "Brief time", class: "mini" });
  const city = h("input", { type: "text", value: brief.city || "", placeholder: "Your city, for weather", "aria-label": "City", class: "mini wide" });
  const saveBrief = async () => {
    const t = time.value || "08:00", c = city.value.trim();
    if (t === brief.time && c === (brief.city || "")) return;
    brief = { ...brief, time: t, city: c }; store.set("brief", brief);
    if (brief.on && pushOn()) { status.textContent = "Saving…"; try { await rotatePush(); status.textContent = `✓ Next brief at ${t}${brief.city ? " · " + brief.city : ""}`; } catch (e) { status.textContent = pushError(e); } }
  };
  time.addEventListener("change", saveBrief); city.addEventListener("change", saveBrief);
  const briefRow = h("div", { class: "power" }, doodle("spark"),
    h("div", { class: "txt" }, h("b", {}, "Morning brief"), h("small", {}, "Day, weather and a nudge to plan, every morning."),
      brief.on ? h("div", { class: "mini-row" }, time, city) : null),
    pushOK ? mkSwitch(brief.on && on, "Morning brief", async (v) => {
      brief = { ...brief, on: v }; store.set("brief", brief);
      if (v) { if (!pushOn()) await enablePush(); else await startBrief(pushState.sub); }
      else if (pushOn()) await rotatePush();
    }) : null);
  const hint = !pushOK || iosNeedsInstall() ? h("small", { class: "note" }, pushError(new Error("unsupported")))
    : Notification.permission === "denied" ? h("small", { class: "note" }, pushError(new Error("denied"))) : null;
  box.replaceChildren(h("h4", {}, "Sherr I texts you"), notif, briefRow, hint, status);
}

// Texts that arrived while the app was closed show up in the chat, like messages from a person.
let readingInbox = false;
async function readInbox() {
  if (readingInbox || !("caches" in window)) return;
  readingInbox = true;
  try {
    const c = await caches.open("sherr-inbox");
    const keys = (await c.keys()).sort((a, b) => a.url.localeCompare(b.url));
    let added = false;
    for (const req of keys) {
      const m = await (await c.match(req))?.json().catch(() => null);
      await c.delete(req);
      if (!m) continue;
      if (m.type === "resubscribe") { if (pushState) rotatePush().catch(() => {}); continue; }
      if (m.type === "hello" || !m.text) continue;
      const text = m.type === "remind" ? "⏰ " + m.text : m.text;
      const last = history[history.length - 1];
      if (last?.role === "assistant" && last.content === text) continue; // same text delivered twice
      if (m.type === "remind") reminders.forEach((r) => { if (r.id === m.id) r.done = true; });
      history.push({ role: "assistant", content: text });
      addRow("assistant", text);
      added = true;
    }
    if (added) { store.set("history", history.slice(-80)); store.set("reminders", reminders); }
  } catch { /* inbox is best-effort */ } finally { readingInbox = false; }
}
navigator.serviceWorker?.addEventListener("message", (e) => { if (e.data?.sherr === "inbox") readInbox(); });
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") readInbox(); });

// Keep the subscription healthy: if the server key changed, quietly move everything to a new one.
async function checkPush() {
  if (!pushOn()) return;
  try {
    const { publicKey } = await fetch("/api/push").then((r) => r.json());
    if (publicKey && publicKey !== pushState.key) await rotatePush();
  } catch { /* offline */ }
}
function offerPush() {
  if (!pushOK || pushOn() || store.get("pushAsked", false) || !profile) return;
  if (Notification.permission === "denied") return;
  feed.append(h("div", { class: "cards" }, renderAction({ type: "push_offer" })));
  scrollDown();
}

renderPowers();
renderTexts();
renderAbout();
renderAgents();
renderPlans();
for (const m of history) addRow(m.role, m.content, m.actions || []);
greet();
setInterval(checkReminders, 20_000); checkReminders();
fetch("/api/chat").then((r) => r.json()).then((s) => { inviteNeeded = !!s.invite && !invite; if (!profile) setTimeout(openOnboard, history.length ? 0 : 3200); }).catch(() => { if (!profile) setTimeout(openOnboard, 3200); });
if ("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js").then(() => { readInbox(); checkPush(); }).catch(() => {});
setTimeout(offerPush, history.length ? 600 : 3600);
$("#brandBtn")?.addEventListener("click", () => showTab("chat"));
