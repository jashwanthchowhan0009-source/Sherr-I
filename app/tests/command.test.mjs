import { test } from "node:test";
import assert from "node:assert/strict";
import { toCommand } from "../api/command.js";

test("voice commands map to one safe action", () => {
  assert.deepEqual(toCommand('```json\n{"action":"click","target":"Subscribe","index":0}\n```').action, "click");
  assert.equal(toCommand('{"action":"pay","target":"x"}').action, "none");
  assert.equal(toCommand("no json").action, "none");
  assert.equal(toCommand('{"action":"click","index":99}').index, 20);
});
