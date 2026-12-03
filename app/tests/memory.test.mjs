import { test } from "node:test";
import assert from "node:assert/strict";
import { respond, runTool, systemPrompt } from "../lib/agent.js";

test("remember keeps lasting facts, refuses secrets", async () => {
  const ok = await runTool("remember", { fact: "  Vegetarian,   no eggs " }, {});
  assert.deepEqual(ok.action, { type: "memory", op: "add", text: "Vegetarian, no eggs" });
  for (const bad of ["Bank PIN is 4321", "Aadhaar 1234 5678 9012", "OTP for login", "card 4111 1111 1111 1111"]) {
    const r = await runTool("remember", { fact: bad }, {});
    assert.equal(r.action, undefined, bad);
  }
  const f = await runTool("forget", { fact: "Vegetarian" }, {});
  assert.equal(f.action.op, "forget");
});

test("what Sherr I knows goes into every answer; learning can be switched off", async () => {
  assert.match(systemPrompt({ name: "Jashwanth" }, ["Lives in Anantapur"]), /- Lives in Anantapur/);
  assert.match(systemPrompt({}, [], false), /turned off learning/);
  const seen = [];
  process.env.GEMINI_API_KEY = "k";
  const fetchImpl = async (url, init) => {
    const body = JSON.parse(init.body); seen.push(body);
    return new Response(JSON.stringify({ choices: [{ message: { content: "ok" } }] }), { status: 200 });
  };
  await respond({ messages: [{ role: "user", content: "hi" }], memory: ["Amma's birthday: 12 March", 42], learn: false }, { fetchImpl });
  assert.match(seen[0].messages[0].content, /Amma's birthday: 12 March/);
  assert.ok(!seen[0].tools.some((t) => t.function.name === "remember"));
  await respond({ messages: [{ role: "user", content: "hi" }] }, { fetchImpl });
  assert.ok(seen[1].tools.some((t) => t.function.name === "remember"));
  delete process.env.GEMINI_API_KEY;
});
