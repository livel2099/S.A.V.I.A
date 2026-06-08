const crypto = require("node:crypto");
const fs = require("node:fs");
const http = require("node:http");
const path = require("node:path");
const { URL } = require("node:url");

const ROOT_DIR = __dirname;

function loadLocalEnv(filePath = path.join(ROOT_DIR, ".env")) {
  if (!fs.existsSync(filePath)) return;

  const lines = fs.readFileSync(filePath, "utf8").split(/\r?\n/);
  lines.forEach((line) => {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) return;

    const match = trimmed.match(/^([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$/);
    if (!match) return;

    const [, key, rawValue] = match;
    if (Object.prototype.hasOwnProperty.call(process.env, key)) return;

    let value = rawValue.trim();
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }
    process.env[key] = value;
  });
}

loadLocalEnv();

const DATA_DIR = path.join(ROOT_DIR, "data");
const DATA_FILE = process.env.SAVIA_DATA_FILE
  ? path.resolve(process.env.SAVIA_DATA_FILE)
  : path.join(DATA_DIR, "db.json");
const PORT = Number(process.env.PORT || 4175);
const HOST = process.env.HOST || "0.0.0.0";
const SECRET = process.env.SAVIA_SECRET || "savia-local-mvp-secret";
const SATELLITE_CONFIG = {
  mode: process.env.SAVIA_SATELLITE_MODE || "demo",
  conaeEndpoint: process.env.SAVIA_CONAE_ENDPOINT || "",
  conaeApiKey: process.env.SAVIA_CONAE_API_KEY || "",
  sceneCatalogUrl: process.env.SAVIA_CONAE_SCENE_CATALOG_URL || "",
  productDeliveryUrl: process.env.SAVIA_CONAE_PRODUCT_DELIVERY_URL || "",
  timeoutMs: Number(process.env.SAVIA_SATELLITE_TIMEOUT_MS || 15000)
};

fs.mkdirSync(DATA_DIR, { recursive: true });

function now() {
  return new Date().toISOString();
}

function uid(prefix) {
  return `${prefix}-${Date.now().toString(36)}-${crypto.randomBytes(3).toString("hex")}`;
}

function readDb() {
  return JSON.parse(fs.readFileSync(DATA_FILE, "utf8"));
}

function writeDb(db) {
  db.settings.updatedAt = now();
  fs.writeFileSync(DATA_FILE, JSON.stringify(db, null, 2));
}

function hashPassword(password) {
  return crypto.createHash("sha256").update(String(password)).digest("hex");
}

function base64url(value) {
  return Buffer.from(value).toString("base64url");
}

function sign(payload) {
  return crypto.createHmac("sha256", SECRET).update(payload).digest("base64url");
}

function createToken(user) {
  const payload = base64url(
    JSON.stringify({
      sub: user.id,
      email: user.email,
      role: user.role,
      exp: Date.now() + 1000 * 60 * 60 * 10
    })
  );
  return `${payload}.${sign(payload)}`;
}

function verifyToken(db, req) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : "";
  if (!token || !token.includes(".")) return null;
  const [payload, signature] = token.split(".");
  if (signature !== sign(payload)) return null;
  try {
    const decoded = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    if (!decoded.exp || decoded.exp < Date.now()) return null;
    return db.users.find((user) => user.id === decoded.sub && user.status === "active") || null;
  } catch {
    return null;
  }
}

function publicUser(user) {
  if (!user) return null;
  const { passwordHash, ...safe } = user;
  return safe;
}

function appendAudit(db, actor, action, detail) {
  db.audit.unshift({
    id: uid("aud"),
    actor: actor?.email || "system",
    action,
    detail,
    createdAt: now()
  });
  db.audit = db.audit.slice(0, 120);
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let raw = "";
    req.on("data", (chunk) => {
      raw += chunk;
      if (raw.length > 1_000_000) {
        reject(new Error("Payload demasiado grande"));
        req.destroy();
      }
    });
    req.on("end", () => {
      if (!raw) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(new Error("JSON invalido"));
      }
    });
  });
}

function sendJson(res, status, payload) {
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET,POST,PATCH,OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization"
  });
  res.end(JSON.stringify(payload, null, 2));
}

function sendError(res, status, message) {
  sendJson(res, status, { error: message });
}

function zoneMap(db) {
  return Object.fromEntries(db.zones.map((zone) => [zone.id, zone]));
}

function enrichAlert(db, alert) {
  const zones = zoneMap(db);
  return { ...alert, zone: zones[alert.zoneId] || null };
}

function buildOverview(db) {
  const activeAlerts = db.alerts.filter((alert) => alert.status !== "closed");
  const criticalZones = db.zones.filter((zone) => zone.riskLevel === "critico");
  const avgRisk = Math.round(
    db.zones.reduce((sum, zone) => sum + Number(zone.riskScore || 0), 0) / db.zones.length
  );
  const openPipeline = db.pipelineJobs.filter((job) => job.status !== "completed");
  return {
    settings: db.settings,
    kpis: {
      zones: db.zones.length,
      avgRisk,
      criticalZones: criticalZones.length,
      activeAlerts: activeAlerts.length,
      activeLayers: db.layers.filter((layer) => layer.enabled).length,
      conaeJobs: db.conaeJobs.length,
      communityReports: db.communityReports.length,
      openPipeline: openPipeline.length
    },
    zones: db.zones,
    layers: db.layers,
    alerts: activeAlerts.map((alert) => enrichAlert(db, alert)),
    latestReport: db.reports[0] || null,
    conaeJobs: db.conaeJobs
  };
}

function credentialStatus(value) {
  return value ? "configured" : "missing";
}

function satelliteCredentialsReady() {
  return Boolean(SATELLITE_CONFIG.conaeEndpoint && SATELLITE_CONFIG.conaeApiKey);
}

function buildSatelliteReadiness(db) {
  const configuredProducts = db.conaeJobs.map((job) => ({
    id: job.id,
    name: job.name,
    sensor: job.sensor,
    productType: job.productType,
    zoneId: job.zoneId,
    cadence: job.cadence,
    status: job.status
  }));
  const layers = db.layers
    .filter((layer) => ["CONAE", "Copernicus", "USGS/NASA", "NASA FIRMS"].includes(layer.source))
    .map((layer) => ({
      id: layer.id,
      name: layer.name,
      source: layer.source,
      type: layer.type,
      enabled: layer.enabled,
      status: layer.status,
      resolution: layer.resolution
    }));
  return {
    provider: db.settings.approval.provider,
    approvalStatus: db.settings.approval.status,
    mode: SATELLITE_CONFIG.mode,
    credentialsReady: satelliteCredentialsReady(),
    timeoutMs: SATELLITE_CONFIG.timeoutMs,
    requiredEnvironment: [
      { name: "SAVIA_CONAE_ENDPOINT", status: credentialStatus(SATELLITE_CONFIG.conaeEndpoint) },
      { name: "SAVIA_CONAE_API_KEY", status: credentialStatus(SATELLITE_CONFIG.conaeApiKey) }
    ],
    optionalEnvironment: [
      { name: "SAVIA_CONAE_SCENE_CATALOG_URL", status: credentialStatus(SATELLITE_CONFIG.sceneCatalogUrl) },
      { name: "SAVIA_CONAE_PRODUCT_DELIVERY_URL", status: credentialStatus(SATELLITE_CONFIG.productDeliveryUrl) },
      { name: "SAVIA_SATELLITE_TIMEOUT_MS", status: credentialStatus(process.env.SAVIA_SATELLITE_TIMEOUT_MS) }
    ],
    supportedSensors: [...new Set(db.conaeJobs.map((job) => job.sensor))],
    configuredProducts,
    layers,
    pipelineContract: {
      conaeJobs: "/api/admin/conae-jobs",
      runDemo: "/api/pipeline/run-demo",
      requiredJobFields: ["name", "sensor", "productType", "zoneId", "cadence"],
      integrationHook: "runPipeline(db, user, body)",
      note: "Cuando existan credenciales, este contrato permite reemplazar la simulacion por solicitudes reales sin cambiar el dashboard."
    }
  };
}

function generateReport(db, user, body) {
  const selectedZone = db.zones.find((zone) => zone.id === body.zoneId) || db.zones[0];
  const eventType = body.eventType || selectedZone.type;
  const layers = db.layers.filter((layer) => layer.enabled);
  const community = db.communityReports.filter((report) => report.zoneId === selectedZone.id);
  const report = {
    id: uid("air"),
    zoneId: selectedZone.id,
    eventType,
    title: `Reporte IA - ${eventType} en ${selectedZone.name}`,
    severity: selectedZone.riskScore >= 82 ? "R4" : selectedZone.riskScore >= 68 ? "R3" : "R2",
    summary: `${selectedZone.summary} El score territorial actual es ${selectedZone.riskScore}/100 y la ruta recomendada es ${selectedZone.recommendedRoute}.`,
    evidence: [
      `Variables: NDVI ${selectedZone.variables.ndvi}, NDWI ${selectedZone.variables.ndwi}, LST ${selectedZone.variables.lst} C, humedad SAR ${selectedZone.variables.sarMoisture}%.`,
      `Capas activas: ${layers.map((layer) => layer.name).join(", ")}.`,
      `Reportes comunitarios vinculados: ${community.length}.`
    ],
    recommendations: selectedZone.recommendations,
    createdAt: now(),
    createdBy: user.email
  };
  db.reports.unshift(report);
  db.reports = db.reports.slice(0, 80);
  appendAudit(db, user, "report.generate", `Reporte generado para ${selectedZone.name}`);
  return report;
}

function runPipeline(db, user, body) {
  const zone = db.zones.find((item) => item.id === body.zoneId) || db.zones[0];
  const source = body.source || "CONAE SAOCOM + multifuente demo";
  const readiness = buildSatelliteReadiness(db);
  const timestamp = now();
  const job = {
    id: uid("pipe"),
    source,
    provider: db.settings.approval.provider,
    integrationMode: readiness.credentialsReady ? "credentials-configured" : "demo",
    credentialsReady: readiness.credentialsReady,
    status: "completed",
    zoneId: zone.id,
    startedAt: timestamp,
    finishedAt: timestamp,
    productRequest: {
      zoneId: zone.id,
      sensor: body.sensor || null,
      productType: body.productType || null,
      sceneId: body.sceneId || null,
      requestedAt: timestamp
    },
    steps: [
      {
        name: readiness.credentialsReady ? "credenciales satelitales" : "modo demo sin credenciales",
        status: readiness.credentialsReady ? "ready" : "demo"
      },
      { name: "ingesta satelital", status: "done" },
      { name: "preproceso raster/SAR", status: "done" },
      { name: "fusion GIS", status: "done" },
      { name: "scoring IA", status: "done" },
      { name: "publicacion dashboard", status: "done" }
    ]
  };
  db.pipelineJobs.unshift(job);
  db.pipelineJobs = db.pipelineJobs.slice(0, 60);
  zone.riskScore = Math.min(96, zone.riskScore + 2);
  zone.riskLevel = zone.riskScore >= 82 ? "critico" : zone.riskScore >= 68 ? "alto" : "medio";
  db.layers.forEach((layer) => {
    if (layer.enabled) {
      layer.lastUpdate = now();
      layer.confidence = Math.min(96, Number(layer.confidence || 70) + 1);
    }
  });
  appendAudit(db, user, "pipeline.run", `Pipeline ejecutado para ${zone.name}`);
  return job;
}

function requireRole(user, roles) {
  return roles.includes(user.role);
}

async function handleApi(req, res, pathname) {
  if (req.method === "OPTIONS") return sendJson(res, 200, { ok: true });

  const db = readDb();
  const parts = pathname.split("/").filter(Boolean);

  if (pathname === "/api/health") {
    return sendJson(res, 200, {
      ok: true,
      name: db.settings.projectName,
      provider: db.settings.approval.provider,
      status: db.settings.approval.status,
      time: now()
    });
  }

  if (pathname === "/api/auth/login" && req.method === "POST") {
    const body = await readBody(req);
    const user = db.users.find(
      (item) => item.email.toLowerCase() === String(body.email || "").toLowerCase()
    );
    if (!user || user.passwordHash !== hashPassword(body.password || "")) {
      return sendError(res, 401, "Credenciales invalidas");
    }
    appendAudit(db, user, "auth.login", "Inicio de sesion demo");
    writeDb(db);
    return sendJson(res, 200, { token: createToken(user), user: publicUser(user) });
  }

  const user = verifyToken(db, req);
  if (!user) return sendError(res, 401, "Sesion requerida");

  if (pathname === "/api/auth/me" && req.method === "GET") {
    return sendJson(res, 200, { user: publicUser(user) });
  }

  if (pathname === "/api/dashboard/overview" && req.method === "GET") {
    return sendJson(res, 200, buildOverview(db));
  }

  if (pathname === "/api/zones" && req.method === "GET") {
    return sendJson(res, 200, db.zones);
  }

  if (parts[1] === "zones" && parts[2] && req.method === "PATCH") {
    if (!requireRole(user, ["admin", "operator"])) return sendError(res, 403, "Permiso insuficiente");
    const zone = db.zones.find((item) => item.id === parts[2]);
    if (!zone) return sendError(res, 404, "Zona no encontrada");
    const body = await readBody(req);
    ["riskScore", "riskLevel", "priority", "summary", "recommendedRoute"].forEach((field) => {
      if (body[field] !== undefined) zone[field] = body[field];
    });
    appendAudit(db, user, "zone.update", `Zona actualizada: ${zone.name}`);
    writeDb(db);
    return sendJson(res, 200, zone);
  }

  if (pathname === "/api/layers" && req.method === "GET") {
    return sendJson(res, 200, db.layers);
  }

  if (parts[1] === "layers" && parts[2] && req.method === "PATCH") {
    const layer = db.layers.find((item) => item.id === parts[2]);
    if (!layer) return sendError(res, 404, "Capa no encontrada");
    const body = await readBody(req);
    ["enabled", "status", "confidence", "lastUpdate"].forEach((field) => {
      if (body[field] !== undefined) layer[field] = body[field];
    });
    appendAudit(db, user, "layer.update", `Capa actualizada: ${layer.name}`);
    writeDb(db);
    return sendJson(res, 200, layer);
  }

  if (pathname === "/api/alerts" && req.method === "GET") {
    return sendJson(res, 200, db.alerts.map((alert) => enrichAlert(db, alert)));
  }

  if (pathname === "/api/alerts" && req.method === "POST") {
    if (!requireRole(user, ["admin", "operator"])) return sendError(res, 403, "Permiso insuficiente");
    const body = await readBody(req);
    const alert = {
      id: uid("alt"),
      zoneId: body.zoneId,
      type: body.type || "alerta ambiental",
      severity: body.severity || "R3",
      status: "open",
      title: body.title || "Alerta temprana",
      summary: body.summary || "Evento creado desde panel S.A.V.I.A.",
      createdAt: now(),
      owner: user.email
    };
    db.alerts.unshift(alert);
    appendAudit(db, user, "alert.create", `Alerta creada: ${alert.title}`);
    writeDb(db);
    return sendJson(res, 201, enrichAlert(db, alert));
  }

  if (parts[1] === "alerts" && parts[2] && req.method === "PATCH") {
    if (!requireRole(user, ["admin", "operator"])) return sendError(res, 403, "Permiso insuficiente");
    const alert = db.alerts.find((item) => item.id === parts[2]);
    if (!alert) return sendError(res, 404, "Alerta no encontrada");
    const body = await readBody(req);
    ["status", "severity", "summary", "title"].forEach((field) => {
      if (body[field] !== undefined) alert[field] = body[field];
    });
    appendAudit(db, user, "alert.update", `Alerta actualizada: ${alert.title}`);
    writeDb(db);
    return sendJson(res, 200, enrichAlert(db, alert));
  }

  if (pathname === "/api/community-reports" && req.method === "GET") {
    return sendJson(res, 200, db.communityReports);
  }

  if (pathname === "/api/community-reports" && req.method === "POST") {
    if (!requireRole(user, ["admin", "operator"])) return sendError(res, 403, "Permiso insuficiente");
    const body = await readBody(req);
    const report = {
      id: uid("rep"),
      zoneId: body.zoneId,
      category: body.category || "Observacion local",
      description: body.description || "",
      confidence: Number(body.confidence || 70),
      status: "pending",
      createdAt: now()
    };
    db.communityReports.unshift(report);
    appendAudit(db, user, "community.create", `Reporte comunitario: ${report.category}`);
    writeDb(db);
    return sendJson(res, 201, report);
  }

  if (pathname === "/api/reports" && req.method === "GET") {
    return sendJson(res, 200, db.reports);
  }

  if (pathname === "/api/reports/generate" && req.method === "POST") {
    if (!requireRole(user, ["admin", "operator", "partner"])) return sendError(res, 403, "Permiso insuficiente");
    const body = await readBody(req);
    const report = generateReport(db, user, body);
    writeDb(db);
    return sendJson(res, 201, report);
  }

  if (pathname === "/api/pipeline/jobs" && req.method === "GET") {
    return sendJson(res, 200, db.pipelineJobs);
  }

  if (pathname === "/api/pipeline/run-demo" && req.method === "POST") {
    if (!requireRole(user, ["admin", "operator", "partner"])) return sendError(res, 403, "Permiso insuficiente");
    const body = await readBody(req);
    const job = runPipeline(db, user, body);
    writeDb(db);
    return sendJson(res, 201, job);
  }

  if (pathname === "/api/integrations/satellite/readiness" && req.method === "GET") {
    if (!requireRole(user, ["admin", "operator", "partner"])) return sendError(res, 403, "Permiso insuficiente");
    return sendJson(res, 200, buildSatelliteReadiness(db));
  }

  if (pathname === "/api/admin/settings" && req.method === "GET") {
    if (!requireRole(user, ["admin", "partner"])) return sendError(res, 403, "Permiso insuficiente");
    return sendJson(res, 200, db.settings);
  }

  if (pathname === "/api/admin/settings" && req.method === "PATCH") {
    if (!requireRole(user, ["admin"])) return sendError(res, 403, "Permiso insuficiente");
    const body = await readBody(req);
    db.settings = { ...db.settings, ...body, approval: { ...db.settings.approval, ...(body.approval || {}) } };
    appendAudit(db, user, "settings.update", "Configuracion actualizada");
    writeDb(db);
    return sendJson(res, 200, db.settings);
  }

  if (pathname === "/api/admin/users" && req.method === "GET") {
    if (!requireRole(user, ["admin"])) return sendError(res, 403, "Permiso insuficiente");
    return sendJson(res, 200, db.users.map(publicUser));
  }

  if (pathname === "/api/admin/users" && req.method === "POST") {
    if (!requireRole(user, ["admin"])) return sendError(res, 403, "Permiso insuficiente");
    const body = await readBody(req);
    if (!body.email || !body.name) return sendError(res, 400, "Nombre y email son obligatorios");
    const created = {
      id: uid("usr"),
      name: body.name,
      email: body.email,
      role: body.role || "operator",
      status: "active",
      passwordHash: hashPassword(body.password || "savia2026"),
      createdAt: now()
    };
    db.users.push(created);
    appendAudit(db, user, "user.create", `Usuario creado: ${created.email}`);
    writeDb(db);
    return sendJson(res, 201, publicUser(created));
  }

  if (pathname === "/api/admin/conae-jobs" && req.method === "GET") {
    if (!requireRole(user, ["admin", "partner", "operator"])) {
      return sendError(res, 403, "Permiso insuficiente");
    }
    return sendJson(res, 200, db.conaeJobs);
  }

  if (pathname === "/api/admin/conae-jobs" && req.method === "POST") {
    if (!requireRole(user, ["admin", "partner"])) return sendError(res, 403, "Permiso insuficiente");
    const body = await readBody(req);
    const zoneId = body.zoneId || "yungas";
    if (!db.zones.some((zone) => zone.id === zoneId)) return sendError(res, 400, "Zona invalida para job CONAE");
    const job = {
      id: uid("job"),
      name: body.name || "Nuevo producto CONAE",
      sensor: body.sensor || "SAOCOM",
      productType: body.productType || "SAR L-band",
      zoneId,
      cadence: body.cadence || "bajo demanda",
      status: body.status || "configured",
      lastRun: null,
      nextRun: body.nextRun || now(),
      steps: body.steps || ["solicitud escena", "preproceso", "fusion GIS", "score riesgo"]
    };
    db.conaeJobs.unshift(job);
    appendAudit(db, user, "conae.job.create", `Job CONAE creado: ${job.name}`);
    writeDb(db);
    return sendJson(res, 201, job);
  }

  if (parts[1] === "admin" && parts[2] === "conae-jobs" && parts[3] && req.method === "PATCH") {
    if (!requireRole(user, ["admin", "partner"])) return sendError(res, 403, "Permiso insuficiente");
    const job = db.conaeJobs.find((item) => item.id === parts[3]);
    if (!job) return sendError(res, 404, "Job CONAE no encontrado");
    const body = await readBody(req);
    const { runNow, ...updates } = body;
    if (updates.zoneId && !db.zones.some((zone) => zone.id === updates.zoneId)) {
      return sendError(res, 400, "Zona invalida para job CONAE");
    }
    Object.assign(job, updates);
    if (runNow) {
      job.status = "processed";
      job.lastRun = now();
      const next = new Date(Date.now() + 1000 * 60 * 60 * 24 * 8);
      job.nextRun = next.toISOString();
      runPipeline(db, user, {
        zoneId: job.zoneId,
        source: `${job.sensor} ${job.productType}`,
        sensor: job.sensor,
        productType: job.productType
      });
    }
    appendAudit(db, user, "conae.job.update", `Job CONAE actualizado: ${job.name}`);
    writeDb(db);
    return sendJson(res, 200, job);
  }

  if (pathname === "/api/admin/audit" && req.method === "GET") {
    if (!requireRole(user, ["admin"])) return sendError(res, 403, "Permiso insuficiente");
    return sendJson(res, 200, db.audit);
  }

  return sendError(res, 404, "Endpoint no encontrado");
}

function serveStatic(req, res, pathname) {
  const rawPath = pathname === "/" ? "index.html" : decodeURIComponent(pathname).replace(/^\/+/, "");
  const safeRequestPath = rawPath.replaceAll("\\", "/");
  if (safeRequestPath.includes("..") || safeRequestPath.startsWith("data/") || safeRequestPath === "server.js") {
    res.writeHead(404);
    return res.end("Not found");
  }
  const filePath = path.join(ROOT_DIR, rawPath);
  if (!filePath.startsWith(ROOT_DIR)) {
    res.writeHead(403);
    return res.end("Forbidden");
  }
  fs.stat(filePath, (err, stat) => {
    if (err || !stat.isFile()) {
      res.writeHead(404);
      return res.end("Not found");
    }
    const ext = path.extname(filePath).toLowerCase();
    const contentType =
      {
        ".html": "text/html; charset=utf-8",
        ".css": "text/css; charset=utf-8",
        ".js": "application/javascript; charset=utf-8",
        ".json": "application/json; charset=utf-8",
        ".png": "image/png",
        ".jpg": "image/jpeg",
        ".jpeg": "image/jpeg",
        ".svg": "image/svg+xml"
      }[ext] || "application/octet-stream";
    res.writeHead(200, { "Content-Type": contentType });
    fs.createReadStream(filePath).pipe(res);
  });
}

const server = http.createServer(async (req, res) => {
  try {
    const { pathname } = new URL(req.url, `http://${req.headers.host}`);
    if (pathname.startsWith("/api/")) {
      return await handleApi(req, res, pathname);
    }
    return serveStatic(req, res, pathname);
  } catch (error) {
    const status = ["JSON invalido", "Payload demasiado grande"].includes(error.message) ? 400 : 500;
    return sendError(res, status, error.message || "Error interno");
  }
});

server.listen(PORT, HOST, () => {
  console.log(`S.A.V.I.A MVP running on http://${HOST}:${PORT}`);
});
