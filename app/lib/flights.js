// Live flights: Sherr I asks Kiwi.com's agent (MCP) and turns the answer into clean ticket options.
import { AGENTS, callTool } from "./mcp.js";

// Common names → airport codes, so "Goa" never becomes Genoa (GOA) and "Delhi" isn't guessed.
const AIRPORTS = {
  hyderabad: "HYD", delhi: "DEL", "new delhi": "DEL", mumbai: "BOM", bombay: "BOM", bengaluru: "BLR", bangalore: "BLR",
  chennai: "MAA", madras: "MAA", kolkata: "CCU", calcutta: "CCU", goa: "GOI", "north goa": "GOX", mopa: "GOX", pune: "PNQ",
  ahmedabad: "AMD", jaipur: "JAI", kochi: "COK", cochin: "COK", trivandrum: "TRV", thiruvananthapuram: "TRV",
  kozhikode: "CCJ", calicut: "CCJ", kannur: "CNN", lucknow: "LKO", varanasi: "VNS", patna: "PAT", bhubaneswar: "BBI",
  guwahati: "GAU", chandigarh: "IXC", amritsar: "ATQ", srinagar: "SXR", leh: "IXL", indore: "IDR", bhopal: "BHO",
  nagpur: "NAG", visakhapatnam: "VTZ", vizag: "VTZ", vijayawada: "VGA", tirupati: "TIR", rajahmundry: "RJA", kadapa: "CDP",
  coimbatore: "CJB", madurai: "IXM", mangalore: "IXE", mangaluru: "IXE", mysore: "MYQ", hubli: "HBX", belgaum: "IXG",
  udaipur: "UDR", jodhpur: "JDH", varodara: "BDQ", vadodara: "BDQ", surat: "STV", raipur: "RPR", ranchi: "IXR",
  dehradun: "DED", "port blair": "IXZ", bagdogra: "IXB", siliguri: "IXB", imphal: "IMF", agartala: "IXA", jammu: "IXJ",
  dubai: "DXB", "abu dhabi": "AUH", doha: "DOH", singapore: "SIN", bangkok: "BKK", "kuala lumpur": "KUL", colombo: "CMB",
  kathmandu: "KTM", male: "MLE", maldives: "MLE", bali: "DPS", london: "LON", "new york": "NYC", paris: "PAR",
};
export const airport = (name) => {
  const k = String(name || "").toLowerCase().replace(/\b(airport|city)\b/g, "").replace(/[^a-z ]/g, " ").replace(/\s+/g, " ").trim();
  if (AIRPORTS[k]) return AIRPORTS[k];
  return /^[A-Za-z]{3}$/.test(String(name).trim()) ? String(name).trim().toUpperCase() : name;
};
const rupees = (n, cur) => (cur === "INR" || !cur ? `₹${Math.round(n).toLocaleString("en-IN")}` : `${Math.round(n)} ${cur}`);

const ddmmyyyy = (iso) => (iso ? `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}` : null);

function leg(l) {
  if (!l) return null;
  const segs = l.segments || [];
  const airlines = [...new Set(segs.map((s) => s.carrierName || s.carrier).filter(Boolean))];
  return {
    from: l.route?.[0] || segs[0]?.from, to: l.route?.[l.route.length - 1] || segs[segs.length - 1]?.to,
    fromCity: segs[0]?.fromCity, toCity: segs[segs.length - 1]?.toCity,
    dep: l.departureTime, arr: l.arrivalTime, mins: Math.round((l.durationSeconds || 0) / 60),
    stops: l.stops ?? Math.max(0, segs.length - 1), via: (l.route || []).slice(1, -1),
    airline: airlines.join(" + ") || "Airline", flights: segs.map((s) => (/^[A-Z0-9]{2}/.test(s.flightNumber || "") ? s.flightNumber : `${s.carrier || ""}${s.flightNumber || ""}`)).filter(Boolean),
  };
}

/** Pick a short, useful list: cheapest first, plus the fastest if it isn't already in. */
export function pickOptions(itineraries, max = 4, currency = "INR") {
  const all = (itineraries || []).filter((i) => i?.outbound && i.bookingUrl && typeof i.price === "number");
  const byPrice = [...all].sort((a, b) => a.price - b.price);
  const fastest = [...all].sort((a, b) => (a.totalDurationSeconds || 9e9) - (b.totalDurationSeconds || 9e9))[0];
  const pick = byPrice.slice(0, max);
  if (fastest && !pick.includes(fastest)) pick[pick.length - 1] = fastest;
  const cheapest = byPrice[0];
  return pick.map((i) => ({
    id: String(i.id || i.bookingUrl).slice(-24),
    price: rupees(i.price, currency), priceNum: i.price,
    tag: i === cheapest ? "Cheapest" : i === fastest ? "Fastest" : null,
    out: leg(i.outbound), back: leg(i.inbound),
    bags: i.baggage ? { cabin: i.baggage.cabinBag || 0, checked: i.baggage.checkedBag || 0 } : null,
    bookUrl: i.bookingUrl,
  }));
}

export async function searchFlights({ from, to, date, returnDate, adults = 1 }, { fetchImpl = fetch } = {}) {
  const args = {
    flyFrom: airport(from), flyTo: airport(to), departureDate: ddmmyyyy(date), adults: Math.min(Math.max(adults || 1, 1), 9),
    currency: "INR", locale: "en", sort: "price",
  };
  if (returnDate) args.returnDate = ddmmyyyy(returnDate);
  const { data } = await callTool(AGENTS.kiwi.url, "search-flight", args, { fetchImpl, timeoutMs: 25_000 });
  if (data?.error) throw new Error(data.error);
  return { options: pickOptions(data?.itineraries, 4, data?.currency || "INR"), count: data?.resultsCount || 0 };
}
