import assert from "node:assert/strict";
import test from "node:test";

async function render(path = "/") {
  const workerUrl = new URL("../dist/server/index.js", import.meta.url);
  workerUrl.searchParams.set("test", `${process.pid}-${Date.now()}`);
  const { default: worker } = await import(workerUrl.href);

  return worker.fetch(
    new Request(`http://localhost${path}`, {
      headers: { accept: "text/html" },
    }),
    {
      ASSETS: {
        fetch: async () => new Response("Not found", { status: 404 }),
      },
    },
    {
      waitUntil() {},
      passThroughOnException() {},
    },
  );
}

test("server-renders the Roomie DeskPet workbench", async () => {
  const response = await render();
  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type") ?? "", /^text\/html\b/i);

  const html = await response.text();
  assert.match(html, /<title>舍友桌宠｜把那张合影放出来爬<\/title>/i);
  assert.match(html, /把那张合影/);
  assert.match(html, /真实案例/);
  assert.match(html, /合影 <i>→<\/i> 动作 <i>→<\/i> 桌面/);
  assert.match(html, /桌宠制作台/);
  assert.match(html, /隐私边界/);
  assert.match(html, /原图不落盘/);
  assert.doesNotMatch(html, /Your site is taking shape/);
});

test("reports whether generation is configured without leaking a key", async () => {
  const workerUrl = new URL("../dist/server/index.js", import.meta.url);
  workerUrl.searchParams.set("test", `${process.pid}-${Date.now()}-status`);
  const { default: worker } = await import(workerUrl.href);
  const response = await worker.fetch(
    new Request("http://localhost/api/status"),
    {
      ASSETS: {
        fetch: async () => new Response("Not found", { status: 404 }),
      },
    },
    {
      waitUntil() {},
      passThroughOnException() {},
    },
  );
  const payload = await response.json();
  assert.equal(response.status, 200);
  assert.equal(typeof payload.configured, "boolean");
  assert.equal("apiKey" in payload, false);
});
