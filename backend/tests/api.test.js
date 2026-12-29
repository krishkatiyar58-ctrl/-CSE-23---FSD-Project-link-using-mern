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
    delete process.env.MONGO_URI;
    delete process.env.DISABLE_DEMO_MODE;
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

  it("responds with service metadata and demo mode status on GET /api/health", async () => {
    const res = await request(port, "GET", "/api/health");
    assert.equal(res.status, 200);
    const json = JSON.parse(res.body);
    assert.equal(json.status, "ok");
    assert.equal(json.version, "2.0.0");
    assert.equal(json.db, "demo");
  });

  it("serves interactive demo data across dashboard and student APIs when MONGO_URI is unset", async () => {
    const dash = await request(port, "GET", "/api/analytics/dashboard");
    assert.equal(dash.status, 200);
    const dashJson = JSON.parse(dash.body);
    assert.ok(dashJson.kpis.totalStudents >= 8);
    assert.ok(dashJson.charts.courseBreakdown.length > 0);

    const students = await request(port, "GET", "/api/students");
    assert.equal(students.status, 200);
    assert.ok(JSON.parse(students.body).students.length >= 8);

    const courses = await request(port, "GET", "/api/courses");
    assert.equal(courses.status, 200);
    assert.ok(JSON.parse(courses.body).courses.length >= 4);
  });

  it("returns 503 DB_DISCONNECTED when demo mode is explicitly disabled", async () => {
    process.env.DISABLE_DEMO_MODE = "true";
    try {
      const res = await request(port, "GET", "/api/students");
      assert.equal(res.status, 503);
      assert.equal(JSON.parse(res.body).code, "DB_DISCONNECTED");
    } finally {
      delete process.env.DISABLE_DEMO_MODE;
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
