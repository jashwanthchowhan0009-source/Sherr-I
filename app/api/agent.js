// /api/agent — runs one call to an outside agent after the person tapped "Allow" on the permission card.
import { runTool } from "../lib/agent.js";
import { AGENT_INFO } from "../lib/consent.js";

const TOOLS = { kiwi: ["find_flights"] };
const json = (data, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });
const hits = new Map();

export async function POST(request) {
  const ip = (request.headers.get("x-forwarded-for") || "").split(",")[0].trim() || "anon";
  const now = Date.now();
  const h = (hits.get(ip) || []).filter((t) => now - t < 600_000);
  h.push(now); hits.set(ip, h);
  if (h.length > 30) return json({ error: "slow_down" }, 429);
  if (Number(request.headers.get("content-length") || 0) > 5_000) return json({ error: "too_large" }, 413);

  let b;
  try { b = await request.json(); } catch { return json({ error: "bad_json" }, 400); }
  if (!AGENT_INFO[b.agent] || !TOOLS[b.agent]?.includes(b.tool)) return json({ error: "unknown_agent" }, 400);
  const args = b.args && typeof b.args === "object" ? b.args : {};
  // Only the fields shown on the card go out.
  const clean = { from: String(args.from || "").slice(0, 60), to: String(args.to || "").slice(0, 60), date: String(args.date || "").slice(0, 10),
    return_date: args.return_date ? String(args.return_date).slice(0, 10) : undefined, adults: Math.min(Math.max(Number(args.adults) || 1, 1), 9) };

  const r = await runTool(b.tool, clean, { contacts: [], grants: { [b.agent]: "always" }, fetchImpl: fetch });
  if (!r.action) return json({ error: r.result?.error || "failed" }, 400);
  return json({ action: r.action, note: r.result?.note || "" });
}
