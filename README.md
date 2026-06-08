# S.A.V.I.A MVP

Sistema de Analisis y Vigilancia Inteligente Ambiental.

MVP local con backend, panel admin, dashboards, reportes IA, alertas tempranas, capa comunitaria y pipeline satelital preparado para acceso CONAE/SAOCOM.

## Ejecutar

```powershell
npm.cmd start
```

Abrir:

```text
http://127.0.0.1:4175
```

## Credenciales demo

- Admin: `admin@savia.local` / `savia2026`
- Operador: `operador@savia.local` / `operador2026`
- Partner CONAE: `conae@savia.local` / `conae2026`

## Incluye

- Backend Node nativo sin dependencias externas.
- Persistencia local en `data/db.json`.
- Autenticacion demo con token firmado.
- Dashboard territorial para San Lorenzo, Salta.
- Panel CONAE / SAOCOM con jobs de ingesta y procesamiento demo.
- Capas Space Data + GIS activables.
- Modelo inicial de riesgo ambiental-sanitario.
- Alertas tempranas con triage y cierre.
- Reportes IA simulados con exportacion local.
- Reportes comunitarios georreferenciados.
- Panel admin con usuarios, auditoria y estado de aprobacion CONAE.

## Scripts

```powershell
npm.cmd run check
npm.cmd test
npm.cmd start
```

Tambien se puede ejecutar directo:

```powershell
node server.js
```

`npm.cmd run check` ejecuta validacion sintactica de `server.js` y `app.js`, y despues corre la regresion automatizada completa.

## Variables de entorno

El servidor carga `.env` automaticamente si existe. La plantilla versionable esta en `.env.example`.

Variables locales incluidas:

```text
NODE_ENV=development
PORT=4175
HOST=127.0.0.1
SAVIA_SECRET=savia-local-development-secret-change-before-public-demo
SAVIA_DATA_FILE=./data/db.json
SAVIA_SATELLITE_MODE=demo
SAVIA_SATELLITE_TIMEOUT_MS=15000
```

En Render, cargar estas variables desde el panel de Environment y no subir secretos reales al repositorio. Para Web Service, usar `HOST=0.0.0.0`; Render recomienda escuchar el puerto definido por `PORT`.

## Integracion satelital

El backend expone un contrato de readiness para integrar CONAE/SAOCOM cuando lleguen las credenciales:

```text
GET /api/integrations/satellite/readiness
```

Variables esperadas para pasar de demo a integracion credencializada:

```powershell
$env:SAVIA_CONAE_ENDPOINT="https://..."
$env:SAVIA_CONAE_API_KEY="..."
$env:SAVIA_CONAE_SCENE_CATALOG_URL="https://..."          # opcional
$env:SAVIA_CONAE_PRODUCT_DELIVERY_URL="https://..."       # opcional
$env:SAVIA_SATELLITE_TIMEOUT_MS="15000"                   # opcional
```

El endpoint informa si las credenciales estan configuradas sin exponer secretos. Los jobs CONAE y el pipeline ya preservan metadatos de sensor, producto, zona, escena e integracion para reemplazar la simulacion por solicitudes reales.

## Documentacion

- [Documentacion de respaldo](docs/DOCUMENTACION_RESPALDO.md): arquitectura, diagramas, casos de uso, requerimientos funcionales y no funcionales, API, modelo de datos, pruebas, riesgos y roadmap.
- [README de deploy en Render](docs/README_DEPLOY_RENDER.md): checklist de despliegue, variables de entorno, persistencia, health checks, seguridad, pruebas y consideraciones CONAE/SAOCOM.

## Nota tecnica

Los datos actuales son semilla local para demo. Cuando CONAE entregue credenciales, endpoints o paquetes de imagenes/radar, la capa `server.js` puede reemplazar los jobs simulados por ingesta real y conservar la misma interfaz del dashboard.
