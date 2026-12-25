import { test, before, after, beforeEach } from "node:test";
import assert from "node:assert/strict";
import http from "node:http";

let server, mode, received;
const sse = (res, events) => {
  res.writeHead(200, { "content-type": "text/event-stream" });
  for (const e of events) res.write(`event: ${e.type}\ndata: ${JSON.stringify(e)}\n\n`);
  res.end();
};

before(async () => {
  // Stand-in for the Claude API
  server = http.createServer(async (req, res) => {
    let raw = ""; for await (const c of req) raw += c;
    received = JSON.parse(raw);
    if (mode === "error") { res.writeHead(400, { "content-type": "application/json" }); return res.end('{"type":"error","error":{"type":"invalid_request_error","message":"no"}}'); }
    const message = { id: "m", type: "message", role: "assistant", model: "x", content: [], stop_reason: null, stop_sequence: null, usage: { input_tokens: 1, output_tokens: 1 } };
    const text = mode === "empty" ? [] : [
      { type: "content_block_start", index: 0, content_block: { type: "text", text: "" } },
      { type: "content_block_delta", index: 0, delta: { type: "text_delta", text: "Hello " } },
      { type: "content_block_delta", index: 0, delta: { type: "text_delta", text: "there" } },
      { type: "content_block_stop", index: 0 }];
    sse(res, [{ type: "message_start", message }, ...text,
      { type: "message_delta", delta: { stop_reason: mode === "empty" ? "refusal" : "end_turn", stop_sequence: null }, usage: { output_tokens: 2 } }, { type: "message_stop" }]);
  }).listen(0);
  await new Promise(r => server.once("listening", r));
  process.env.ANTHROPIC_BASE_URL = `http://127.0.0.1:${server.address().port}`;
});
after(() => server.close());
beforeEach(() => { mode = "ok"; received = null; process.env.ANTHROPIC_API_KEY = "test"; });

const { POST } = await import("../api/chat.js");
await import("../chat-answers.js");
let n = 0;
const post = (body, headers = {}) => POST(new Request("https://site.test/api/chat", {
  method: "POST", headers: { host: "site.test", "x-forwarded-for": `10.0.0.${++n}`, ...headers }, body: typeof body === "string" ? body : JSON.stringify(body)
}));
const user = content => ({ role: "user", content });

test("streams the answer and sends the facts", async () => {
  const res = await post({ messages: [user("Hi")] });
  assert.equal(res.status, 200);
  assert.equal(await res.text(), "Hello there");
  assert.match(received.system[0].text, /Wearable Fatigue Detection/);
  assert.deepEqual(received.messages, [user("Hi")]);
});
test("503 without a key", async () => { delete process.env.ANTHROPIC_API_KEY; assert.equal((await post({ messages: [user("Hi")] })).status, 503); });
test("rejects bad input", async () => {
  for (const b of ["{", "null", {}, { messages: [] }, { messages: [user("  ")] }, { messages: [user("x".repeat(1501))] }, { messages: [{ role: "system", content: "x" }] }, { messages: [user("a"), user("b"), user("c")] }])
    assert.equal((await post(b)).status, 400, JSON.stringify(b));
  assert.equal(received, null);
});
test("rejects other websites", async () => {
  assert.equal((await post({ messages: [user("Hi")] }, { origin: "https://evil.test" })).status, 403);
  assert.equal((await post({ messages: [user("Hi")] }, { origin: "null" })).status, 403);
  assert.equal((await post({ messages: [user("Hi")] }, { origin: "https://site.test" })).status, 200);
});
test("limits one visitor", async () => {
  const codes = [];
  for (let i = 0; i < 13; i++) codes.push((await post({ messages: [user("Hi")] }, { "x-forwarded-for": "9.9.9.9" })).status);
  assert.deepEqual([codes[11], codes[12]], [200, 429]);
});
test("API failure and empty answer give an error status", async () => {
  mode = "error"; assert.equal((await post({ messages: [user("Hi")] })).status, 502);
  mode = "empty"; assert.equal((await post({ messages: [user("Hi")] })).status, 502);
});
test("built-in answers", () => {
  const cases = [
    ["What did you build with ECG?", /Wearable Fatigue Detection/], ["Any published papers?", /IEEE ICCIT 2025/],
    ["Which projects use C#?", /CivicLens and CivicLens 2\.0/], ["What is CivicLens 2.0?", /^CivicLens 2\.0:/],
    ["Tell me about CivicLens", /^CivicLens:/], ["Does Sakib know Java?", /Hotel Management System/],
    ["Is Sakib looking for a job?", /internship/], ["Where does Sakib study?", /AIUB/], ["Where is Sakib based?", /Dhaka/],
    ["Who is Sakib?", /Computer Science/], ["hello", /Hello/], ["What is the weather in Paris?", /don't have an answer/],
    ["Where has Sakib used Scikit-learn?", /Wearable/], ["Where has Sakib used .NET?", /CivicLens/], ["Where has Sakib used XGBoost?", /none of the projects/],
    ["Where has Sakib used C++?", /4-Scene/], ["Where has Sakib used PHP?", /Library/], ["What are Sakib's skills?", /Programming: Python/], ["how can I contact him", /email/]
  ];
  for (const [q, re] of cases) assert.match(answerLocally(q), re, q);
});
