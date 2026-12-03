// /api/agents — which outside agents Sherr I can talk to. ?tools=<id> shows a live agent's tools.
import { AGENTS, listTools } from "../lib/mcp.js";

const json = (data, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { "Content-Type": "application/json", "Cache-Control": "public, max-age=300" } });

export async function GET(request) {
  const q = new URL(request.url).searchParams;
  if (q.get("selftest") === "f1") { // TEMP: prove a live flight search end to end
    const { searchFlights } = await import("../lib/flights.js");
    const date = new Date(Date.now() + 9 * 864e5).toISOString().slice(0, 10);
    try { const r = await searchFlights({ from: "Hyderabad", to: "Goa", date }); return json({ date, n: r.options.length, first: r.options[0] }); }
    catch (e) { return json({ error: String(e.message || e) }, 502); }
  }
  const id = q.get("tools");
  if (id) {
    const a = AGENTS[id];
    if (!a || a.status !== "live") return json({ error: "unknown_or_not_live" }, 404);
    try {
      const tools = await listTools(a.url);
      return json({ agent: a.name, tools });
    } catch (e) {
      return json({ error: String(e.message || e) }, 502);
    }
  }
  return json({ agents: Object.entries(AGENTS).map(([id, a]) => ({ id, name: a.name, does: a.does, status: a.status })) });
}
