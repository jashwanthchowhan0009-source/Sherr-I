// Sherr I's life system: every everyday need maps to a domain, and every domain to the
// services that can do it. Today most are app links (you finish in the app); when a
// service opens an agent, it plugs in here as kind "agent" and Sherr asks it directly.
const enc = encodeURIComponent;
const slug = (s) => String(s || "").toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

export const DOMAINS = {
  groceries: {
    label: "Groceries", icon: "cart", pay: true,
    providers: [
      { name: "Blinkit", url: (q) => `https://blinkit.com/s/?q=${enc(q)}` },
      { name: "Zepto", url: (q) => `https://www.zeptonow.com/search?query=${enc(q)}` },
      { name: "Instamart", url: (q) => `https://www.swiggy.com/instamart/search?query=${enc(q)}` },
      { name: "BigBasket", url: (q) => `https://www.bigbasket.com/ps/?q=${enc(q)}` },
    ],
    followUpMin: 30, followUp: "Groceries order ho gaya? Plans mein tick kar do.",
  },
  food: {
    label: "Food", icon: "food", pay: true,
    providers: [
      { name: "Swiggy", url: (q) => `https://www.swiggy.com/search?query=${enc(q)}` },
      { name: "Zomato", url: (q, c) => (c.city ? `https://www.zomato.com/${slug(c.city)}/restaurants?q=${enc(q)}` : "https://www.zomato.com/") },
    ],
    followUpMin: 45, followUp: "Khana aa gaya? 😋",
  },
  ride: {
    label: "Ride", icon: "car", pay: true,
    providers: [
      { name: "Uber", url: (q) => `https://m.uber.com/ul/?action=setPickup&pickup=my_location&dropoff[formatted_address]=${enc(q)}` },
      { name: "Ola", url: () => "https://book.olacabs.com/" },
      { name: "Rapido", url: () => "https://www.rapido.bike/" },
      { name: "Google Maps", url: (q) => `https://www.google.com/maps/dir/?api=1&destination=${enc(q)}` },
    ],
  },
  bills: {
    label: "Bills & recharge", icon: "bill", pay: true,
    providers: [
      { name: "Paytm", url: (q) => ({
        mobile: "https://paytm.com/recharge", electricity: "https://paytm.com/electricity-bill-payment",
        dth: "https://paytm.com/dth-recharge", broadband: "https://paytm.com/broadband-bill-payment",
        gas: "https://paytm.com/gas-bill-payment", water: "https://paytm.com/water-bill-payment",
        "credit card": "https://paytm.com/credit-card-bill-payment", fastag: "https://paytm.com/fastag-recharge",
      }[String(q).toLowerCase()] || "https://paytm.com/") },
      { name: "PhonePe", url: () => "https://www.phonepe.com/" },
      { name: "Google Pay", url: () => "https://pay.google.com/" },
    ],
    followUpMin: 60, followUp: "Bill pay ho gaya? Plans mein tick kar do.",
  },
  medicine: {
    label: "Medicines", icon: "pill", pay: true,
    providers: [
      { name: "Tata 1mg", url: (q) => `https://www.1mg.com/search/all?name=${enc(q)}` },
      { name: "PharmEasy", url: (q) => `https://pharmeasy.in/search/all?name=${enc(q)}` },
      { name: "Apollo Pharmacy", url: (q) => `https://www.apollopharmacy.in/search-medicines/${enc(q)}` },
    ],
  },
  doctor: {
    label: "Doctor", icon: "doctor", pay: true,
    providers: [
      { name: "Practo", url: (q, c) => (c.city ? `https://www.practo.com/${slug(c.city)}/${slug(q)}` : `https://www.practo.com/search/doctors?q=${enc(q)}`) },
      { name: "Apollo 24|7", url: () => "https://www.apollo247.com/specialties" },
      { name: "Google Maps", url: (q, c) => `https://www.google.com/maps/search/?api=1&query=${enc(`${q} near ${c.city || "me"}`)}` },
    ],
  },
  movies: {
    label: "Movies & events", icon: "ticket", pay: true,
    providers: [
      { name: "BookMyShow", url: (q, c) => (c.city ? `https://in.bookmyshow.com/explore/movies-${slug(c.city)}` : "https://in.bookmyshow.com/") },
      { name: "District", url: () => "https://www.district.in/movies" },
    ],
  },
  shopping: {
    label: "Shopping", icon: "bag", pay: true,
    providers: [
      { name: "Amazon", url: (q) => `https://www.amazon.in/s?k=${enc(q)}` },
      { name: "Flipkart", url: (q) => `https://www.flipkart.com/search?q=${enc(q)}` },
      { name: "Meesho", url: (q) => `https://www.meesho.com/search?q=${enc(q)}` },
    ],
  },
};
export const DOMAIN_IDS = Object.keys(DOMAINS);

export function providerLinks(domain, query, ctx = {}) {
  const d = DOMAINS[domain];
  if (!d) return [];
  return d.providers.map((p) => ({ label: p.name, url: p.url(query || "", ctx) }));
}

const uid = (p) => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const clean = (s, n = 120) => String(s ?? "").replace(/\s+/g, " ").trim().slice(0, n);

/** One everyday job ("order milk and eggs", "cab to the airport") as a tracked task card. */
export function lifeTask({ domain, what, items, city, to, kind }) {
  const d = DOMAINS[domain];
  if (!d) return { error: `unknown domain; use one of ${DOMAIN_IDS.join(", ")}` };
  const list = (Array.isArray(items) ? items : []).map((x) => clean(x, 60)).filter(Boolean).slice(0, 30);
  const query = domain === "ride" ? clean(to || what) : domain === "bills" ? clean(kind || what) : clean(list[0] || what);
  const title = clean(what) || (list.length ? list.join(", ") : d.label);
  const links = providerLinks(domain, query, { city });
  const steps = [];
  if (domain === "groceries" && list.length) steps.push({ id: uid("s"), title: `List ready: ${list.length} item${list.length > 1 ? "s" : ""}`, done: true });
  steps.push({ id: uid("s"), title: `Open ${links[0]?.label || "the app"} and check prices`, done: false, links });
  if (d.pay) steps.push({ id: uid("s"), title: "You pay in the app (Sherr never pays)", done: false });
  return {
    type: "task", id: uid("t"), domain, icon: d.icon, label: d.label, title,
    sub: [domain === "ride" && to ? `To ${clean(to, 60)}` : null, city ? clean(city, 40) : null].filter(Boolean).join(" · "),
    items: list, steps, query,
    followUp: d.followUpMin ? { inMin: d.followUpMin, text: d.followUp } : null,
    created: new Date().toISOString(),
  };
}

/** A bigger life goal ("Goa trip", "Amma's birthday") broken into steps, each wired to the right services. */
export function lifePlan({ goal, steps, city }) {
  const list = (Array.isArray(steps) ? steps : []).slice(0, 12).map((s) => {
    const domain = DOMAINS[s?.domain] ? s.domain : null;
    return {
      id: uid("s"), title: clean(s?.title, 90) || "Step", done: false,
      when: typeof s?.when === "string" && !Number.isNaN(Date.parse(s.when)) ? s.when : null,
      links: domain ? providerLinks(domain, clean(s?.query || s?.title, 60), { city }) : [],
      icon: domain ? DOMAINS[domain].icon : null,
    };
  });
  if (!list.length) return { error: "give 2-8 concrete steps" };
  return { type: "task", id: uid("t"), domain: "plan", icon: "list", label: "Plan", title: clean(goal, 90) || "Plan", sub: `${list.length} steps`, items: [], steps: list, followUp: null, created: new Date().toISOString() };
}
