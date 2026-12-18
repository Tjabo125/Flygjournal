import assert from "node:assert/strict";
import test from "node:test";
import api from "./worker/index.js";

function call(path, method = "GET") {
  return api.fetch(new Request("http://localhost" + path, { method }));
}

test("Roten returnerar API-information som JSON", async () => {
  const res = await call("/");
  assert.equal(res.status, 200);
  assert.match(res.headers.get("content-type"), /^application\/json/);
  const index = await res.json();
  assert.equal(index.health, "/api/v1/health");
  assert.equal(index.openapi, "/openapi.json");
});

test("Hälsokontrollen svarar även med frågeparametrar", async () => {
  const res = await call("/api/v1/health?check=true");
  assert.equal(res.status, 200);
  assert.equal(res.headers.get("cache-control"), "no-store");
  assert.deepEqual(await res.json(), { status: "ok" });
});

test("Varje dokumenterad sökväg stöder GET och HEAD", async () => {
  const spec = await (await call("/openapi.json")).json();
  assert.equal(spec.openapi, "3.1.0");
  assert.ok(spec.paths["/api/v1/health"].get);
  for (const path of Object.keys(spec.paths)) {
    if (path.includes("{")) continue;
    assert.equal((await call(path)).status, 200);
    const head = await call(path, "HEAD");
    assert.equal(head.status, 200);
    assert.equal(await head.text(), "");
  }
});

test("Okänd sökväg får 404", async () => {
  const res = await call("/missing");
  assert.equal(res.status, 404);
  assert.deepEqual(await res.json(), { error: { code: "not_found" } });
  assert.equal(await (await call("/missing", "HEAD")).text(), "");
});

test("Metoder som inte stöds får 405 och Allow", async () => {
  const res = await call("/api/v1/health", "POST");
  assert.equal(res.status, 405);
  assert.equal(res.headers.get("allow"), "GET, HEAD");
  assert.deepEqual(await res.json(), { error: { code: "method_not_allowed" } });
});
