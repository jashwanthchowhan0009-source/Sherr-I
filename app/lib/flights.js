// Live flights: Sherr I asks Kiwi.com's agent (MCP) and turns the answer into clean ticket options.
import { AGENTS, callTool } from "./mcp.js";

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
    airline: airlines.join(" + ") || "Airline", flights: segs.map((s) => `${s.carrier || ""}${s.flightNumber || ""}`).filter(Boolean),
  };
}

/** Pick a short, useful list: cheapest first, plus the fastest if it isn't already in. */
export function pickOptions(itineraries, max = 4) {
  const all = (itineraries || []).filter((i) => i?.outbound && i.bookingUrl && typeof i.price === "number");
  const byPrice = [...all].sort((a, b) => a.price - b.price);
  const fastest = [...all].sort((a, b) => (a.totalDurationSeconds || 9e9) - (b.totalDurationSeconds || 9e9))[0];
  const pick = byPrice.slice(0, max);
  if (fastest && !pick.includes(fastest)) pick[pick.length - 1] = fastest;
  const cheapest = byPrice[0];
  return pick.map((i) => ({
    id: String(i.id || i.bookingUrl).slice(-24),
    price: i.priceFormatted || `${Math.round(i.price)}`, priceNum: i.price,
    tag: i === cheapest ? "Cheapest" : i === fastest ? "Fastest" : null,
    out: leg(i.outbound), back: leg(i.inbound),
    bags: i.baggage ? { cabin: i.baggage.cabinBag || 0, checked: i.baggage.checkedBag || 0 } : null,
    bookUrl: i.bookingUrl,
  }));
}

export async function searchFlights({ from, to, date, returnDate, adults = 1 }, { fetchImpl = fetch } = {}) {
  const args = {
    flyFrom: from, flyTo: to, departureDate: ddmmyyyy(date), adults: Math.min(Math.max(adults || 1, 1), 9),
    currency: "INR", locale: "en", sort: "price",
  };
  if (returnDate) args.returnDate = ddmmyyyy(returnDate);
  const { data } = await callTool(AGENTS.kiwi.url, "search-flight", args, { fetchImpl, timeoutMs: 25_000 });
  if (data?.error) throw new Error(data.error);
  return { options: pickOptions(data?.itineraries), count: data?.resultsCount || 0 };
}
