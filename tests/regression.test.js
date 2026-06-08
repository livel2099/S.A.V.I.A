const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { spawn } = require("node:child_process");

const ROOT = path.resolve(__dirname, "..");
const SOURCE_DATA = path.join(ROOT, "data", "db.json");

let tempDir;
let tempDataFile;
let child;
let baseUrl;
let tokens;

function randomPort() {
  return 43000 + Math.floor(Math.random() * 12000);
}

async function sleep(ms) {
  await new Promise((resolve) => setTimeout(resolve, ms));
}

async function waitForServer(url, timeoutMs = 8000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const response = await fetch(`${url}/api/health`);
      if (response.ok) return;
    } catch {
      // Server is still starting.
    }
    await sleep(120);
  }
  throw new Error("Server did not become ready in time");
}

async function request(method, endpoint, options = {}) {
  const headers = { ...(options.headers || {}) };
  let body;
  if (options.body !== undefined) {
    headers["Content-Type"] = headers["Content-Type"] || "application/json";
    body = typeof options.body === "string" ? options.body : JSON.stringify(options.body);
  }
  if (options.token) headers.Authorization = `Bearer ${options.token}`;
  const response = await fetch(`${baseUrl}${endpoint}`, { method, headers, body });
  const text = await response.text();
  let payload = null;
  try {
    payload = text ? JSON.parse(text) : null;
  } catch {
    payload = text;
  }
  return { status: response.status, payload, text, headers: response.headers };
}

async function login(email, password) {
  const response = await request("POST", "/api/auth/login", { body: { email, password } });
  assert.equal(response.status, 200, `login failed for ${email}: ${response.text}`);
  assert.ok(response.payload.token);
  assert.equal(response.payload.user.email, email);
  assert.equal(response.payload.user.passwordHash, undefined);
  return response.payload.token;
}

test.before(async () => {
  tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "savia-regression-"));
  tempDataFile = path.join(tempDir, "db.json");
  fs.copyFileSync(SOURCE_DATA, tempDataFile);

  const port = randomPort();
  baseUrl = `http://127.0.0.1:${port}`;
  child = spawn(process.execPath, ["server.js"], {
    cwd: ROOT,
    env: {
      ...process.env,
      PORT: String(port),
      SAVIA_DATA_FILE: tempDataFile,
      SAVIA_SECRET: "savia-regression-secret",
      SAVIA_SATELLITE_MODE: "credentialed-test",
      SAVIA_CONAE_ENDPOINT: "https://conae.example.test/api",
      SAVIA_CONAE_API_KEY: "regression-secret-key",
      SAVIA_CONAE_SCENE_CATALOG_URL: "https://conae.example.test/scenes",
      SAVIA_CONAE_PRODUCT_DELIVERY_URL: "https://conae.example.test/products",
      SAVIA_SATELLITE_TIMEOUT_MS: "9000"
    },
    stdio: ["ignore", "pipe", "pipe"]
  });

  let stderr = "";
  child.stderr.on("data", (chunk) => {
    stderr += chunk.toString();
  });

  await waitForServer(baseUrl).catch((error) => {
    throw new Error(`${error.message}\n${stderr}`);
  });

  tokens = {
    admin: await login("admin@savia.local", "savia2026"),
    operator: await login("operador@savia.local", "operador2026"),
    partner: await login("conae@savia.local", "conae2026")
  };
});

test.after(() => {
  if (child && !child.killed) child.kill();
  if (tempDir && fs.existsSync(tempDir)) fs.rmSync(tempDir, { recursive: true, force: true });
});

test("health, authentication and static-file protections", async () => {
  const health = await request("GET", "/api/health");
  assert.equal(health.status, 200);
  assert.equal(health.payload.ok, true);
  assert.equal(health.payload.provider, "CONAE Argentina");

  const noToken = await request("GET", "/api/zones");
  assert.equal(noToken.status, 401);

  const invalidLogin = await request("POST", "/api/auth/login", {
    body: { email: "admin@savia.local", password: "wrong" }
  });
  assert.equal(invalidLogin.status, 401);

  const me = await request("GET", "/api/auth/me", { token: tokens.admin });
  assert.equal(me.status, 200);
  assert.equal(me.payload.user.role, "admin");
  assert.equal(me.payload.user.passwordHash, undefined);

  for (const blockedPath of ["/data/db.json", "/data%5Cdb.json", "/server.js", "/../server.js"]) {
    const response = await request("GET", blockedPath);
    assert.equal(response.status, 404, `${blockedPath} should not be publicly readable`);
  }
});

test("satellite readiness contract is credential-aware and does not leak secrets", async () => {
  const readiness = await request("GET", "/api/integrations/satellite/readiness", { token: tokens.partner });
  assert.equal(readiness.status, 200);
  assert.equal(readiness.payload.provider, "CONAE Argentina");
  assert.equal(readiness.payload.mode, "credentialed-test");
  assert.equal(readiness.payload.credentialsReady, true);
  assert.equal(readiness.payload.timeoutMs, 9000);
  assert.deepEqual(
    readiness.payload.requiredEnvironment.map((item) => [item.name, item.status]),
    [
      ["SAVIA_CONAE_ENDPOINT", "configured"],
      ["SAVIA_CONAE_API_KEY", "configured"]
    ]
  );
  assert.ok(readiness.payload.supportedSensors.includes("SAOCOM"));
  assert.ok(readiness.payload.configuredProducts.some((item) => item.productType.includes("SAR")));
  assert.ok(readiness.payload.layers.some((item) => item.id === "conae-saocom-sar"));
  assert.equal(readiness.payload.pipelineContract.runDemo, "/api/pipeline/run-demo");
  assert.equal(JSON.stringify(readiness.payload).includes("regression-secret-key"), false);
});

test("dashboard and layer state remain internally consistent", async () => {
  const overview = await request("GET", "/api/dashboard/overview", { token: tokens.operator });
  assert.equal(overview.status, 200);
  assert.equal(overview.payload.kpis.zones, overview.payload.zones.length);
  assert.equal(overview.payload.kpis.activeAlerts, overview.payload.alerts.length);
  assert.equal(overview.payload.kpis.conaeJobs, overview.payload.conaeJobs.length);

  const toggle = await request("PATCH", "/api/layers/sentinel-2-ndvi", {
    token: tokens.operator,
    body: { enabled: true, status: "regression enabled" }
  });
  assert.equal(toggle.status, 200);
  assert.equal(toggle.payload.enabled, true);
  assert.equal(toggle.payload.status, "regression enabled");

  const layers = await request("GET", "/api/layers", { token: tokens.operator });
  assert.equal(layers.status, 200);
  assert.equal(layers.payload.find((layer) => layer.id === "sentinel-2-ndvi").enabled, true);
});

test("CONAE job lifecycle is ready for credentialed integration", async () => {
  const forbidden = await request("POST", "/api/admin/conae-jobs", {
    token: tokens.operator,
    body: { name: "Should fail", zoneId: "ribera" }
  });
  assert.equal(forbidden.status, 403);

  const invalidZone = await request("POST", "/api/admin/conae-jobs", {
    token: tokens.partner,
    body: { name: "Bad zone", zoneId: "does-not-exist" }
  });
  assert.equal(invalidZone.status, 400);

  const created = await request("POST", "/api/admin/conae-jobs", {
    token: tokens.partner,
    body: {
      name: "Regression SAOCOM ribera",
      sensor: "SAOCOM",
      productType: "SAR L-band humedad/inundabilidad",
      zoneId: "ribera",
      cadence: "bajo demanda"
    }
  });
  assert.equal(created.status, 201);
  assert.equal(created.payload.sensor, "SAOCOM");
  assert.equal(created.payload.zoneId, "ribera");

  const processed = await request("PATCH", `/api/admin/conae-jobs/${created.payload.id}`, {
    token: tokens.partner,
    body: { runNow: true }
  });
  assert.equal(processed.status, 200);
  assert.equal(processed.payload.status, "processed");
  assert.ok(processed.payload.lastRun);
  assert.ok(processed.payload.nextRun);
  assert.equal(Object.hasOwn(processed.payload, "runNow"), false);

  const conaeJobs = await request("GET", "/api/admin/conae-jobs", { token: tokens.operator });
  assert.equal(conaeJobs.status, 200);
  const stored = conaeJobs.payload.find((job) => job.id === created.payload.id);
  assert.equal(Object.hasOwn(stored, "runNow"), false);

  const pipelineJobs = await request("GET", "/api/pipeline/jobs", { token: tokens.partner });
  assert.equal(pipelineJobs.status, 200);
  const latest = pipelineJobs.payload[0];
  assert.equal(latest.integrationMode, "credentials-configured");
  assert.equal(latest.credentialsReady, true);
  assert.equal(latest.provider, "CONAE Argentina");
  assert.equal(latest.productRequest.zoneId, "ribera");
  assert.equal(latest.productRequest.sensor, "SAOCOM");
  assert.equal(latest.productRequest.productType, "SAR L-band humedad/inundabilidad");
  assert.equal(latest.steps[0].status, "ready");
  assert.ok(latest.steps.some((step) => step.name.includes("preproceso")));
});

test("direct pipeline run preserves integration metadata and score bounds", async () => {
  const beforeZones = await request("GET", "/api/zones", { token: tokens.operator });
  const before = beforeZones.payload.find((zone) => zone.id === "ribera").riskScore;

  const run = await request("POST", "/api/pipeline/run-demo", {
    token: tokens.operator,
    body: {
      zoneId: "ribera",
      source: "CONAE SAOCOM regression direct",
      sensor: "SAOCOM",
      productType: "SAR L-band humedad/inundabilidad",
      sceneId: "SAOCOM-REGRESSION-001"
    }
  });
  assert.equal(run.status, 201);
  assert.equal(run.payload.status, "completed");
  assert.equal(run.payload.integrationMode, "credentials-configured");
  assert.equal(run.payload.productRequest.sceneId, "SAOCOM-REGRESSION-001");
  assert.equal(run.payload.productRequest.sensor, "SAOCOM");

  const afterZones = await request("GET", "/api/zones", { token: tokens.operator });
  const after = afterZones.payload.find((zone) => zone.id === "ribera").riskScore;
  assert.equal(after, Math.min(96, before + 2));
});

test("alerts, community reports and AI reports enforce roles and persist outputs", async () => {
  const partnerAlert = await request("POST", "/api/alerts", {
    token: tokens.partner,
    body: { zoneId: "ribera", title: "Should fail" }
  });
  assert.equal(partnerAlert.status, 403);

  const alert = await request("POST", "/api/alerts", {
    token: tokens.operator,
    body: {
      zoneId: "ribera",
      severity: "R4",
      type: "riesgo hidrico-sanitario",
      title: "Regression alerta SAR",
      summary: "Validacion regresiva de alerta temprana."
    }
  });
  assert.equal(alert.status, 201);
  assert.equal(alert.payload.zone.name, "Ribera del Rio Arias");

  const closed = await request("PATCH", `/api/alerts/${alert.payload.id}`, {
    token: tokens.operator,
    body: { status: "closed" }
  });
  assert.equal(closed.status, 200);
  assert.equal(closed.payload.status, "closed");

  const partnerCommunity = await request("POST", "/api/community-reports", {
    token: tokens.partner,
    body: { zoneId: "ribera", category: "Agua estancada" }
  });
  assert.equal(partnerCommunity.status, 403);

  const community = await request("POST", "/api/community-reports", {
    token: tokens.operator,
    body: {
      zoneId: "ribera",
      category: "Agua estancada",
      description: "Reporte regresivo con coordenada territorial pendiente.",
      confidence: 81
    }
  });
  assert.equal(community.status, 201);
  assert.equal(community.payload.confidence, 81);

  const report = await request("POST", "/api/reports/generate", {
    token: tokens.partner,
    body: { zoneId: "ribera", eventType: "riesgo hidrico-sanitario" }
  });
  assert.equal(report.status, 201);
  assert.equal(report.payload.severity, "R4");
  assert.ok(report.payload.evidence.some((item) => item.includes("humedad SAR")));
  assert.ok(report.payload.evidence.some((item) => item.includes("Reportes comunitarios vinculados")));
});

test("admin controls, viewer restrictions and malformed JSON handling", async () => {
  const operatorUsers = await request("GET", "/api/admin/users", { token: tokens.operator });
  assert.equal(operatorUsers.status, 403);

  const createdViewer = await request("POST", "/api/admin/users", {
    token: tokens.admin,
    body: {
      name: "Regression Viewer",
      email: "viewer.regression@savia.local",
      role: "viewer",
      password: "viewer2026"
    }
  });
  assert.equal(createdViewer.status, 201);
  assert.equal(createdViewer.payload.role, "viewer");
  const viewerToken = await login("viewer.regression@savia.local", "viewer2026");

  const viewerZonePatch = await request("PATCH", "/api/zones/ribera", {
    token: viewerToken,
    body: { riskScore: 12 }
  });
  assert.equal(viewerZonePatch.status, 403);

  const viewerPipeline = await request("POST", "/api/pipeline/run-demo", {
    token: viewerToken,
    body: { zoneId: "ribera" }
  });
  assert.equal(viewerPipeline.status, 403);

  const viewerReadiness = await request("GET", "/api/integrations/satellite/readiness", { token: viewerToken });
  assert.equal(viewerReadiness.status, 403);

  const operatorSettingsPatch = await request("PATCH", "/api/admin/settings", {
    token: tokens.operator,
    body: { approval: { status: "should not change" } }
  });
  assert.equal(operatorSettingsPatch.status, 403);

  const adminSettingsPatch = await request("PATCH", "/api/admin/settings", {
    token: tokens.admin,
    body: {
      approval: {
        status: "credenciales recibidas",
        nextMilestone: "Ejecutar integracion satelital real con contrato testeado."
      }
    }
  });
  assert.equal(adminSettingsPatch.status, 200);
  assert.equal(adminSettingsPatch.payload.approval.status, "credenciales recibidas");

  const malformed = await request("POST", "/api/alerts", {
    token: tokens.operator,
    headers: { "Content-Type": "application/json" },
    body: "{not-json"
  });
  assert.equal(malformed.status, 400);
  assert.equal(malformed.payload.error, "JSON invalido");
});

test("audit trail captures critical regression actions", async () => {
  const audit = await request("GET", "/api/admin/audit", { token: tokens.admin });
  assert.equal(audit.status, 200);
  const actions = audit.payload.map((item) => item.action);
  for (const expected of [
    "auth.login",
    "layer.update",
    "conae.job.create",
    "conae.job.update",
    "pipeline.run",
    "alert.create",
    "community.create",
    "report.generate",
    "settings.update",
    "user.create"
  ]) {
    assert.ok(actions.includes(expected), `missing audit action: ${expected}`);
  }
});
