# Deploy en Render - S.A.V.I.A

Copyright (c) 2026 S.A.V.I.A. Todos los derechos reservados.

## 1. Resumen de deploy

Copyright (c) 2026 S.A.V.I.A. Todos los derechos reservados.

Este documento resume lo necesario para desplegar el MVP de S.A.V.I.A en Render como un **Web Service Node.js**.

Configuracion esperada:

| Item | Valor recomendado |
| --- | --- |
| Plataforma | Render |
| Tipo de servicio | Web Service |
| Runtime | Node |
| Build Command | `npm install` |
| Start Command | `npm start` |
| Health Check Path | `/api/health` |
| Puerto | Render usa `PORT`; el backend ya usa `process.env.PORT` |
| Host | `0.0.0.0` |
| Persistencia actual | `data/db.json` |

El backend ya esta preparado para Render porque `server.js` usa:

```js
const PORT = Number(process.env.PORT || 4175);
```

Render exige que el servicio HTTP escuche en `0.0.0.0` y use el puerto definido por la variable `PORT`, por lo que no hay que hardcodear `4175` ni `127.0.0.1` en produccion.

## 2. Checklist previo

Copyright (c) 2026 S.A.V.I.A. Todos los derechos reservados.

Antes de crear el servicio en Render, verificar:

- El repositorio esta subido a GitHub, GitLab o Bitbucket.
- `package.json` tiene `"start": "node server.js"`.
- `npm run check` pasa localmente.
- No se suben secretos reales al repositorio.
- `data/db.json` no contiene informacion sensible de produccion.
- Las credenciales demo se reemplazan o se rotan antes de una demo publica.
- Las variables CONAE/SAOCOM se cargan como environment variables, nunca dentro del codigo.

Comando local recomendado:

```powershell
npm.cmd run check
```

## 3. Crear el Web Service

Copyright (c) 2026 S.A.V.I.A. Todos los derechos reservados.

En Render:

1. Crear un nuevo **Web Service**.
2. Conectar el repositorio de S.A.V.I.A.
3. Seleccionar runtime **Node**.
4. Configurar:

| Campo Render | Valor |
| --- | --- |
| Root Directory | Vacio si el repo apunta a la raiz del proyecto |
| Build Command | `npm install` |
| Start Command | `npm start` |
| Instance Type | Free para demo simple; paid si se necesita disco persistente |
| Health Check Path | `/api/health` |

Cuando el deploy termine, Render publicara una URL del tipo:

```text
https://nombre-del-servicio.onrender.com
```

## 4. Variables de entorno

Copyright (c) 2026 S.A.V.I.A. Todos los derechos reservados.

Variables minimas recomendadas:

| Variable | Obligatoria | Uso |
| --- | --- | --- |
| `NODE_ENV` | Recomendada | Usar `production` |
| `HOST` | Si en Render | Usar `0.0.0.0` |
| `PORT` | Si se define manualmente | Usar `10000` o el valor configurado en Render |
| `SAVIA_SECRET` | Si | Firma de tokens demo |
| `SAVIA_DATA_FILE` | Recomendada si hay disco | Ruta persistente para `db.json` |
| `SAVIA_SATELLITE_MODE` | Recomendada | `demo`, `credentialed`, `production` |
| `SAVIA_CONAE_ENDPOINT` | Cuando haya credenciales | Endpoint base CONAE/SAOCOM |
| `SAVIA_CONAE_API_KEY` | Cuando haya credenciales | API key o token CONAE |
| `SAVIA_CONAE_SCENE_CATALOG_URL` | Opcional | Catalogo de escenas |
| `SAVIA_CONAE_PRODUCT_DELIVERY_URL` | Opcional | Descarga/entrega de productos |
| `SAVIA_SATELLITE_TIMEOUT_MS` | Opcional | Timeout de integracion satelital |

Ejemplo:

```text
NODE_ENV=production
HOST=0.0.0.0
PORT=10000
SAVIA_SECRET=generar-un-secreto-largo-y-unico
SAVIA_SATELLITE_MODE=demo
SAVIA_SATELLITE_TIMEOUT_MS=15000
```

Cuando lleguen credenciales:

```text
SAVIA_SATELLITE_MODE=credentialed
SAVIA_CONAE_ENDPOINT=https://...
SAVIA_CONAE_API_KEY=...
SAVIA_CONAE_SCENE_CATALOG_URL=https://...
SAVIA_CONAE_PRODUCT_DELIVERY_URL=https://...
```

No cargar `SAVIA_CONAE_API_KEY` en archivos `.js`, `.json`, `.md`, screenshots ni documentos compartidos.

## 5. Persistencia de datos

Copyright (c) 2026 S.A.V.I.A. Todos los derechos reservados.

El MVP actual persiste datos en:

```text
data/db.json
```

Consideracion critica en Render:

- En servicios sin disco persistente, los cambios escritos en el filesystem pueden perderse entre deploys o reinicios.
- Para una demo estatica, `data/db.json` puede funcionar como semilla.
- Para una demo operativa con altas, alertas, reportes o jobs persistentes, usar **Persistent Disk** o migrar a base de datos.

Opcion con disco persistente:

1. Crear un Persistent Disk en el servicio Render.
2. Montarlo, por ejemplo, en:

```text
/var/data
```

3. Cargar:

```text
SAVIA_DATA_FILE=/var/data/db.json
```

4. Copiar una semilla inicial de `data/db.json` a `/var/data/db.json` antes del primer uso real.

Nota: si no se copia la semilla inicial al disco, el backend no va a encontrar la base JSON esperada.

## 6. Build y start commands

Copyright (c) 2026 S.A.V.I.A. Todos los derechos reservados.

Render deberia usar:

```text
Build Command: npm install
Start Command: npm start
```

No usar:

```text
node app.js
```

Porque `app.js` es frontend del dashboard, no el servidor.

El servidor real es:

```text
server.js
```

## 7. Health check

Copyright (c) 2026 S.A.V.I.A. Todos los derechos reservados.

Configurar en Render:

```text
/api/health
```

Respuesta esperada:

```json
{
  "ok": true,
  "name": "S.A.V.I.A",
  "provider": "CONAE Argentina",
  "status": "aprobado",
  "time": "..."
}
```

Si este endpoint no responde, revisar:

- Start Command.
- Variables de entorno.
- Que el servicio escuche `process.env.PORT`.
- Que `SAVIA_DATA_FILE` exista si se configuro.
- Logs de Render.

## 8. Integracion satelital CONAE/SAOCOM

Copyright (c) 2026 S.A.V.I.A. Todos los derechos reservados.

El MVP ya expone un endpoint de readiness:

```text
GET /api/integrations/satellite/readiness
```

Este endpoint:

- Verifica si las variables de credenciales estan configuradas.
- No expone secretos.
- Lista sensores y productos configurados.
- Expone el contrato de pipeline listo para reemplazar la simulacion.

Validacion recomendada despues de cargar credenciales:

1. Iniciar sesion como admin o partner CONAE.
2. Consultar `/api/integrations/satellite/readiness`.
3. Confirmar:

```json
{
  "credentialsReady": true
}
```

4. Ejecutar un job desde **CONAE / Datos**.
5. Revisar que el pipeline registre `integrationMode`.

Mientras no haya credenciales reales, el sistema debe operar en modo demo.

## 9. Seguridad

Copyright (c) 2026 S.A.V.I.A. Todos los derechos reservados.

Antes de publicar una URL real:

- Cambiar `SAVIA_SECRET`.
- Rotar contrasenas demo.
- No usar la API key CONAE en el cliente.
- No exponer `data/db.json`.
- Verificar que `/data/db.json`, `/data%5Cdb.json` y `/server.js` no sean accesibles.
- Mantener `SAVIA_CONAE_API_KEY` solo en Environment Variables de Render.
- Evitar cargar datos personales reales en reportes comunitarios hasta tener politica de privacidad.

El MVP tiene autenticacion demo. Para produccion, considerar:

- Usuarios reales con reset de contrasena.
- Sesiones con expiracion y rotacion.
- HTTPS gestionado por Render.
- Auditoria ampliada.
- Rate limiting.
- Politicas de privacidad y tratamiento de datos.

## 10. Pruebas antes y despues del deploy

Copyright (c) 2026 S.A.V.I.A. Todos los derechos reservados.

Antes de desplegar:

```powershell
npm.cmd run check
```

Esto ejecuta:

- Validacion sintactica de `server.js`.
- Validacion sintactica de `app.js`.
- Suite regresiva completa.

Despues del deploy, probar en la URL de Render:

| Prueba | Resultado esperado |
| --- | --- |
| `GET /api/health` | `ok: true` |
| Login admin | Acceso al observatorio |
| Observatorio | KPIs y mapa visibles |
| CONAE / Datos | Jobs listados |
| Readiness satelital | No filtra secretos |
| Ejecutar pipeline demo | Crea job y actualiza score |
| Generar reporte IA | Reporte en historial |
| Crear alerta | Alerta visible |
| Cerrar alerta | Estado `closed` |

Si Render no permite ejecutar tests dentro del build por tiempo o plan, correr `npm run check` local antes de hacer push.

## 11. Problemas comunes

Copyright (c) 2026 S.A.V.I.A. Todos los derechos reservados.

### Error: no detecta puerto

Copyright (c) 2026 S.A.V.I.A. Todos los derechos reservados.

Confirmar que el servicio use `process.env.PORT`. Este proyecto ya lo hace.

### Error: `db.json` no existe

Copyright (c) 2026 S.A.V.I.A. Todos los derechos reservados.

Si configuraste `SAVIA_DATA_FILE`, asegurate de que el archivo exista en esa ruta. Para disco persistente, copiar la semilla inicial.

### Cambios que desaparecen

Copyright (c) 2026 S.A.V.I.A. Todos los derechos reservados.

Si usas `data/db.json` sin disco persistente, los cambios pueden perderse. Usar Persistent Disk o migrar a base de datos.

### 401 en endpoints privados

Copyright (c) 2026 S.A.V.I.A. Todos los derechos reservados.

Iniciar sesion y enviar token `Bearer` en `Authorization`.

### 403 en acciones admin

Copyright (c) 2026 S.A.V.I.A. Todos los derechos reservados.

Verificar rol del usuario. Algunas acciones solo aceptan `admin` o `partner`.

## 12. Recomendacion para demo publica

Copyright (c) 2026 S.A.V.I.A. Todos los derechos reservados.

Para una demo externa simple:

- Usar Render Web Service.
- Mantener `SAVIA_SATELLITE_MODE=demo`.
- Cambiar `SAVIA_SECRET`.
- Cambiar contrasenas demo.
- No cargar credenciales reales todavia.
- Usar `data/db.json` como semilla si no importa perder cambios.

Para una demo operativa:

- Usar Persistent Disk o base de datos.
- Configurar `SAVIA_DATA_FILE`.
- Hacer backup del JSON o migrar a PostGIS.
- Registrar credenciales CONAE solo como environment variables.
- Validar `/api/integrations/satellite/readiness`.

## 13. Roadmap recomendado para produccion

Copyright (c) 2026 S.A.V.I.A. Todos los derechos reservados.

Antes de considerar produccion real:

1. Migrar persistencia de `data/db.json` a PostGIS.
2. Implementar usuarios productivos.
3. Sustituir pipeline demo por cliente CONAE/SAOCOM real.
4. Agregar backups.
5. Agregar logs estructurados.
6. Agregar monitoreo.
7. Formalizar privacidad y gobernanza de datos.
8. Validar modelo de riesgo con especialistas.

## 14. Fuentes oficiales consultadas

Copyright (c) 2026 S.A.V.I.A. Todos los derechos reservados.

- Render Web Services: https://render.com/docs/web-services/
- Render Deploys: https://render.com/docs/deploys/
- Render Persistent Disks: https://render.com/docs/disks
- Render Node.js deploy: https://render.com/docs/deploy-node-express-app
- Render Node version: https://render.com/docs/node-version
