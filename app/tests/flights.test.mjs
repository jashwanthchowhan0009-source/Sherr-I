import { test } from "node:test";
import assert from "node:assert/strict";
import { pickOptions, searchFlights, airport } from "../lib/flights.js";

test("Indian city names map to the right airports", () => {
  assert.equal(airport("Goa"), "GOI");
  assert.equal(airport("Bangalore"), "BLR");
  assert.equal(airport("new delhi airport"), "DEL");
  assert.equal(airport("ixz"), "IXZ");
  assert.equal(airport("Shillong"), "Shillong");
});
import { runTool } from "../lib/agent.js";

const it = (id, price, secs, extra = {}) => ({
  id, price, priceFormatted: `₹${price}`, totalDurationSeconds: secs, bookingUrl: `https://kiwi.com/b/${id}`,
  baggage: { cabinBag: 1, checkedBag: 0 },
  outbound: { route: ["HYD", "BLR", "DEL"], departureTime: "2026-12-10T06:05:00", arrivalTime: "2026-12-10T11:30:00", durationSeconds: secs, stops: 1,
    segments: [{ from: "HYD", to: "BLR", fromCity: "Hyderabad", toCity: "Bengaluru", carrier: "6E", carrierName: "IndiGo", flightNumber: "123" },
               { from: "BLR", to: "DEL", fromCity: "Bengaluru", toCity: "New Delhi", carrier: "6E", carrierName: "IndiGo", flightNumber: "456" }] },
  ...extra,
});

test("cheapest first, fastest always included", () => {
  const opts = pickOptions([it("a", 5000, 20000), it("b", 4000, 30000), it("c", 6000, 7200), it("d", 4500, 25000), it("e", 4800, 26000)], 4);
  assert.deepEqual(opts.map((o) => o.id), ["b", "d", "e", "c"]);
  assert.equal(opts[0].tag, "Cheapest");
  assert.equal(opts[3].tag, "Fastest");
  assert.equal(opts[0].out.airline, "IndiGo");
  assert.deepEqual(opts[0].out.via, ["BLR"]);
});

test("Kiwi agent is called over MCP with Indian rupees and dd/mm/yyyy", async () => {
  const sent = [];
  const fetchImpl = async (url, init) => {
    const body = JSON.parse(init.body); sent.push(body);
    if (body.method === "initialize") return new Response(JSON.stringify({ jsonrpc: "2.0", id: 1, result: {} }), { headers: { "content-type": "application/json", "mcp-session-id": "s1" } });
    if (body.method === "notifications/initialized") return new Response(null, { status: 202 });
    const result = { structuredContent: { query: "x", itineraries: [it("a", 5200, 9000)] }, content: [] };
    return new Response(`event: message\ndata: ${JSON.stringify({ jsonrpc: "2.0", id: body.id, result })}\n\n`, { headers: { "content-type": "text/event-stream" } });
  };
  const r = await runTool("find_flights", { from: "Hyderabad", to: "Delhi", date: "2026-12-10", adults: 2 }, { fetchImpl, grants: { kiwi: "always" } });
  const call = sent.find((b) => b.method === "tools/call");
  assert.equal(call.params.name, "search-flight");
  assert.equal(call.params.arguments.departureDate, "10/12/2026");
  assert.equal(call.params.arguments.currency, "INR");
  assert.equal(r.action.type, "trip");
  assert.equal(r.action.options[0].price, "₹5,200");
  assert.equal(call.params.arguments.flyTo, "DEL");
  assert.equal(r.action.source, "Kiwi.com");
});

test("if the agent fails, booking apps still show", async () => {
  const r = await runTool("find_flights", { from: "Hyderabad", to: "Delhi", date: "2026-12-10" }, { fetchImpl: async () => { throw new Error("down"); }, grants: { kiwi: "always" } });
  assert.equal(r.action.options.length, 0);
  assert.ok(r.action.links.length >= 2);
});
