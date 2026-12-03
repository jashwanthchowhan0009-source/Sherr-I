// Sherr I talks to other companies' agents over MCP (Model Context Protocol, Streamable HTTP).
// Tiny client: initialize → tools/list or tools/call. Handles JSON and SSE replies.

export class AgentError extends Error {}

const PROTOCOL = "2025-06-18";

async function rpc(url, body, { session, fetchImpl = fetch, timeoutMs = 20_000 } = {}) {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), timeoutMs);
  try {
    const res = await fetchImpl(url, {
      method: "POST",
      signal: ctl.signal,
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json, text/event-stream",
        "MCP-Protocol-Version": PROTOCOL,
        ...(session ? { "Mcp-Session-Id": session } : {}),
      },
      body: JSON.stringify(body),
    });
    if (!res.ok && res.status !== 202) throw new AgentError(`${res.status} from agent`);
    const sid = res.headers.get("mcp-session-id") || session;
    if (body.id === undefined) return { sid }; // notification: no reply
    const type = res.headers.get("content-type") || "";
    const text = await res.text();
    let msg;
    if (type.includes("text/event-stream")) {
      // take the JSON-RPC message that answers our id
      for (const chunk of text.split(/\r?\n\r?\n/)) {
        const data = chunk.split(/\r?\n/).filter((l) => l.startsWith("data:")).map((l) => l.slice(5).trim()).join("\n");
        if (!data) continue;
        try { const m = JSON.parse(data); if (m.id === body.id) { msg = m; break; } } catch { /* skip */ }
      }
    } else {
      msg = JSON.parse(text || "{}");
    }
    if (!msg) throw new AgentError("no reply from agent");
    if (msg.error) throw new AgentError(msg.error.message || "agent error");
    return { sid, result: msg.result };
  } catch (e) {
    if (e.name === "AbortError") throw new AgentError("agent took too long");
    throw e instanceof AgentError ? e : new AgentError(String(e.message || e));
  } finally {
    clearTimeout(t);
  }
}

async function open(url, opts) {
  const init = await rpc(url, { jsonrpc: "2.0", id: 1, method: "initialize",
    params: { protocolVersion: PROTOCOL, capabilities: {}, clientInfo: { name: "sherr-i", version: "1.0" } } }, opts);
  await rpc(url, { jsonrpc: "2.0", method: "notifications/initialized" }, { ...opts, session: init.sid }).catch(() => {});
  return init.sid;
}

export async function listTools(url, opts = {}) {
  const session = await open(url, opts);
  const { result } = await rpc(url, { jsonrpc: "2.0", id: 2, method: "tools/list", params: {} }, { ...opts, session });
  return result?.tools || [];
}

/** Call one tool. Returns { text, data } — data is structuredContent or parsed JSON text when present. */
export async function callTool(url, name, args, opts = {}) {
  const session = await open(url, opts);
  const { result } = await rpc(url, { jsonrpc: "2.0", id: 3, method: "tools/call", params: { name, arguments: args } }, { ...opts, session });
  if (result?.isError) throw new AgentError((result.content || []).map((c) => c.text).join(" ").slice(0, 300) || "agent tool error");
  const text = (result?.content || []).filter((c) => c.type === "text").map((c) => c.text).join("\n");
  let data = result?.structuredContent;
  if (!data && text) { try { data = JSON.parse(text); } catch { /* plain text */ } }
  return { text, data };
}

/** Agents Sherr I can talk to. Open ones work now; partner ones need the company's approval. */
export const AGENTS = {
  kiwi: { name: "Kiwi.com", does: "Live flight prices and booking links", url: "https://mcp.kiwi.com", status: "live" },
  swiggy: { name: "Swiggy", does: "Food, Instamart, Dineout", url: "https://mcp.swiggy.com/food", status: "partner" },
  zomato: { name: "Zomato", does: "Food ordering", url: "https://mcp-server.zomato.com/mcp", status: "partner" },
  makemytrip: { name: "MakeMyTrip", does: "Flights, hotels, trains", url: "https://api.makemytrip.com/mcp", status: "partner" },
};
