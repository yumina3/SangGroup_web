import assert from "node:assert/strict";

import {
  pickNextAssignee,
  RESPONSE_WINDOW_MS,
  responseDeadline,
  roundRobinSequence,
} from "../src/lib/domain/inquiry-assignment.js";

const agents = [{ id: "a" }, { id: "b" }, { id: "c" }];

// 1. Giliran dasar: A, B, C, A.
assert.deepEqual(roundRobinSequence(agents, 4), ["a", "b", "c", "a"]);

// 2. Mulai dari agen terakhir yang tercatat.
assert.deepEqual(roundRobinSequence(agents, 3, "b"), ["c", "a", "b"]);

// 3. lastAgentId yang sudah tidak aktif -> mulai dari awal.
assert.deepEqual(roundRobinSequence(agents, 2, "z"), ["a", "b"]);

// 4. Pemilik listing diprioritaskan sekali (K1).
assert.deepEqual(
  pickNextAssignee({ agents, ownerId: "c", lastAgentId: null }),
  { agent: { id: "c" }, source: "owner" },
);

// 5. Pemilik sudah pernah dicoba -> jatuh ke round-robin.
const afterOwner = pickNextAssignee({
  agents,
  ownerId: "c",
  ownerAlreadyTried: true,
  lastAgentId: "c",
});
assert.deepEqual(afterOwner, { agent: { id: "a" }, source: "round_robin" });

// 6. Pemilik bukan agen aktif (mis. akun nonaktif) -> round-robin.
assert.deepEqual(
  pickNextAssignee({ agents, ownerId: "admin-1", lastAgentId: null }),
  { agent: { id: "a" }, source: "round_robin" },
);

// 7. Tidak ada kandidat -> null (lead naik ke admin).
assert.deepEqual(pickNextAssignee({ agents: [], ownerId: null }), {
  agent: null,
  source: "round_robin",
});

// 8. Satu agen: selalu agen yang sama.
assert.deepEqual(roundRobinSequence([{ id: "only" }], 3), ["only", "only", "only"]);

// 9. Batas waktu respons 24 jam.
assert.equal(RESPONSE_WINDOW_MS, 24 * 60 * 60 * 1000);
const now = new Date("2026-12-02T12:00:00Z");
assert.equal(
  responseDeadline(now).toISOString(),
  "2026-12-01T12:00:00.000Z",
);

console.log("assignment.test.mjs: semua asersi lulus");
