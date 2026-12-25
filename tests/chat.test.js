import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";

// Stand-in for Groq
let mode, sent;
globalThis.fetch = async (url, init) => {
  sent = { url, headers: init.headers, body: JSON.parse(init.body) };
  if (mode === "down") throw new TypeError("fetch failed");
  if (typeof mode === "number") return new Response("{}", { status: mode });
  return Response.json({ choices: [{ message: { role: "assistant", content: mode === "empty" ? "" : " Hello there " } }] });
};
beforeEach(() => { mode = "ok"; sent = null; process.env.GROQ_API_KEY = "test"; });

const { POST } = await import("../api/chat.js");
await import("../chat-answers.js");
let n = 0;
const post = (body, headers = {}) => POST(new Request("https://site.test/api/chat", {
  method: "POST", headers: { host: "site.test", "x-forwarded-for": `10.0.0.${++n}`, ...headers }, body: typeof body === "string" ? body : JSON.stringify(body)
}));
const user = content => ({ role: "user", content });

test("sends the facts and returns the answer", async () => {
  const res = await post({ messages: [user("Hi")] });
  assert.equal(res.status, 200);
  assert.equal(await res.text(), "Hello there");
  assert.match(sent.body.messages[0].content, /Wearable Fatigue Detection/);
  assert.deepEqual(sent.body.messages.slice(1), [user("Hi")]);
  assert.equal(sent.headers.Authorization, "Bearer test");
});
test("503 without a key", async () => { delete process.env.GROQ_API_KEY; assert.equal((await post({ messages: [user("Hi")] })).status, 503); });
test("rejects bad input", async () => {
  for (const b of ["{", "null", {}, { messages: [] }, { messages: [user("  ")] }, { messages: [user("x".repeat(1501))] }, { messages: [{ role: "system", content: "x" }] }, { messages: [user("a"), user("b"), user("c")] }])
    assert.equal((await post(b)).status, 400, JSON.stringify(b));
  assert.equal(sent, null);
});
test("rejects other websites", async () => {
  assert.equal((await post({ messages: [user("Hi")] }, { origin: "https://evil.test" })).status, 403);
  assert.equal((await post({ messages: [user("Hi")] }, { origin: "null" })).status, 403);
  assert.equal((await post({ messages: [user("Hi")] }, { origin: "https://site.test" })).status, 200);
});
test("limits one visitor", async () => {
  const codes = [];
  for (let i = 0; i < 9; i++) codes.push((await post({ messages: [user("Hi")] }, { "x-forwarded-for": "9.9.9.9" })).status);
  assert.deepEqual([codes[7], codes[8]], [200, 429]);
});
test("failures give an error status, so the page uses built-in answers", async () => {
  for (const [m, status] of [[429, 429], [401, 502], [500, 502], ["down", 502], ["empty", 502]]) {
    mode = m;
    assert.equal((await post({ messages: [user("Hi")] })).status, status, String(m));
  }
});
test("built-in answers", () => {
  const cases = [
    ["What did you build with ECG?", /Wearable Fatigue Detection/], ["Any published papers?", /IEEE ICCIT 2025/],
    ["Which projects use C#?", /CivicLens and CivicLens 2\.0/], ["What is CivicLens 2.0?", /^CivicLens 2\.0:/],
    ["Tell me about CivicLens", /^CivicLens:/], ["Does Sakib know Java?", /Hotel Management System/],
    ["Is Sakib looking for a job?", /internship/], ["Where does Sakib study?", /AIUB/], ["Where is Sakib based?", /Dhaka/],
    ["Who is Sakib?", /Computer Science/], ["hello", /Hello/], ["What is the weather in Paris?", /don't know that one/],
    ["how are you", /doing great/], ["How are you?", /doing great/], ["how's it going", /doing great/], ["how is he", /kind of you/], ["How is Sakib?", /kind of you/],
    ["thank you!", /welcome/], ["bye", /Goodbye/], ["hello, which projects use C#?", /CivicLens/], ["How is Sakib using Python?", /Python/],
    ["Where has Sakib used Scikit-learn?", /Wearable/], ["Where has Sakib used .NET?", /CivicLens/], ["Where has Sakib used XGBoost?", /none of the projects/],
    ["Where has Sakib used C++?", /4-Scene/], ["Where has Sakib used PHP?", /Library/], ["What are Sakib's skills?", /Programming: Python/], ["how can I contact him", /email/]
  ];
  for (const [q, re] of cases) assert.match(answerLocally(q), re, q);
});
