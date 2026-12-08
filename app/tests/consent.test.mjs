import { test } from "node:test";
import assert from "node:assert/strict";
import { runTool } from "../lib/agent.js";
import { POST } from "../api/agent.js";

test("Sherr asks before talking to Kiwi.com, and shows what goes out", async () => {
  let called = false;
  const r = await runTool("find_flights", { from: "Hyderabad", to: "Goa", date: "2026-12-20", adults: 2 }, { fetchImpl: async () => { called = true; } });
  assert.equal(called, false, "no call before permission");
  assert.equal(r.action.type, "consent");
  assert.deepEqual(r.action.shares.map((s) => s.label), ["Route", "Date", "Travellers"]);
  assert.ok(r.action.withheld.includes("phone number"));
  assert.ok(r.action.links.length >= 2);
});

test("with 'always allow', Sherr asks directly and keeps a receipt", async () => {
  const fetchImpl = async (url, init) => {
    const body = JSON.parse(init.body);
    if (body.method === "initialize") return new Response(JSON.stringify({ jsonrpc: "2.0", id: 1, result: {} }), { headers: { "content-type": "application/json" } });
    if (!body.id) return new Response(null, { status: 202 });
    return new Response(JSON.stringify({ jsonrpc: "2.0", id: body.id, result: { structuredContent: { itineraries: [] }, content: [] } }), { headers: { "content-type": "application/json" } });
  };
  const r = await runTool("find_flights", { from: "Hyderabad", to: "Goa", date: "2026-12-20" }, { fetchImpl, grants: { kiwi: "always" } });
  assert.equal(r.action.type, "trip");
  assert.equal(r.action.receipt.agentName, "Kiwi.com");
  assert.equal(r.action.receipt.shared.length, 3);
});

test("the approve endpoint only runs known agents and tools", async () => {
  const bad = await POST(new Request("http://x/api/agent", { method: "POST", body: JSON.stringify({ agent: "evil", tool: "x" }) }));
  assert.equal(bad.status, 400);
  const bad2 = await POST(new Request("http://x/api/agent", { method: "POST", body: JSON.stringify({ agent: "kiwi", tool: "send_whatsapp" }) }));
  assert.equal(bad2.status, 400);
});
