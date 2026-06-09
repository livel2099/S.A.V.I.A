const API = "";

const state = {
  token: localStorage.getItem("savia.token"),
  user: null,
  activeView: "overview",
  selectedZone: "ribera",
  overview: null,
  zones: [],
  layers: [],
  alerts: [],
  reports: [],
  communityReports: [],
  conaeJobs: [],
  pipelineJobs: [],
  users: [],
  audit: []
};

const viewMeta = {
  overview: ["Observatorio territorial", "Captura + inteligencia + decisión"],
  conae: ["Datos satelitales", "Pipeline satelital y radar SAR"],
  risk: ["Riesgo territorial", "Modelo ambiental-sanitario"],
  alerts: ["Alertas tempranas", "Triage, revisión humana y acción"],
  reports: ["Reportes IA", "Informes automáticos accionables"],
  community: ["Comunidad", "Validación territorial georreferenciada"],
  admin: ["Gestion", "Usuarios, gobernanza y configuracion"]
};

const SALTA_MAP_PATH =
  "M73.72 1.98 L74.05 1.97 L78.05 0.01 L78.46 1.27 L92.42 0.98 L92.83 3.76 L94.5 4.83 L95.27 6.94 L96.36 7.04 L96.91 8.36 L98.02 9.14 L98.52 9.52 L99.39 10.75 L81.8 84 L73.25 83.18 L70.21 83.99 L66.89 91.66 L64.32 95.7 L61.62 96.03 L60.16 96.06 L58.1 97.51 L56.66 95.77 L51.52 91.89 L48.51 92.55 L46.26 93.22 L46.03 96.04 L45.7 97.64 L40.11 95.97 L38.13 93.52 L36.41 96.69 L33.85 98.81 L30.67 92.99 L29.09 91.7 L27.64 85.95 L28.38 83.75 L31.52 82.16 L32.67 80.08 L32.63 76.36 L27.13 73.4 L1.56 71.33 L2.1 70.71 L3.24 69.8 L2.44 67.8 L2.19 65.8 L0.79 65.08 L0.39 61.69 L1.62 59.41 L2.91 56.25 L20.01 46.07 L26.14 44.94 L27.81 46.9 L29.59 48.07 L32.28 49.54 L33.49 50.12 L34.47 49.01 L35.44 47.27 L35.43 44.92 L35.15 41.65 L35.2 39.64 L35.87 36.89 L36.7 35.67 L38.32 32.59 L41.08 34.18 L41.38 44.84 L43.39 45.37 L45.33 46.71 L45.58 48.56 L46.54 51.02 L47.34 53.94 L48.64 55.52 L49.86 55.04 L51.55 55.74 L53.63 56.3 L55.63 57.14 L58.97 58.7 L59.16 57.09 L61.72 57.29 L62.98 59.18 L65.35 56.76 L66.37 55.32 L68.98 54.2 L70.78 50.3 L70.79 46.9 L67.73 34.7 L67.06 36.47 L66.01 36.59 L64.79 34.85 L62.42 32.9 L61.15 33.43 L59.81 33.92 L58.82 32.25 L58.85 30.68 L57.88 29.14 L56.7 27.8 L56.16 25.78 L55.17 22.71 L53.81 21.73 L53.1 19.81 L52.4 16.56 L51.69 12.25 L52.79 9.39 L53.46 6.35 L54.2 3.3 L58.54 2.77 L62.92 4.32 L64.72 6.41 L64.29 8.45 L65.47 9.9 L66.23 11.49 L66.8 12.77 L66.57 14.39 L66.7 15.39 L66.9 16.3 L67.88 18.27 L67.9 19.53 L68.37 19.99 L68.45 19.04 L69.12 17.38 L69.01 16.14 L69.13 14.74 L69.5 12.65 L70.76 10.64 L71.52 9.21 L71.85 7.02 L72.85 4.48 L73.38 2.47 Z";

const saltaBounds = {
  minLon: -66.35,
  maxLon: -62.34,
  minLat: -26.41,
  maxLat: -21.99
};

const zoneGeo = {
  yungas: { lon: -64.92, lat: -23.38, label: "Yungas", dx: -10, dy: -4 },
  urbana: { lon: -65.42, lat: -24.78, label: "AM Salta", dx: 24, dy: 4 },
  ribera: { lon: -65.5, lat: -24.86, label: "Río Arias", dx: 23, dy: 14 },
  quebrada: { lon: -65.48, lat: -24.71, label: "Quebrada", dx: -1, dy: -12 }
};

const telemetryTags = ["SAR L-band", "NDVI", "NDWI", "LST", "VIIRS", "GPS comunitario"];
const COPYRIGHT_TEXT = "S.A.V.I.A 2026 c - todos los derechos reservados";

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function publicText(value) {
  return String(value ?? "")
    .replaceAll("CONAE Argentina", "Proveedor satelital")
    .replaceAll("CONAE / SAOCOM", "Datos satelitales")
    .replaceAll("CONAE/SAOCOM", "datos satelitales")
    .replaceAll("CONAE SAOCOM", "radar SAR")
    .replaceAll("CONAE", "fuente satelital")
    .replaceAll("aprobado - pendiente credenciales", "listo para configurar")
    .replaceAll("Credenciales", "Parametros de integracion")
    .replaceAll("credenciales", "parametros de integracion")
    .replaceAll("aprobado", "listo")
    .replaceAll("admin@savia.local", "equipo interno")
    .replaceAll("conae@savia.local", "enlace de datos")
    .replaceAll("operador@savia.local", "operacion territorial")
    .replaceAll("conae.job", "job.satelital")
    .replaceAll("Administracion", "Gestion")
    .replaceAll("Administrador", "Gestion")
    .replaceAll("administrador", "rol habilitado")
    .replaceAll("Admin", "Gestion")
    .replaceAll("admin", "gestion")
    .replaceAll("operator", "operacion")
    .replaceAll("partner", "integracion");
}

function escapePublic(value) {
  return escapeHtml(publicText(value));
}

function publicStatus(status) {
  if (status === "aprobado") return "listo";
  if (status === "credenciales recibidas") return "configurado";
  return publicText(status || "en configuracion");
}

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

function pseudoRandom(index, seed = 0) {
  const value = Math.sin(index * 12.9898 + seed * 78.233) * 43758.5453;
  return value - Math.floor(value);
}

function projectGeoPoint(geo) {
  const x = ((geo.lon - saltaBounds.minLon) / (saltaBounds.maxLon - saltaBounds.minLon)) * 100;
  const y = (1 - (geo.lat - saltaBounds.minLat) / (saltaBounds.maxLat - saltaBounds.minLat)) * 100;
  return { x: clamp(x, 4, 96), y: clamp(y, 4, 96) };
}

function renderMapParticles(count = 92) {
  const colors = ["var(--cyan)", "var(--green)", "var(--amber)", "var(--violet)", "var(--red)"];
  return Array.from({ length: count }, (_, index) => {
    const x = (pseudoRandom(index, 2) * 100).toFixed(2);
    const y = (pseudoRandom(index, 6) * 100).toFixed(2);
    const size = (1.2 + pseudoRandom(index, 11) * 3.4).toFixed(2);
    const duration = (8 + pseudoRandom(index, 17) * 16).toFixed(2);
    const delay = (pseudoRandom(index, 23) * 18).toFixed(2);
    const color = colors[index % colors.length];
    const bright = index % 9 === 0 ? " is-bright" : "";
    return `<i class="map-particle${bright}" style="--x:${x}%;--y:${y}%;--size:${size}px;--duration:${duration}s;--delay:-${delay}s;--particle:${color};"></i>`;
  }).join("");
}

async function api(path, options = {}) {
  const headers = { "Content-Type": "application/json", ...(options.headers || {}) };
  if (state.token) headers.Authorization = `Bearer ${state.token}`;
  const response = await fetch(`${API}${path}`, {
    ...options,
    headers,
    body: options.body ? JSON.stringify(options.body) : undefined
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    if (response.status === 401) logout(false);
    throw new Error(payload.error || "Error API");
  }
  return payload;
}

function showToast(message) {
  const toast = document.getElementById("toast");
  toast.textContent = message;
  toast.classList.add("is-visible");
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => toast.classList.remove("is-visible"), 2800);
}

function riskColor(zone) {
  if (zone.riskLevel === "critico") return "#ff5d52";
  if (zone.riskLevel === "alto") return "#ff9f45";
  if (zone.riskLevel === "medio") return "#ffd166";
  return "#8ff06a";
}

function riskBadge(level) {
  if (level === "critico") return "badge red";
  if (level === "alto") return "badge amber";
  if (level === "medio") return "badge";
  return "badge green";
}

function formatDate(value) {
  if (!value) return "pendiente";
  return new Intl.DateTimeFormat("es-AR", {
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit"
  }).format(new Date(value));
}

function zoneById(id) {
  return state.zones.find((zone) => zone.id === id) || state.zones[0];
}

function zoneOptions(selected = state.selectedZone) {
  return state.zones
    .map((zone) => `<option value="${zone.id}" ${zone.id === selected ? "selected" : ""}>${escapeHtml(zone.name)}</option>`)
    .join("");
}

async function loadData() {
  const [overview, zones, layers, alerts, reports, communityReports, conaeJobs, pipelineJobs] =
    await Promise.all([
      api("/api/dashboard/overview"),
      api("/api/zones"),
      api("/api/layers"),
      api("/api/alerts"),
      api("/api/reports"),
      api("/api/community-reports"),
      api("/api/admin/conae-jobs"),
      api("/api/pipeline/jobs")
    ]);

  Object.assign(state, {
    overview,
    zones,
    layers,
    alerts,
    reports,
    communityReports,
    conaeJobs,
    pipelineJobs
  });

  if (state.user?.role === "admin") {
    const [users, audit] = await Promise.all([api("/api/admin/users"), api("/api/admin/audit")]);
    state.users = users;
    state.audit = audit;
  }
}

async function bootstrapSession() {
  if (!state.token) {
    showLogin();
    return;
  }
  try {
    const me = await api("/api/auth/me");
    state.user = me.user;
    await loadData();
    render();
  } catch (error) {
    showLogin();
  }
}

function showLogin() {
  document.getElementById("login-screen").classList.remove("is-hidden");
  document.getElementById("app-shell").classList.add("is-hidden");
}

function showApp() {
  document.getElementById("login-screen").classList.add("is-hidden");
  document.getElementById("app-shell").classList.remove("is-hidden");
}

function logout(showMessage = true) {
  state.token = null;
  state.user = null;
  localStorage.removeItem("savia.token");
  showLogin();
  if (showMessage) showToast("Sesión cerrada.");
}

function render() {
  showApp();
  const [title, eyebrow] = viewMeta[state.activeView] || viewMeta.overview;
  document.getElementById("view-title").textContent = title;
  document.getElementById("topbar-eyebrow").textContent = eyebrow;
  document.getElementById("sidebar-status").textContent =
    state.overview?.settings?.approval?.status === "aprobado" ? "Integracion satelital lista" : "Integracion en configuracion";
  document.querySelectorAll(".nav-item").forEach((item) => {
    item.classList.toggle("is-active", item.dataset.view === state.activeView);
  });
  const root = document.getElementById("view-root");
  root.innerHTML =
    {
      overview: renderOverview,
      conae: renderConae,
      risk: renderRisk,
      alerts: renderAlerts,
      reports: renderReports,
      community: renderCommunity,
      admin: renderAdmin
    }[state.activeView]?.() || renderOverview();
}

function renderHeading(title, copy, badge = "MVP backend activo") {
  return `
    <header class="view-heading">
      <div class="heading-core">
        <p class="eyebrow">S.A.V.I.A command center</p>
        <h1>${title}</h1>
        <p>${copy}</p>
      </div>
      <div class="heading-status">
        <span class="status-pill green">${badge}</span>
        <span class="signal-chip">Live telemetry</span>
      </div>
    </header>
  `;
}

function renderSectionCopyright(sectionName) {
  return `
    <footer class="section-copyright" aria-label="Copyright ${escapeHtml(sectionName)}">
      <span>${COPYRIGHT_TEXT}</span>
    </footer>
  `;
}

function renderMetrics() {
  const kpis = state.overview.kpis;
  const items = [
    ["Zonas piloto", kpis.zones, "San Lorenzo", "01"],
    ["Riesgo promedio", kpis.avgRisk, "score territorial", "02"],
    ["Alertas activas", kpis.activeAlerts, "triage operativo", "03"],
    ["Capas activas", kpis.activeLayers, "Space Data + GIS", "04"],
    ["Jobs satelitales", kpis.conaeJobs, "Radar SAR", "05"],
    ["Reportes locales", kpis.communityReports, "validación comunitaria", "06"],
    ["Zonas críticas", kpis.criticalZones, "requieren revisión", "07"],
    ["Pipeline abierto", kpis.openPipeline, "procesamiento", "08"]
  ];
  return `<section class="grid-4 metric-deck">${items
    .map(
      ([label, value, hint, index]) => `
        <article class="metric-card">
          <span>${label}</span>
          <strong>${value}</strong>
          <em>${hint}</em>
          <small>${index}</small>
        </article>`
    )
    .join("")}</section>`;
}

function renderMap() {
  const selected = zoneById(state.selectedZone);
  const activeLayers = state.layers.filter((layer) => layer.enabled).length;
  const zoneNodes = state.zones
    .map((zone) => {
      const geo = zoneGeo[zone.id] || { lon: -65.42, lat: -24.78, label: zone.type };
      const point = projectGeoPoint(geo);
      const labelX = clamp(point.x + (geo.dx || 0), 14, 86);
      const labelY = clamp(point.y + (geo.dy || 0), 10, 90);
      const leaderLength = Math.hypot(labelX - point.x, labelY - point.y).toFixed(2);
      const leaderAngle = Math.atan2(labelY - point.y, labelX - point.x) * (180 / Math.PI);
      return `
        <span class="map-leader" style="--x:${point.x};--y:${point.y};--len:${leaderLength};--angle:${leaderAngle.toFixed(2)}deg;--line:${riskColor(zone)}"></span>
        <span class="risk-dot" style="--x:${point.x};--y:${point.y};--dot:${riskColor(zone)}"></span>
        <button class="map-zone ${zone.id === state.selectedZone ? "is-selected" : ""}" type="button" data-zone="${zone.id}" style="--x:${labelX};--y:${labelY}">
          <span>${escapeHtml(zone.name)}</span>
          <small>${geo.label} · ${zone.riskScore}</small>
        </button>`;
    })
    .join("");
  return `
    <div class="salta-observatory">
      <div class="map-hud">
        <span>Provincia de Salta · ARG</span>
        <span>Centroide -24.30, -64.81</span>
        <span>${activeLayers} capas activas</span>
      </div>
      <div class="map-stage">
        <div class="map-particles">${renderMapParticles()}</div>
        <div class="orbital-ring ring-one"></div>
        <div class="orbital-ring ring-two"></div>
        <svg class="salta-svg" viewBox="0 0 100 100" role="img" aria-label="Mapa real de la provincia de Salta, Argentina">
          <defs>
            <clipPath id="salta-clip"><path d="${SALTA_MAP_PATH}"></path></clipPath>
            <linearGradient id="salta-terrain" x1="8%" y1="12%" x2="92%" y2="94%">
              <stop offset="0%" stop-color="#b9ff6a" stop-opacity="0.96"></stop>
              <stop offset="44%" stop-color="#23d3a2" stop-opacity="0.78"></stop>
              <stop offset="100%" stop-color="#1c7cff" stop-opacity="0.58"></stop>
            </linearGradient>
            <filter id="map-glow">
              <feGaussianBlur stdDeviation="1.2" result="blur"></feGaussianBlur>
              <feMerge>
                <feMergeNode in="blur"></feMergeNode>
                <feMergeNode in="SourceGraphic"></feMergeNode>
              </feMerge>
            </filter>
          </defs>
          <g class="svg-grid">
            <path d="M14 12H96M8 28H91M4 44H86M2 60H82M6 76H74M26 2V96M42 0V99M58 0V98M74 0V92M90 0V80"></path>
          </g>
          <path class="salta-shadow" d="${SALTA_MAP_PATH}"></path>
          <path class="salta-shape" d="${SALTA_MAP_PATH}"></path>
          <g clip-path="url(#salta-clip)">
            <circle class="heat-field heat-a" cx="34" cy="43" r="24"></circle>
            <circle class="heat-field heat-b" cx="63" cy="61" r="21"></circle>
            <circle class="heat-field heat-c" cx="77" cy="14" r="17"></circle>
            <path class="terrain-ridge ridge-a" d="M18 70C30 56 32 42 43 30C52 20 59 10 73 2"></path>
            <path class="terrain-ridge ridge-b" d="M32 90C43 76 55 70 64 57C76 40 81 23 99 10"></path>
            <path class="river-trace" d="M73 4C67 18 68 27 61 37C53 49 43 49 35 58C28 66 21 66 6 72"></path>
            <path class="sar-sweep" d="M-4 18C23 35 39 52 51 76C58 91 70 98 92 106"></path>
          </g>
          <path class="salta-border" d="${SALTA_MAP_PATH}"></path>
        </svg>
        <div class="satellite-pass pass-a"></div>
        <div class="satellite-pass pass-b"></div>
        ${zoneNodes}
        <div class="map-scan"></div>
      </div>
      <div class="telemetry-strip">
        ${telemetryTags.map((tag) => `<span>${tag}</span>`).join("")}
      </div>
      <div class="map-footer">
        <strong>${escapeHtml(selected.name)}</strong>
        <span>${escapeHtml(selected.summary)}</span>
      </div>
    </div>
  `;
}

function renderZoneDetail() {
  const zone = zoneById(state.selectedZone);
  const variables = [
    ["NDVI", Math.round(zone.variables.ndvi * 100), "#8ff06a"],
    ["NDWI", Math.round(zone.variables.ndwi * 100), "#36d7ff"],
    ["LST", Math.round(zone.variables.lst), "#ff9f45"],
    ["SAR humedad", zone.variables.sarMoisture, "#a78bff"],
    ["Presión urbana", zone.variables.urbanPressure, "#ffd166"],
    ["Exposición salud", zone.variables.healthExposure, "#ff5d52"]
  ];
  return `
    <aside class="panel zone-detail">
      <div class="panel-header">
        <div>
          <p class="eyebrow">Zona seleccionada</p>
          <h3>${escapeHtml(zone.name)}</h3>
        </div>
        <span class="${riskBadge(zone.riskLevel)}">${zone.riskLevel.toUpperCase()}</span>
      </div>
      <div class="metric-row">
        <div class="score-ring" style="--score:${zone.riskScore}%;--score-color:${riskColor(zone)}">
          <span>${zone.riskScore}</span>
        </div>
        <div>
          <strong>${escapeHtml(zone.recommendedRoute)}</strong>
          <p>${escapeHtml(zone.summary)}</p>
        </div>
      </div>
      <div class="factor-list">
        ${variables
          .map(
            ([label, value, color]) => `
              <div>
                <span>${label}</span>
                <b><i style="--w:${Math.min(value, 100)}%;--bar:${color}"></i></b>
                <em>${value}%</em>
              </div>`
          )
          .join("")}
      </div>
      <ol class="timeline">
        ${zone.recommendations.map((item) => `<li>${escapePublic(item)}</li>`).join("")}
      </ol>
    </aside>
  `;
}

function renderOverview() {
  const approval = state.overview.settings.approval;
  return `
    ${renderHeading(
      "Observatorio S.A.V.I.A",
      "Panel operativo para transformar datos satelitales, ambientales, climáticos, territoriales y comunitarios en decisiones preventivas.",
      `Integracion satelital: ${publicStatus(approval.status)}`
    )}
    ${renderMetrics()}
    <section class="dashboard-grid">
      <article class="panel map-panel">
        <div class="panel-header">
          <div>
            <p class="eyebrow">Mapa real · piloto</p>
            <h3>Salta, Argentina</h3>
          </div>
          <span class="source-tag">IGN/Georef + Space Data + GIS</span>
        </div>
        ${renderMap()}
      </article>
      ${renderZoneDetail()}
    </section>
    <section class="grid-2">
      <article class="panel">
        <div class="panel-header"><div><p class="eyebrow">Capas activas</p><h3>Space Data + GIS</h3></div></div>
        <div class="layer-list">
          ${state.layers
            .map(
              (layer) => `
                <label class="table-row">
                  <div>
                    <strong>${escapePublic(layer.name)}</strong>
                    <span>${escapePublic(layer.source)} · ${escapePublic(layer.type)} · confianza ${layer.confidence}%</span>
                  </div>
                  <input type="checkbox" data-layer-toggle="${layer.id}" ${layer.enabled ? "checked" : ""} />
                </label>`
            )
            .join("")}
        </div>
      </article>
      <article class="panel">
        <div class="panel-header"><div><p class="eyebrow">Alertas abiertas</p><h3>Lectura preventiva</h3></div></div>
        <ol class="timeline">
          ${state.alerts
            .slice(0, 4)
            .map((alert) => `<li><strong>${alert.severity} · ${escapeHtml(alert.title)}</strong><br />${escapeHtml(alert.zone?.name || "")} · ${escapeHtml(alert.summary)}</li>`)
            .join("")}
        </ol>
      </article>
    </section>
    ${renderSectionCopyright("Observatorio")}
  `;
}

function renderConae() {
  const approval = state.overview.settings.approval;
  return `
    ${renderHeading(
      "Pipeline satelital / SAR",
      "Módulo preparado para recibir imágenes satelitales y radar SAR, procesarlas y publicar variables en el dashboard.",
      "Integracion lista"
    )}
    <section class="grid-3">
      <article class="panel">
        <p class="eyebrow">Integracion</p>
        <h3>${escapePublic(approval.provider)}</h3>
        <p>${escapePublic(approval.scope)}</p>
        <span class="status-pill green">${escapeHtml(publicStatus(approval.status))}</span>
      </article>
      <article class="panel">
        <p class="eyebrow">Próximo hito</p>
        <h3>Onboarding técnico</h3>
        <p>${escapePublic(approval.nextMilestone)}</p>
      </article>
      <article class="panel">
        <p class="eyebrow">Pipeline</p>
        <h3>Ingesta + preproceso + scoring</h3>
        <p>El backend expone endpoints para registrar productos, correr procesamiento demo y actualizar capas.</p>
      </article>
    </section>
    <section class="grid-2">
      <article class="panel">
        <div class="panel-header">
          <div><p class="eyebrow">Jobs satelitales</p><h3>Productos configurados</h3></div>
          <button class="small-button" type="button" data-run-pipeline>Ejecutar demo</button>
        </div>
        <div class="layer-list">
          ${state.conaeJobs
            .map(
              (job) => `
              <div class="table-row">
                <div>
                  <strong>${escapePublic(job.name)}</strong>
                  <span>${escapePublic(job.sensor)} · ${escapePublic(job.productType)} · ${escapeHtml(zoneById(job.zoneId).name)}</span>
                  <span>Última corrida: ${formatDate(job.lastRun)} · Próxima: ${formatDate(job.nextRun)}</span>
                </div>
                <button class="small-button" type="button" data-run-conae-job="${job.id}">Correr</button>
              </div>`
            )
            .join("")}
        </div>
      </article>
      <form class="panel" id="conae-job-form">
        <div class="panel-header"><div><p class="eyebrow">Nuevo producto</p><h3>Registrar job satelital</h3></div></div>
        <div class="form-grid">
          <label>Nombre<input name="name" value="SAOCOM evento crítico" required /></label>
          <label>Sensor<input name="sensor" value="SAOCOM" required /></label>
          <label class="full">Producto<input name="productType" value="SAR L-band humedad/inundabilidad" required /></label>
          <label>Zona<select name="zoneId">${zoneOptions()}</select></label>
          <label>Cadencia<input name="cadence" value="bajo demanda" /></label>
        </div>
        <button class="primary-button" type="submit">Crear job</button>
      </form>
    </section>
    ${renderSectionCopyright("Datos satelitales")}
  `;
}

function renderRisk() {
  return `
    ${renderHeading(
      "Modelo de riesgo ambiental-sanitario",
      state.overview.settings.riskFormula,
      "Scoring multicriterio"
    )}
    <section class="grid-4">
      ${state.zones
        .map(
          (zone) => `
          <article class="zone-card">
            <div class="panel-header">
              <h3>${escapeHtml(zone.name)}</h3>
              <span class="${riskBadge(zone.riskLevel)}">${zone.riskScore}</span>
            </div>
            <p>${escapeHtml(zone.summary)}</p>
            <span class="status-pill">${escapeHtml(zone.type)}</span>
          </article>`
        )
        .join("")}
    </section>
    <section class="panel">
      <div class="panel-header"><div><p class="eyebrow">Variables críticas</p><h3>Lectura por zona</h3></div></div>
      <div class="layer-list">
        ${state.zones
          .map(
            (zone) => `
            <div class="table-row">
              <div>
                <strong>${escapeHtml(zone.name)}</strong>
                <span>NDVI ${zone.variables.ndvi} · NDWI ${zone.variables.ndwi} · LST ${zone.variables.lst} C · SAR ${zone.variables.sarMoisture}% · exposición ${zone.variables.healthExposure}%</span>
              </div>
              <button class="small-button" type="button" data-zone="${zone.id}">Ver mapa</button>
            </div>`
          )
          .join("")}
      </div>
    </section>
    ${renderSectionCopyright("Riesgo territorial")}
  `;
}

function renderAlerts() {
  return `
    ${renderHeading("Alertas tempranas", "Simulación operativa para municipio, ambiente, salud pública u organización.", "Revisión humana requerida")}
    <section class="grid-2">
      <form class="panel" id="alert-form">
        <div class="panel-header"><div><p class="eyebrow">Nueva alerta</p><h3>Crear evento</h3></div></div>
        <div class="form-grid">
          <label>Zona<select name="zoneId">${zoneOptions()}</select></label>
          <label>Severidad<select name="severity"><option>R2</option><option selected>R3</option><option>R4</option><option>R5</option></select></label>
          <label>Tipo<input name="type" value="riesgo ambiental-sanitario" /></label>
          <label>Título<input name="title" value="Alerta preventiva territorial" /></label>
          <label class="full">Resumen<textarea name="summary" rows="4">Evento creado desde el dashboard S.A.V.I.A con datos multifuente.</textarea></label>
        </div>
        <button class="primary-button" type="submit">Crear alerta</button>
      </form>
      <article class="panel">
        <div class="panel-header"><div><p class="eyebrow">Eventos activos</p><h3>Cola de triage</h3></div></div>
        <div class="layer-list">
          ${state.alerts
            .map(
              (alert) => `
              <div class="table-row">
                <div>
                  <strong>${alert.severity} · ${escapeHtml(alert.title)}</strong>
                  <span>${escapeHtml(alert.zone?.name || "")} · ${escapeHtml(alert.status)} · ${escapeHtml(alert.summary)}</span>
                </div>
                <button class="small-button" type="button" data-close-alert="${alert.id}">Cerrar</button>
              </div>`
            )
            .join("")}
        </div>
      </article>
    </section>
    ${renderSectionCopyright("Alertas")}
  `;
}

function renderReportDoc(report = state.reports[0]) {
  if (!report) return `<p>No hay reportes generados todavía.</p>`;
  return `
    <div class="report-doc">
      <h3>${escapePublic(report.title)}</h3>
      <span class="${report.severity === "R4" ? "badge red" : "badge amber"}">${report.severity}</span>
      <p>${escapePublic(report.summary)}</p>
      <strong>Evidencia</strong>
      <ul>${(report.evidence || []).map((item) => `<li>${escapePublic(item)}</li>`).join("")}</ul>
      <strong>Recomendaciones</strong>
      <ul>${(report.recommendations || []).map((item) => `<li>${escapePublic(item)}</li>`).join("")}</ul>
    </div>
  `;
}

function renderReports() {
  return `
    ${renderHeading("Reportes IA", "Informes automáticos con hallazgos, evidencia, recomendación y trazabilidad de fuentes.", "IA generativa demo")}
    <section class="grid-2">
      <form class="panel" id="report-form">
        <div class="panel-header"><div><p class="eyebrow">Generador</p><h3>Nuevo reporte</h3></div></div>
        <div class="form-grid">
          <label>Zona<select name="zoneId">${zoneOptions()}</select></label>
          <label>Evento<select name="eventType"><option>riesgo hídrico-sanitario</option><option>incendio y humo</option><option>calor extremo</option><option>dengue ambiental</option><option>degradación ambiental</option></select></label>
        </div>
        <button class="primary-button" type="submit">Generar reporte IA</button>
      </form>
      <article class="panel">${renderReportDoc()}</article>
    </section>
    <section class="panel">
      <div class="panel-header"><div><p class="eyebrow">Historial</p><h3>Reportes generados</h3></div></div>
      <div class="report-list">
        ${state.reports
          .map(
            (report) => `
              <article>
                <div class="panel-header">
                  <div><h4>${escapePublic(report.title)}</h4><p>${formatDate(report.createdAt)} · ${escapePublic(report.createdBy)}</p></div>
                  <button class="small-button" type="button" data-export-report="${report.id}">Exportar</button>
                </div>
              </article>`
          )
          .join("")}
      </div>
    </section>
    ${renderSectionCopyright("Reportes IA")}
  `;
}

function renderCommunity() {
  return `
    ${renderHeading("Validación comunitaria", "Reportes locales georreferenciados como capa de evidencia complementaria.", "Participación trazable")}
    <section class="grid-2">
      <form class="panel" id="community-form">
        <div class="panel-header"><div><p class="eyebrow">Nuevo reporte local</p><h3>Cargar evidencia</h3></div></div>
        <div class="form-grid">
          <label>Zona<select name="zoneId">${zoneOptions()}</select></label>
          <label>Categoría<select name="category"><option>Agua estancada</option><option>Humo visible</option><option>Tala o desmonte</option><option>Calor urbano</option><option>Observación ambiental</option></select></label>
          <label>Confianza<input name="confidence" type="number" min="40" max="95" value="78" /></label>
          <label class="full">Descripción<textarea name="description" rows="4" required>Observación local para validar señal satelital.</textarea></label>
        </div>
        <button class="primary-button" type="submit">Cargar reporte</button>
      </form>
      <article class="panel">
        <div class="panel-header"><div><p class="eyebrow">Reportes</p><h3>Evidencia local</h3></div></div>
        <div class="layer-list">
          ${state.communityReports
            .map(
              (report) => `
              <div class="table-row">
                <div>
                  <strong>${escapeHtml(report.category)}</strong>
                  <span>${escapeHtml(zoneById(report.zoneId).name)} · ${report.confidence}% · ${escapeHtml(report.status)}</span>
                  <span>${escapeHtml(report.description)}</span>
                </div>
              </div>`
            )
            .join("")}
        </div>
      </article>
    </section>
    ${renderSectionCopyright("Comunidad")}
  `;
}

function renderAdmin() {
  if (state.user?.role !== "admin") {
    return `
      ${renderHeading("Gestion", "Esta vista requiere un rol habilitado.", "Acceso restringido")}
      ${renderSectionCopyright("Gestion")}
    `;
  }
  const approval = state.overview.settings.approval;
  return `
    ${renderHeading("Panel de gestion", "Usuarios, configuracion, auditoria y gobernanza del MVP.", "Gestion activa")}
    <section class="admin-grid">
      <article class="panel">
        <div class="panel-header">
          <div><p class="eyebrow">Gobernanza</p><h3>${escapePublic(approval.provider)}</h3></div>
          <button class="small-button" type="button" data-credentials-ready>Configurar integracion</button>
        </div>
        <p>${escapePublic(approval.scope)}</p>
        <span class="status-pill green">${escapeHtml(publicStatus(approval.status))}</span>
      </article>
      <form class="panel" id="user-form">
        <div class="panel-header"><div><p class="eyebrow">Usuarios</p><h3>Crear acceso</h3></div></div>
        <div class="form-grid">
          <label>Nombre<input name="name" required /></label>
          <label>Email<input name="email" type="email" required /></label>
          <label>Rol<select name="role"><option value="operator">operacion</option><option value="partner">integracion</option><option value="admin">gestion</option></select></label>
          <label>Clave temporal<input name="password" type="password" autocomplete="new-password" /></label>
        </div>
        <button class="primary-button" type="submit">Crear usuario</button>
      </form>
    </section>
    <section class="grid-2">
      <article class="panel">
        <div class="panel-header"><div><p class="eyebrow">Usuarios activos</p><h3>Roles</h3></div></div>
        <div class="layer-list">
          ${state.users.map((user) => `<div class="table-row"><div><strong>${escapePublic(user.name)}</strong><span>${escapePublic(user.email)} · ${escapePublic(user.role)} · ${escapePublic(user.status)}</span></div></div>`).join("")}
        </div>
      </article>
      <article class="panel">
        <div class="panel-header"><div><p class="eyebrow">Auditoría</p><h3>Últimos eventos</h3></div></div>
        <div class="audit-list">
          ${state.audit.slice(0, 8).map((item) => `<article><strong>${escapePublic(item.action)}</strong><p>${escapePublic(item.actor)} · ${formatDate(item.createdAt)} · ${escapePublic(item.detail)}</p></article>`).join("")}
        </div>
      </article>
    </section>
    ${renderSectionCopyright("Gestion")}
  `;
}

async function refreshAndRender(message) {
  await loadData();
  render();
  if (message) showToast(message);
}

async function handleSubmit(event) {
  const form = event.target;
  if (form.id === "login-form") {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(form));
    const session = await api("/api/auth/login", { method: "POST", body: data });
    state.token = session.token;
    state.user = session.user;
    localStorage.setItem("savia.token", state.token);
    await loadData();
    render();
    showToast("Sesión iniciada.");
    return;
  }

  if (form.id === "alert-form") {
    event.preventDefault();
    await api("/api/alerts", { method: "POST", body: Object.fromEntries(new FormData(form)) });
    await refreshAndRender("Alerta creada.");
    return;
  }

  if (form.id === "report-form") {
    event.preventDefault();
    const body = Object.fromEntries(new FormData(form));
    state.selectedZone = body.zoneId;
    await api("/api/reports/generate", { method: "POST", body });
    await refreshAndRender("Reporte IA generado.");
    return;
  }

  if (form.id === "community-form") {
    event.preventDefault();
    await api("/api/community-reports", { method: "POST", body: Object.fromEntries(new FormData(form)) });
    await refreshAndRender("Reporte comunitario cargado.");
    return;
  }

  if (form.id === "conae-job-form") {
    event.preventDefault();
    await api("/api/admin/conae-jobs", { method: "POST", body: Object.fromEntries(new FormData(form)) });
    await refreshAndRender("Job satelital creado.");
    return;
  }

  if (form.id === "user-form") {
    event.preventDefault();
    await api("/api/admin/users", { method: "POST", body: Object.fromEntries(new FormData(form)) });
    await refreshAndRender("Usuario creado.");
  }
}

async function handleClick(event) {
  const target = event.target.closest("button");
  if (!target) return;

  if (target.dataset.view) {
    state.activeView = target.dataset.view;
    render();
    return;
  }

  if (target.dataset.zone) {
    state.selectedZone = target.dataset.zone;
    state.activeView = "overview";
    render();
    return;
  }

  if (target.id === "logout-button") {
    logout();
    return;
  }

  if (target.id === "quick-pipeline" || target.dataset.runPipeline !== undefined) {
    await api("/api/pipeline/run-demo", {
      method: "POST",
      body: { zoneId: state.selectedZone, source: "radar SAR + demo multifuente" }
    });
    await refreshAndRender("Pipeline ejecutado y score actualizado.");
    return;
  }

  if (target.id === "quick-report") {
    await api("/api/reports/generate", {
      method: "POST",
      body: { zoneId: state.selectedZone, eventType: zoneById(state.selectedZone).type }
    });
    state.activeView = "reports";
    await refreshAndRender("Reporte IA generado.");
    return;
  }

  if (target.dataset.runConaeJob) {
    await api(`/api/admin/conae-jobs/${target.dataset.runConaeJob}`, {
      method: "PATCH",
      body: { runNow: true }
    });
    await refreshAndRender("Job satelital procesado en modo demo.");
    return;
  }

  if (target.dataset.closeAlert) {
    await api(`/api/alerts/${target.dataset.closeAlert}`, { method: "PATCH", body: { status: "closed" } });
    await refreshAndRender("Alerta cerrada.");
    return;
  }

  if (target.dataset.exportReport) {
    const report = state.reports.find((item) => item.id === target.dataset.exportReport);
    const text = [
      report.title,
      report.summary,
      "Evidencia:",
      ...(report.evidence || []),
      "Recomendaciones:",
      ...(report.recommendations || [])
    ].join("\n");
    const blob = new Blob([text], { type: "text/plain;charset=utf-8" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `${report.id}.txt`;
    link.click();
    URL.revokeObjectURL(link.href);
    showToast("Reporte exportado.");
    return;
  }

  if (target.dataset.credentialsReady !== undefined) {
    await api("/api/admin/settings", {
      method: "PATCH",
      body: { approval: { status: "credenciales recibidas", nextMilestone: "Automatizar ingesta satelital y calibrar productos SAR." } }
    });
    await refreshAndRender("Estado de integracion actualizado.");
  }
}

async function handleChange(event) {
  const target = event.target;
  if (target.dataset.layerToggle) {
    await api(`/api/layers/${target.dataset.layerToggle}`, {
      method: "PATCH",
      body: { enabled: target.checked }
    });
    await refreshAndRender("Capa actualizada.");
  }
}

function initAmbientCanvas() {
  const canvas = document.getElementById("ambient-canvas");
  if (!canvas || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const context = canvas.getContext("2d");
  const particles = Array.from({ length: 120 }, (_, index) => ({
    x: pseudoRandom(index, 31),
    y: pseudoRandom(index, 43),
    vx: (pseudoRandom(index, 59) - 0.5) * 0.0009,
    vy: (pseudoRandom(index, 71) - 0.5) * 0.00075,
    radius: 0.7 + pseudoRandom(index, 83) * 2.2,
    hue: index % 5
  }));
  let width = 0;
  let height = 0;
  let dpr = 1;

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    context.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function draw(time = 0) {
    context.clearRect(0, 0, width, height);
    context.globalCompositeOperation = "lighter";

    particles.forEach((particle, index) => {
      particle.x = (particle.x + particle.vx + 1) % 1;
      particle.y = (particle.y + particle.vy + 1) % 1;
      const x = particle.x * width;
      const y = particle.y * height;
      const pulse = 0.5 + Math.sin(time * 0.0012 + index) * 0.5;
      const palette = [
        `rgba(51, 218, 255, ${0.16 + pulse * 0.18})`,
        `rgba(143, 240, 106, ${0.14 + pulse * 0.16})`,
        `rgba(255, 209, 102, ${0.12 + pulse * 0.13})`,
        `rgba(167, 139, 255, ${0.1 + pulse * 0.12})`,
        `rgba(255, 93, 82, ${0.08 + pulse * 0.1})`
      ];
      context.beginPath();
      context.fillStyle = palette[particle.hue];
      context.arc(x, y, particle.radius + pulse * 0.9, 0, Math.PI * 2);
      context.fill();

      if (index % 4 === 0) {
        const next = particles[(index + 19) % particles.length];
        const nx = next.x * width;
        const ny = next.y * height;
        const distance = Math.hypot(nx - x, ny - y);
        if (distance < 190) {
          context.strokeStyle = `rgba(51, 218, 255, ${0.09 * (1 - distance / 190)})`;
          context.lineWidth = 1;
          context.beginPath();
          context.moveTo(x, y);
          context.lineTo(nx, ny);
          context.stroke();
        }
      }
    });

    context.globalCompositeOperation = "source-over";
    requestAnimationFrame(draw);
  }

  resize();
  window.addEventListener("resize", resize);
  requestAnimationFrame(draw);
}

document.addEventListener("submit", (event) => {
  handleSubmit(event).catch((error) => showToast(error.message));
});

document.addEventListener("click", (event) => {
  handleClick(event).catch((error) => showToast(error.message));
});

document.addEventListener("change", (event) => {
  handleChange(event).catch((error) => showToast(error.message));
});

initAmbientCanvas();
bootstrapSession();
