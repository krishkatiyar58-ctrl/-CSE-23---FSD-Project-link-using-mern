const { describe, it, before, after } = require("node:test");
const assert = require("node:assert/strict");
const http = require("node:http");
const app = require("../server");

function request(port, method, path, body = null, headers = {}) {
  return new Promise((resolve, reject) => {
    const reqHeaders = { ...headers };
    if (body !== null) {
      reqHeaders["Content-Type"] = "application/json";
    }
    const req = http.request({ hostname: "127.0.0.1", port, method, path, headers: reqHeaders }, (res) => {
      let data = "";
      res.on("data", (chunk) => {
        data += chunk;
      });
      res.on("end", () => {
        resolve({
          status: res.statusCode,
          headers: res.headers,
          body: data,
        });
      });
    });
    req.on("error", reject);
    if (body !== null) {
      req.write(JSON.stringify(body));
    }
    req.end();
  });
}

describe("Express Server HTTP Integration", () => {
  let server;
  let port;

  before(async () => {
    await new Promise((resolve) => {
      server = app.listen(0, "127.0.0.1", () => {
        port = server.address().port;
        resolve();
      });
    });
  });

  after(async () => {
    await new Promise((resolve) => server.close(resolve));
  });

  it("responds with service metadata on GET /api/health", async () => {
    const res = await request(port, "GET", "/api/health");
    assert.equal(res.status, 200);
    const json = JSON.parse(res.body);
    assert.equal(json.status, "ok");
    assert.equal(json.version, "2.0.0");
    assert.equal(json.db, "disconnected");
    assert.ok(typeof json.nodeVersion === "string");
  });

  it("returns 503 DB_DISCONNECTED on database-backed routes when MongoDB is offline", async () => {
    const paths = [
      "/api/analytics/dashboard",
      "/api/students",
      "/api/courses",
      "/api/faculty",
      "/api/attendance",
      "/api/grades",
      "/api/fees",
      "/api/announcements",
      "/api/audit-logs",
    ];

    for (const p of paths) {
      const res = await request(port, "GET", p);
      assert.equal(res.status, 503, `Expected 503 for ${p}, got ${res.status}`);
      const json = JSON.parse(res.body);
      assert.equal(json.success, false);
      assert.equal(json.code, "DB_DISCONNECTED");
    }
  });

  it("serves built React SPA index.html for client-side routes", async () => {
    const rootRes = await request(port, "GET", "/");
    assert.equal(rootRes.status, 200);
    assert.ok(rootRes.body.includes('id="root"'));

    const subRouteRes = await request(port, "GET", "/students/profile");
    assert.equal(subRouteRes.status, 200);
    assert.ok(subRouteRes.body.includes('id="root"'));
  });
});
