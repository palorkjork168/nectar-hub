// Sets up an empty database the way production does (migrations only) and starts the server on it.
// The database user must be allowed to create databases. The temporary database is removed at the end.
require("dotenv").config();
const assert = require("assert");
const net = require("net");
const { execFileSync, spawn } = require("child_process");

const admin = require("./src/config/database");
const { Sequelize } = require("sequelize");

const name = `nectar_fresh_test_${Date.now()}`;
const { username, password, host, port, dialectOptions } = admin.config;

const freePort = () =>
  new Promise((resolve) => {
    const probe = net.createServer().listen(0, "127.0.0.1", () => {
      const { port: free } = probe.address();
      probe.close(() => resolve(free));
    });
  });

(async () => {
  await admin.query(`CREATE DATABASE "${name}"`);
  const db = new Sequelize(name, username, password, { host, port, dialectOptions, dialect: "postgres", logging: false });
  let server;
  try {
    const url = new URL("postgres://localhost");
    url.hostname = host;
    url.port = port || 5432;
    url.username = encodeURIComponent(username);
    url.password = encodeURIComponent(password || "");
    url.pathname = `/${name}`;
    if (dialectOptions?.ssl) url.searchParams.set("sslmode", dialectOptions.ssl.rejectUnauthorized ? "require" : "no-verify");
    const apiPort = await freePort();
    const env = {
      ...process.env,
      DATABASE_URL: url.toString(),
      NODE_ENV: "production",
      PORT: String(apiPort),
      EMAIL_PROVIDER: "mock",
      UPLOAD_PROVIDER: "cloudinary",
      JWT_SECRET: process.env.JWT_SECRET || "fresh_database_test_secret_0123456789",
    };
    const migrate = (command) => execFileSync("node", ["src/database/migrate.js", command], { cwd: __dirname, env, encoding: "utf8" });

    migrate("up");
    assert.match(migrate("status"), /Pending migrations \(0\)/);
    console.log("✓ All migrations apply to an empty database");

    // Every model must match what the migrations built
    const { models } = admin;
    require("./src/models");
    for (const model of Object.values(models)) {
      const table = model.getTableName();
      const columns = Object.keys(await db.getQueryInterface().describeTable(table)).sort();
      const expected = Object.values(model.rawAttributes).map((a) => a.field).sort();
      assert.deepStrictEqual(columns, expected, `${table} does not match its model; add a migration`);
    }
    console.log("✓ Migrated tables match the models");

    let output = "";
    server = spawn("node", ["src/server.js"], { cwd: __dirname, env });
    server.stdout.on("data", (d) => { output += d; });
    server.stderr.on("data", (d) => { output += d; });
    const base = `http://127.0.0.1:${apiPort}/api`;
    let healthy = false;
    for (let i = 0; i < 80 && !healthy; i++) {
      await new Promise((r) => setTimeout(r, 250));
      healthy = await fetch(`${base}/health`).then((r) => r.ok, () => false);
    }
    assert(healthy, `server did not start:\n${output}`);

    const post = (path, body, token) =>
      fetch(base + path, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...(token && { Authorization: `Bearer ${token}` }) },
        body: JSON.stringify(body),
      }).then(async (r) => ({ status: r.status, body: await r.json() }));
    const account = { email: "first@test.com", password: "Password123!" };
    assert.strictEqual((await post("/auth/register", { ...account, first_name: "First", last_name: "User" })).status, 201);
    const { token } = (await post("/auth/login", account)).body.data;
    const company = await post("/companies", { name: "First Company", industry: "Technology" }, token);
    assert.strictEqual(company.status, 201, JSON.stringify(company.body));
    console.log("✓ The server starts in production mode and accepts an employer signup");

    execFileSync("node", ["assign_admin.js", account.email], { cwd: __dirname, env });
    const login = await post("/auth/login", account);
    assert(login.body.data.user.roles.includes("ADMIN"));
    console.log("✓ assign_admin.js creates the first admin");
    console.log("FRESH DATABASE TEST PASSED");
  } finally {
    if (server && server.exitCode === null) {
      const exited = new Promise((resolve) => server.once("exit", resolve));
      server.kill("SIGKILL");
      await exited;
    }
    await db.close();
    await admin.query(`DROP DATABASE "${name}" WITH (FORCE)`);
  }
})()
  .catch((error) => { console.error("❌ TEST FAILED:", error); process.exitCode = 1; })
  .finally(() => admin.close());
