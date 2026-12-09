import { test } from "node:test";
import assert from "node:assert/strict";
import { lifeTask, lifePlan, providerLinks, DOMAIN_IDS } from "../lib/life.js";
import { runTool } from "../lib/agent.js";

test("every everyday domain has apps with working links", () => {
  for (const d of DOMAIN_IDS) {
    const links = providerLinks(d, "milk", { city: "Hyderabad" });
    assert.ok(links.length >= 2, d);
    for (const l of links) assert.match(l.url, /^https:\/\//, `${d} ${l.label}`);
  }
});

test("groceries become a task with the list, apps searching the first item, and a check-in", () => {
  const t = lifeTask({ domain: "groceries", what: "Ghar ka saaman", items: ["doodh", "ande", "bread"] });
  assert.equal(t.type, "task");
  assert.deepEqual(t.items, ["doodh", "ande", "bread"]);
  assert.match(t.steps[1].links[0].url, /blinkit\.com\/s\/\?q=doodh/);
  assert.equal(t.steps.at(-1).title, "You pay in the app (Sherr never pays)");
  assert.equal(t.followUp.inMin, 30);
});

test("a ride opens Uber with the destination; a bill opens the right page", () => {
  const r = lifeTask({ domain: "ride", what: "Cab to airport", to: "Rajiv Gandhi International Airport" });
  assert.match(r.steps[0].links[0].url, /dropoff%5Bformatted_address%5D=|dropoff\[formatted_address\]=Rajiv/);
  const b = lifeTask({ domain: "bills", what: "Bijli ka bill", kind: "electricity" });
  assert.match(b.steps[0].links[0].url, /electricity-bill-payment/);
  assert.ok(lifeTask({ domain: "spaceship", what: "x" }).error);
});

test("a life goal becomes a checklist; steps with a service get its links", async () => {
  const p = lifePlan({ goal: "Amma's birthday", city: "Anantapur", steps: [
    { title: "Order a cake", domain: "food", query: "birthday cake" },
    { title: "Call relatives" },
    { title: "Gift", domain: "shopping", query: "saree" },
  ] });
  assert.equal(p.steps.length, 3);
  assert.match(p.steps[0].links[0].url, /swiggy\.com\/search\?query=birthday%20cake/);
  assert.equal(p.steps[1].links.length, 0);
  const r = await runTool("get_it_done", { domain: "medicine", what: "Dolo 650" }, {});
  assert.equal(r.action.domain, "medicine");
});
