// Sherr I asks before it talks to another company's agent, and shows exactly what goes out.
export const AGENT_INFO = {
  kiwi: { name: "Kiwi.com", does: "live flight prices and booking links" },
};
// What Sherr never hands to an outside agent for these tasks.
export const WITHHELD = ["your name", "phone number", "contacts", "what Sherr knows about you"];

export const allowed = (grants, agent) => grants?.[agent] === "always";

export function flightShares(a) {
  return [
    { label: "Route", value: `${a.from} → ${a.to}` },
    { label: "Date", value: a.return_date ? `${a.date}, back ${a.return_date}` : a.date },
    { label: "Travellers", value: String(a.adults || 1) },
  ];
}

export function receipt(agent, shares, outcome) {
  return { agent, agentName: AGENT_INFO[agent]?.name || agent, shared: shares, withheld: WITHHELD, at: new Date().toISOString(), outcome };
}
