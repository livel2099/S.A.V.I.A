# Documentacion de respaldo S.A.V.I.A

## 1. Identificacion del proyecto

**Nombre:** S.A.V.I.A  
**Nombre completo:** Sistema de Analisis y Vigilancia Inteligente Ambiental  
**Tipo:** MVP local de plataforma GovTech / ClimateTech / Space Data  
**Territorio piloto:** San Lorenzo, Salta, Argentina  
**Version documentada:** MVP local con backend Node nativo, dashboard web, persistencia JSON y esquema PostGIS propuesto  
**Fecha:** 2026-06-08

S.A.V.I.A es una plataforma de inteligencia territorial ambiental orientada a transformar datos satelitales, ambientales, climaticos, territoriales y comunitarios en alertas tempranas, reportes accionables y soporte para decision preventiva.

El sistema actual funciona como MVP local. Incluye autenticacion demo, observatorio territorial, modulo CONAE/SAOCOM, capas GIS, modelo inicial de riesgo ambiental-sanitario, alertas, reportes IA simulados, evidencia comunitaria y administracion.

## 2. Objetivo general

Desarrollar una plataforma capaz de integrar datos espaciales, variables ambientales, indicadores sanitarios, reportes comunitarios e inteligencia artificial para anticipar riesgos ambientales y sanitarios, priorizar territorios vulnerables y generar informacion accionable para equipos tecnicos, gobiernos, instituciones ambientales y salud publica.

## 3. Objetivos especificos

- Visualizar zonas territoriales de riesgo en un observatorio operativo.
- Integrar capas satelitales y GIS como SAOCOM SAR, Sentinel-2, Landsat y VIIRS/MODIS.
- Calcular scores de riesgo ambiental-sanitario por zona.
- Ejecutar un pipeline satelital demo preparado para reemplazo por ingesta real.
- Crear, triar y cerrar alertas tempranas.
- Generar reportes IA con evidencia, recomendaciones y trazabilidad.
- Incorporar reportes comunitarios como validacion territorial.
- Administrar usuarios, roles, auditoria y estado de aprobacion CONAE.
- Preparar una futura capa psicosocial con IVP y Mental Health Impact Score.

## 4. Alcance del MVP

### Incluido

- Aplicacion web local servida desde `server.js`.
- Frontend HTML/CSS/JavaScript sin framework.
- Backend Node.js nativo sin dependencias externas.
- Persistencia local en `data/db.json`.
- Esquema SQL inicial para una evolucion PostGIS.
- Autenticacion demo con token firmado.
- Roles: admin, operator, partner.
- Dashboard territorial de San Lorenzo, Salta.
- Mapa visual de la provincia de Salta, Argentina.
- Capas de datos activables.
- Pipeline satelital demo.
- Alertas y reportes IA simulados.
- Reportes comunitarios.
- Auditoria basica de acciones.

### Fuera del alcance actual

- Ingesta real automatizada desde CONAE/SAOCOM.
- Conexion a base de datos PostGIS productiva.
- Procesamiento geoespacial real de escenas satelitales.
- Modelo de IA entrenado o conectado a proveedor externo.
- App movil comunitaria.
- Modulo psicosocial implementado en interfaz.
- Despliegue cloud productivo.
- Gestion avanzada de permisos, organizaciones o multi-tenant.

## 5. Actores principales

| Actor | Descripcion | Responsabilidades |
| --- | --- | --- |
| Administrador S.A.V.I.A | Usuario con control total del MVP | Configuracion, usuarios, auditoria, estado CONAE |
| Operador territorial | Usuario tecnico-operativo | Revisar zonas, crear alertas, generar reportes, cargar evidencia |
| Partner CONAE | Enlace de datos satelitales | Revisar jobs, ejecutar productos, validar pipeline |
| Equipo ambiental | Especialistas de impacto ambiental | Validar amenazas, zonas y recomendaciones |
| Equipo Space Data | Analistas de datos espaciales | Definir variables, fuentes, calidad y productos |
| Equipo IA | Equipo tecnico de modelos | Mejorar scoring, reportes y explicabilidad |
| Comunidad / territorio | Fuente de evidencia local | Reportar observaciones georreferenciadas |
| Salud publica / municipio | Receptor de alertas | Tomar decisiones preventivas |
| Psicologia / factores humanos | Especialistas psicosociales | Definir IVP, alertas psicosociales y MHIS |

## 6. Arquitectura general

```mermaid
flowchart LR
  U[Usuarios] --> UI[Frontend web<br/>index.html + app.js + styles.css]
  UI --> API[Backend Node.js<br/>server.js]
  API --> DB[(Persistencia local<br/>data/db.json)]
  API --> SQL[(Esquema futuro<br/>PostGIS)]
  API --> AUD[Auditoria]

  CONAE[CONAE / SAOCOM] -. futuro .-> API
  SAT[Sentinel / Landsat / VIIRS] -. futuro .-> API
  COM[Reportes comunitarios] --> API
  IA[Motor IA / reglas] -. evolucion .-> API

  API --> REP[Reportes IA]
  API --> ALT[Alertas tempranas]
  API --> RISK[Score de riesgo]
```

## 7. Vista por capas

```mermaid
flowchart TB
  subgraph Presentacion
    P1[Login]
    P2[Observatorio]
    P3[CONAE / Datos]
    P4[Riesgo territorial]
    P5[Alertas]
    P6[Reportes IA]
    P7[Comunidad]
    P8[Admin]
  end

  subgraph Aplicacion
    A1[Autenticacion]
    A2[Gestion de zonas]
    A3[Gestion de capas]
    A4[Pipeline demo]
    A5[Generacion de reportes]
    A6[Gestion de alertas]
    A7[Auditoria]
  end

  subgraph Datos
    D1[data/db.json]
    D2[001_init_postgis.sql]
  end

  Presentacion --> Aplicacion
  Aplicacion --> Datos
```

## 8. Flujo operativo principal

```mermaid
sequenceDiagram
  actor Usuario
  participant UI as Dashboard web
  participant API as Backend Node
  participant DB as data/db.json

  Usuario->>UI: Inicia sesion
  UI->>API: POST /api/auth/login
  API->>DB: Valida usuario demo
  API-->>UI: Token + usuario
  UI->>API: Carga overview, zonas, capas, alertas, reportes
  API->>DB: Lee datos operativos
  API-->>UI: Estado territorial
  Usuario->>UI: Selecciona zona / ejecuta pipeline
  UI->>API: POST /api/pipeline/run-demo
  API->>DB: Crea job y actualiza riesgo demo
  API-->>UI: Job procesado
  Usuario->>UI: Genera reporte IA
  UI->>API: POST /api/reports/generate
  API->>DB: Guarda reporte
  API-->>UI: Reporte con evidencia y recomendaciones
```

## 9. Modulos funcionales

### 9.1 Autenticacion

Permite ingresar al MVP con usuarios demo. El backend genera un token firmado y valida las solicitudes protegidas.

Credenciales actuales:

| Rol | Email | Password |
| --- | --- | --- |
| Admin | `admin@savia.local` | `savia2026` |
| Operador | `operador@savia.local` | `operador2026` |
| Partner CONAE | `conae@savia.local` | `conae2026` |

### 9.2 Observatorio territorial

Vista central para monitorear KPIs, zonas piloto, mapa de Salta, capas activas, alertas abiertas y detalle de zona seleccionada.

Variables visibles:

- NDVI.
- NDWI.
- LST / temperatura superficial.
- Humedad SAR.
- Presion urbana.
- Exposicion sanitaria.

### 9.3 CONAE / Datos

Modulo para registrar y ejecutar jobs satelitales. Actualmente opera en modo demo y queda preparado para reemplazar la simulacion por ingesta real.

Productos considerados:

- SAOCOM SAR L-band.
- Sentinel-2 NDVI multitemporal.
- Landsat LST.
- VIIRS/MODIS focos de calor.
- Reportes comunitarios GPS.

### 9.4 Riesgo territorial

Representa el modelo inicial:

```text
Riesgo = Amenaza ambiental + Exposicion + Vulnerabilidad - Capacidad de respuesta
```

El MVP mantiene un score por zona y un nivel asociado: bajo, medio, alto o critico.

### 9.5 Alertas tempranas

Permite crear eventos por zona, severidad, tipo, titulo y resumen. Las alertas pueden permanecer abiertas, en triage o cerradas.

### 9.6 Reportes IA

Genera reportes automaticos simulados con:

- Titulo.
- Severidad.
- Resumen.
- Evidencia.
- Recomendaciones.
- Usuario creador.
- Fecha.

### 9.7 Comunidad

Permite cargar reportes locales como capa de validacion territorial:

- Zona.
- Categoria.
- Confianza.
- Descripcion.
- Estado.

### 9.8 Administracion

Incluye usuarios, estado de aprobacion CONAE, credenciales recibidas y auditoria.

## 10. Casos de uso

### UC-01 - Iniciar sesion

**Actor principal:** Administrador, operador o partner.  
**Precondicion:** El usuario existe en `data/db.json`.  
**Flujo principal:**

1. El usuario abre la plataforma.
2. Ingresa email y contrasena.
3. El sistema valida credenciales.
4. El sistema genera token de sesion.
5. El usuario accede al dashboard.

**Postcondicion:** La sesion queda activa en el navegador.

### UC-02 - Consultar observatorio territorial

**Actor principal:** Operador territorial.  
**Precondicion:** Usuario autenticado.  
**Flujo principal:**

1. El usuario ingresa a Observatorio.
2. El sistema muestra KPIs generales.
3. El sistema muestra mapa de Salta con zonas piloto.
4. El usuario selecciona una zona.
5. El sistema muestra score, variables y recomendaciones.

**Postcondicion:** El operador cuenta con lectura territorial priorizada.

### UC-03 - Activar o desactivar capas

**Actor principal:** Operador, admin o partner.  
**Precondicion:** Usuario autenticado.  
**Flujo principal:**

1. El usuario visualiza capas disponibles.
2. Activa o desactiva una capa.
3. El sistema actualiza el estado de la capa.
4. El sistema registra el evento en auditoria.

**Postcondicion:** La capa queda disponible o no disponible para el scoring demo.

### UC-04 - Ejecutar pipeline satelital demo

**Actor principal:** Partner CONAE, operador o admin.  
**Precondicion:** Existen zonas y capas configuradas.  
**Flujo principal:**

1. El usuario selecciona una zona.
2. Ejecuta pipeline.
3. El sistema crea un job.
4. El sistema simula ingesta, preproceso, fusion GIS y score.
5. El sistema actualiza jobs y auditoria.

**Postcondicion:** Se registra una corrida de procesamiento demo.

### UC-05 - Crear alerta temprana

**Actor principal:** Operador territorial.  
**Precondicion:** Usuario autenticado.  
**Flujo principal:**

1. El usuario abre Alertas.
2. Selecciona zona, severidad, tipo, titulo y resumen.
3. El sistema crea alerta en estado abierto.
4. El sistema asocia la alerta a la zona.

**Postcondicion:** La alerta queda visible en la cola operativa.

### UC-06 - Cerrar alerta

**Actor principal:** Operador o admin.  
**Precondicion:** Existe una alerta abierta o en triage.  
**Flujo principal:**

1. El usuario selecciona cerrar alerta.
2. El sistema cambia el estado a `closed`.
3. El sistema actualiza auditoria.

**Postcondicion:** La alerta deja de contarse como activa.

### UC-07 - Generar reporte IA

**Actor principal:** Operador, admin o partner.  
**Precondicion:** Existen zonas y datos demo.  
**Flujo principal:**

1. El usuario selecciona zona y evento.
2. Solicita generar reporte.
3. El sistema toma variables, capas y reportes comunitarios.
4. El sistema genera resumen, evidencia y recomendaciones.
5. El reporte queda guardado en historial.

**Postcondicion:** Existe un documento operativo exportable.

### UC-08 - Cargar reporte comunitario

**Actor principal:** Operador territorial o futuro usuario comunitario.  
**Precondicion:** Existe zona territorial.  
**Flujo principal:**

1. El usuario selecciona zona y categoria.
2. Ingresa confianza y descripcion.
3. El sistema guarda el reporte.
4. El sistema lo muestra como evidencia local.

**Postcondicion:** La observacion territorial queda disponible para validacion.

### UC-09 - Administrar usuarios

**Actor principal:** Admin.  
**Precondicion:** Usuario con rol admin.  
**Flujo principal:**

1. El admin abre la vista Admin.
2. Crea usuario con nombre, email, rol y contrasena.
3. El sistema guarda usuario y registra auditoria.

**Postcondicion:** El nuevo usuario puede iniciar sesion.

### UC-10 - Actualizar estado CONAE

**Actor principal:** Admin.  
**Precondicion:** Usuario con rol admin.  
**Flujo principal:**

1. El admin marca credenciales recibidas.
2. El sistema actualiza configuracion.
3. El sistema registra auditoria.

**Postcondicion:** El estado institucional queda actualizado.

### UC-11 - Futuro modulo psicosocial

**Actor principal:** Especialista en psicologia / factores humanos.  
**Precondicion:** Se definen indicadores psicosociales.  
**Flujo principal propuesto:**

1. El especialista define indicadores de vulnerabilidad psicosocial.
2. El sistema asocia indicadores a zonas.
3. El sistema calcula IVP.
4. El sistema combina IVP con severidad ambiental.
5. El sistema produce Mental Health Impact Score.
6. El sistema genera alerta psicosocial si corresponde.

**Postcondicion:** El score general incorpora impacto humano y emocional.

## 11. Requerimientos funcionales

| ID | Requerimiento | Prioridad | Estado MVP |
| --- | --- | --- | --- |
| RF-01 | El sistema debe permitir autenticacion por email y contrasena. | Alta | Implementado demo |
| RF-02 | El sistema debe emitir un token de sesion para solicitudes protegidas. | Alta | Implementado demo |
| RF-03 | El sistema debe mostrar un dashboard territorial con KPIs. | Alta | Implementado |
| RF-04 | El sistema debe listar zonas piloto con score y nivel de riesgo. | Alta | Implementado |
| RF-05 | El sistema debe permitir seleccionar una zona y ver variables ambientales. | Alta | Implementado |
| RF-06 | El sistema debe mostrar un mapa del territorio piloto. | Alta | Implementado visual |
| RF-07 | El sistema debe listar capas satelitales/GIS. | Alta | Implementado |
| RF-08 | El sistema debe permitir activar/desactivar capas. | Media | Implementado |
| RF-09 | El sistema debe registrar jobs CONAE/SAOCOM. | Alta | Implementado demo |
| RF-10 | El sistema debe ejecutar un pipeline satelital demo por zona. | Alta | Implementado demo |
| RF-11 | El sistema debe crear alertas tempranas. | Alta | Implementado |
| RF-12 | El sistema debe cerrar alertas. | Media | Implementado |
| RF-13 | El sistema debe generar reportes IA con evidencia y recomendaciones. | Alta | Implementado simulado |
| RF-14 | El sistema debe exportar reportes como texto. | Media | Implementado |
| RF-15 | El sistema debe cargar reportes comunitarios. | Alta | Implementado |
| RF-16 | El sistema debe administrar usuarios. | Alta | Implementado demo |
| RF-17 | El sistema debe registrar eventos de auditoria. | Alta | Implementado basico |
| RF-18 | El sistema debe restringir vistas y endpoints segun rol. | Alta | Parcial |
| RF-19 | El sistema debe preparar persistencia futura en PostGIS. | Media | Esquema SQL disponible |
| RF-20 | El sistema debe incorporar indicadores psicosociales. | Media | Propuesto |
| RF-21 | El sistema debe calcular IVP y MHIS. | Media | Propuesto |
| RF-22 | El sistema debe conectar ingesta real CONAE/SAOCOM. | Alta | Pendiente |

## 12. Requerimientos no funcionales

| ID | Categoria | Requerimiento | Criterio esperado |
| --- | --- | --- | --- |
| RNF-01 | Usabilidad | La interfaz debe permitir interpretar riesgo en menos de 2 minutos. | KPIs, mapa, score y recomendaciones visibles |
| RNF-02 | Rendimiento | La carga inicial local debe responder rapidamente. | Menos de 2 segundos en entorno local promedio |
| RNF-03 | Seguridad | Las rutas protegidas deben exigir token valido. | Endpoints privados rechazan solicitudes sin token |
| RNF-04 | Seguridad | Las contrasenas no deben persistirse en texto plano. | Hash de contrasena en datos |
| RNF-05 | Auditoria | Acciones criticas deben quedar registradas. | Login, cambios de capas, jobs, usuarios y settings |
| RNF-06 | Disponibilidad | El MVP debe poder ejecutarse localmente sin internet. | `npm start` sirve app y API |
| RNF-07 | Mantenibilidad | El codigo debe permanecer legible y modular. | Funciones separadas por responsabilidad |
| RNF-08 | Escalabilidad | La arquitectura debe permitir reemplazar JSON por PostGIS. | Esquema SQL y separacion API/datos |
| RNF-09 | Interoperabilidad | Debe poder integrar fuentes satelitales externas. | Modelo de capas y jobs por sensor/producto |
| RNF-10 | Trazabilidad | Reportes deben indicar evidencia usada. | Lista de evidencias y recomendaciones |
| RNF-11 | Accesibilidad | La UI debe evitar desbordes y mantener contraste suficiente. | Responsive desktop/movil sin overflow horizontal |
| RNF-12 | Privacidad | Reportes comunitarios deben minimizar datos personales. | No solicitar datos sensibles en MVP |
| RNF-13 | Portabilidad | Debe correr en entorno Windows con Node.js. | Scripts `npm start` y `npm run check` |
| RNF-14 | Extensibilidad | Debe admitir nuevos modulos como salud mental ambiental. | Modelo de zonas, scores y alertas extensible |

## 13. Matriz de permisos

| Funcion | Admin | Operator | Partner |
| --- | --- | --- | --- |
| Iniciar sesion | Si | Si | Si |
| Ver dashboard | Si | Si | Si |
| Ver zonas | Si | Si | Si |
| Actualizar zonas | Si | Si | No |
| Ver capas | Si | Si | Si |
| Activar/desactivar capas | Si | Si | Si |
| Crear alertas | Si | Si | No |
| Cerrar alertas | Si | Si | No |
| Cargar reportes comunitarios | Si | Si | No |
| Generar reportes IA | Si | Si | Si |
| Ver jobs pipeline | Si | Si | Si |
| Ejecutar pipeline demo | Si | Si | Si |
| Ver settings admin | Si | No | No |
| Crear usuarios | Si | No | No |
| Crear jobs CONAE | Si | No | Si |
| Actualizar jobs CONAE | Si | No | Si |
| Ver auditoria | Si | No | No |

## 14. Modelo de datos conceptual

```mermaid
erDiagram
  USERS ||--o{ AUDIT_EVENTS : creates
  ZONES ||--o{ ALERTS : has
  ZONES ||--o{ COMMUNITY_REPORTS : receives
  ZONES ||--o{ AI_REPORTS : reports
  ZONES ||--o{ CONAE_JOBS : schedules
  ZONES ||--o{ PIPELINE_JOBS : processes
  ZONES ||--o{ RISK_SCORES : scores
  GIS_LAYERS ||--o{ RISK_SCORES : contributes
  SATELLITE_SCENES ||--o{ PROCESSING_JOBS : feeds
  PROCESSING_JOBS ||--o{ RISK_SCORES : produces

  USERS {
    string id
    string name
    string email
    string role
    string status
  }

  ZONES {
    string id
    string name
    string type
    number riskScore
    string riskLevel
    number population
  }

  GIS_LAYERS {
    string id
    string name
    string source
    string type
    boolean enabled
  }

  ALERTS {
    string id
    string zoneId
    string severity
    string status
    string title
  }

  AI_REPORTS {
    string id
    string zoneId
    string eventType
    string severity
    string summary
  }

  COMMUNITY_REPORTS {
    string id
    string zoneId
    string category
    number confidence
    string status
  }
```

## 15. Esquema PostGIS propuesto

El archivo `001_init_postgis.sql` define una base evolucionada para produccion con:

- Instituciones.
- Settings.
- Usuarios.
- Zonas geoespaciales.
- Capas GIS.
- Sensores.
- Escenas satelitales.
- Jobs de procesamiento.
- Indicadores por zona.
- Scores de riesgo.
- Alertas.
- Reportes IA.
- Reportes comunitarios georreferenciados.
- Jobs CONAE.
- Auditoria.

### Tablas clave

| Tabla | Proposito |
| --- | --- |
| `zones` | Representar territorios con geometria, centroide y score |
| `gis_layers` | Configurar capas de datos ambientales y satelitales |
| `satellite_scenes` | Registrar escenas satelitales reales |
| `processing_jobs` | Trazar procesamiento de escenas |
| `zone_indicators` | Guardar variables derivadas por zona y fecha |
| `risk_scores` | Versionar scores calculados |
| `alerts` | Gestionar eventos y alertas |
| `ai_reports` | Persistir informes generados |
| `community_reports` | Registrar evidencia territorial |
| `audit_events` | Registrar acciones criticas |

## 16. Catalogo de API

| Metodo | Endpoint | Rol requerido | Descripcion |
| --- | --- | --- | --- |
| GET | `/api/health` | Publico | Estado del servicio |
| POST | `/api/auth/login` | Publico | Autenticacion y emision de token |
| GET | `/api/auth/me` | Autenticado | Usuario actual |
| GET | `/api/dashboard/overview` | Autenticado | KPIs y settings |
| GET | `/api/zones` | Autenticado | Lista de zonas |
| PATCH | `/api/zones/:id` | Admin, operator | Actualizar zona |
| GET | `/api/layers` | Autenticado | Lista de capas |
| PATCH | `/api/layers/:id` | Admin, operator, partner | Actualizar capa |
| GET | `/api/alerts` | Autenticado | Lista de alertas enriquecidas |
| POST | `/api/alerts` | Admin, operator | Crear alerta |
| PATCH | `/api/alerts/:id` | Admin, operator | Actualizar alerta |
| GET | `/api/community-reports` | Autenticado | Lista de reportes comunitarios |
| POST | `/api/community-reports` | Admin, operator | Crear reporte comunitario |
| GET | `/api/reports` | Autenticado | Lista de reportes IA |
| POST | `/api/reports/generate` | Admin, operator, partner | Generar reporte IA |
| GET | `/api/pipeline/jobs` | Autenticado | Jobs de pipeline |
| POST | `/api/pipeline/run-demo` | Admin, operator, partner | Ejecutar pipeline demo |
| GET | `/api/admin/settings` | Admin | Ver settings |
| PATCH | `/api/admin/settings` | Admin | Actualizar settings |
| GET | `/api/admin/users` | Admin | Listar usuarios |
| POST | `/api/admin/users` | Admin | Crear usuario |
| GET | `/api/admin/conae-jobs` | Autenticado | Listar jobs CONAE |
| POST | `/api/admin/conae-jobs` | Admin, partner | Crear job CONAE |
| PATCH | `/api/admin/conae-jobs/:id` | Admin, partner | Actualizar/correr job CONAE |
| GET | `/api/admin/audit` | Admin | Auditoria |

## 17. Modelo de riesgo

El modelo actual es una representacion inicial y explicable:

```mermaid
flowchart LR
  A[Amenaza ambiental] --> S[Score territorial]
  E[Exposicion poblacional] --> S
  V[Vulnerabilidad] --> S
  C[Capacidad de respuesta] --> S
  L[Capas satelitales y GIS] --> A
  R[Reportes comunitarios] --> V
  S --> N[Nivel de riesgo]
  N --> AL[Alerta temprana]
  N --> REP[Reporte IA]
```

### Variables ambientales actuales

| Variable | Interpretacion | Fuente esperada |
| --- | --- | --- |
| NDVI | Cobertura vegetal / vigor vegetal | Sentinel-2, CONAE complementario |
| NDWI | Agua superficial / humedad | Sentinel-2, SAR |
| LST | Temperatura superficial | Landsat |
| SAR humedad | Humedad/inundabilidad | SAOCOM SAR |
| Presion urbana | Expansion o intensidad urbana | GIS, clasificacion satelital |
| Exposicion salud | Poblacion expuesta a amenaza | Datos territoriales/salud |

## 18. Pipeline satelital propuesto

```mermaid
flowchart TB
  P0[Solicitud de producto] --> P1[Ingesta satelital]
  P1 --> P2[Preprocesamiento]
  P2 --> P3[Correccion / normalizacion]
  P3 --> P4[Extraccion de variables]
  P4 --> P5[Fusion GIS + comunidad]
  P5 --> P6[Calculo de score]
  P6 --> P7[Publicacion en dashboard]
  P7 --> P8[Alerta o reporte IA]
```

### Etapas actuales del MVP

- Solicitud de zona.
- Fuente demo: CONAE SAOCOM + multifuente.
- Registro de job.
- Simulacion de pasos.
- Actualizacion visual en dashboard.

### Etapas futuras

- Alta de credenciales CONAE.
- Descarga o recepcion de escenas.
- Catalogacion por sensor, fecha, producto y zona.
- Preprocesamiento geoespacial.
- Derivacion de indicadores.
- Persistencia en PostGIS.
- Trazabilidad de producto a score.

## 19. Modulo psicosocial propuesto

El aporte psicologico sugiere incorporar una capa humana al sistema. Esto permite que S.A.V.I.A no solo mida amenaza ambiental, sino impacto probable sobre comunidades.

### Indicadores psicosociales iniciales

- Estres por calor extremo.
- Ecoansiedad.
- Estres post inundacion.
- Impacto emocional por incendios.
- Estres por contaminacion persistente.
- Fatiga comunitaria ante crisis repetidas.
- Percepcion subjetiva de riesgo.

### Indice de Vulnerabilidad Psicosocial (IVP)

Variables propuestas:

- Personas que viven solas.
- Adultos mayores aislados.
- Ninos y adolescentes.
- Comunidades desplazadas.
- Poblacion en pobreza extrema.
- Personas cuidadoras.
- Personal de respuesta a emergencias.
- Acceso a redes de apoyo.
- Acceso a servicios de salud mental.

### Mental Health Impact Score (MHIS)

```mermaid
flowchart LR
  SEV[Severidad ambiental] --> MHIS[MHIS]
  PER[Persistencia del evento] --> MHIS
  IVP[Indice de Vulnerabilidad Psicosocial] --> MHIS
  DEN[Densidad poblacional] --> MHIS
  APO[Acceso a apoyo comunitario] --> MHIS
  MHIS --> APS[Alerta psicosocial]
  MHIS --> PRI[Priorizacion territorial]
```

### Niveles de alerta psicosocial

| Nivel | Riesgo |
| --- | --- |
| Verde | Sin impacto esperado |
| Amarillo | Estres comunitario leve |
| Naranja | Riesgo de ansiedad colectiva |
| Rojo | Crisis psicosocial probable |
| Negro | Emergencia comunitaria |

## 20. Criterios de aceptacion del MVP

| ID | Criterio |
| --- | --- |
| CA-01 | El sistema debe iniciar con `npm start` y exponer `http://127.0.0.1:4175`. |
| CA-02 | El usuario admin debe poder iniciar sesion con credenciales demo. |
| CA-03 | El observatorio debe mostrar KPIs y mapa territorial. |
| CA-04 | La seleccion de zona debe actualizar el detalle de riesgo. |
| CA-05 | El usuario debe poder activar/desactivar capas. |
| CA-06 | El pipeline demo debe crear un job sin romper la interfaz. |
| CA-07 | El sistema debe permitir crear y cerrar alertas. |
| CA-08 | El sistema debe generar un reporte IA simulado. |
| CA-09 | El sistema debe cargar reportes comunitarios. |
| CA-10 | El admin debe poder crear usuarios. |
| CA-11 | Las acciones criticas deben registrarse en auditoria. |
| CA-12 | `npm run check` debe pasar sin errores. |
| CA-13 | La UI debe ser usable en escritorio y movil sin desborde horizontal. |

## 21. Estrategia de pruebas

### Pruebas tecnicas actuales

```powershell
npm.cmd run check
```

Valida sintaxis de:

- `server.js`
- `app.js`

### Pruebas funcionales recomendadas

| Caso | Pasos | Resultado esperado |
| --- | --- | --- |
| Login admin | Ingresar credenciales admin | Acceso al dashboard |
| Login invalido | Ingresar credenciales incorrectas | Error de autenticacion |
| Carga dashboard | Abrir Observatorio | KPIs, mapa y zona visibles |
| Cambio de zona | Click en una zona | Detalle actualizado |
| Toggle capa | Activar/desactivar capa | Estado persistido |
| Crear alerta | Completar formulario | Alerta visible |
| Cerrar alerta | Click cerrar | Estado `closed` |
| Generar reporte | Seleccionar zona/evento | Reporte guardado |
| Exportar reporte | Click exportar | Archivo `.txt` |
| Crear usuario | Admin crea usuario | Usuario listado |

### Pruebas no funcionales recomendadas

- Medir tiempo de carga inicial.
- Verificar contraste y legibilidad.
- Probar viewport movil.
- Probar permisos por rol.
- Probar persistencia despues de reiniciar servidor.
- Verificar que no se expone `data/db.json` por ruta estatica.
- Verificar respuestas 403/404/401.

## 22. Despliegue local

### Requisitos

- Windows o sistema compatible.
- Node.js instalado.
- Workspace del proyecto.

### Comandos

```powershell
npm.cmd start
```

Abrir:

```text
http://127.0.0.1:4175
```

### Validacion

```powershell
npm.cmd run check
```

### Error comun: puerto ocupado

Si aparece `EADDRINUSE`, significa que el puerto `4175` ya esta en uso.

Solucion:

```powershell
netstat -ano | findstr :4175
Stop-Process -Id <PID> -Force
```

## 23. Supuestos y dependencias

- La aprobacion CONAE esta representada como estado de configuracion dentro del MVP.
- Los datos actuales son semilla local para demostracion.
- El pipeline satelital real depende de credenciales, protocolos y productos CONAE/SAOCOM.
- El modelo de riesgo actual es explicable y demo, no clinico ni epidemiologico validado.
- El modulo psicosocial requiere validacion profesional y etica antes de operar en produccion.
- La persistencia JSON debe migrar a PostGIS para operacion real.

## 24. Riesgos del proyecto

| Riesgo | Impacto | Mitigacion |
| --- | --- | --- |
| Falta de acceso real a datos satelitales | Alto | Mantener pipeline desacoplado y documentar productos requeridos |
| Modelo de riesgo no validado | Alto | Validacion con especialistas ambientales, salud y territorio |
| Sobrecarga visual en usuarios operativos | Medio | Test de usabilidad y jerarquia de informacion |
| Datos comunitarios de baja calidad | Medio | Usar confianza, moderacion y validacion cruzada |
| Exposicion de datos sensibles | Alto | Minimizar datos personales y aplicar politicas de privacidad |
| Dependencia de demo local | Medio | Plan de migracion a PostGIS/API productiva |
| Interpretacion incorrecta de reportes IA | Alto | Mantener revision humana obligatoria |
| Falta de validacion psicosocial | Alto | Disenar protocolos con profesionales |

## 25. Roadmap recomendado

### Fase 1 - Consolidacion del MVP

- Normalizar textos y datos semilla.
- Completar pruebas funcionales manuales.
- Ajustar permisos por rol.
- Documentar formato de jobs y capas.
- Agregar versionado de reportes.

### Fase 2 - Base geoespacial

- Migrar `data/db.json` a PostGIS.
- Cargar geometrias reales de zonas piloto.
- Incorporar endpoints geoespaciales.
- Persistir indicadores por fecha.

### Fase 3 - Integracion satelital

- Configurar credenciales CONAE/SAOCOM.
- Registrar escenas reales.
- Procesar humedad SAR, NDVI, NDWI y LST.
- Trazar fuente -> indicador -> score -> alerta.

### Fase 4 - Inteligencia y validacion

- Mejorar formula de riesgo.
- Incorporar explicabilidad.
- Validar con especialistas.
- Comparar alertas contra eventos historicos.

### Fase 5 - Modulo psicosocial

- Definir IVP.
- Disenar formularios o fuentes de datos psicosociales.
- Calcular MHIS.
- Integrar niveles de alerta psicosocial.
- Validar protocolos de cuidado y privacidad.

### Fase 6 - Produccion

- Autenticacion robusta.
- Base productiva.
- Despliegue cloud.
- Backups.
- Monitoreo.
- Logs estructurados.
- Politicas de privacidad y seguridad.

## 26. Trazabilidad entre modulos y requerimientos

| Modulo | Requerimientos asociados |
| --- | --- |
| Autenticacion | RF-01, RF-02, RF-18, RNF-03, RNF-04 |
| Observatorio | RF-03, RF-04, RF-05, RF-06, RNF-01, RNF-11 |
| Capas GIS | RF-07, RF-08, RNF-09 |
| Pipeline | RF-09, RF-10, RF-22, RNF-08, RNF-09, RNF-10 |
| Riesgo | RF-04, RF-05, RF-13, RNF-10 |
| Alertas | RF-11, RF-12, RNF-05 |
| Reportes IA | RF-13, RF-14, RNF-10 |
| Comunidad | RF-15, RNF-12 |
| Admin | RF-16, RF-17, RF-18, RNF-05 |
| Psicosocial | RF-20, RF-21, RNF-14 |

## 27. Glosario

| Termino | Definicion |
| --- | --- |
| CONAE | Comision Nacional de Actividades Espaciales de Argentina |
| SAOCOM | Satelite argentino con radar SAR L-band |
| SAR | Radar de apertura sintetica |
| NDVI | Indice normalizado de vegetacion |
| NDWI | Indice normalizado de agua |
| LST | Temperatura superficial terrestre |
| GIS | Sistema de informacion geografica |
| IVP | Indice de Vulnerabilidad Psicosocial |
| MHIS | Mental Health Impact Score |
| Triage | Clasificacion operativa de prioridad |
| Score | Valor numerico usado para priorizacion |
| MVP | Producto minimo viable |

## 28. Conclusiones

S.A.V.I.A cuenta con una base funcional suficiente para demostrar el concepto de una plataforma de inteligencia ambiental con soporte satelital, territorial, comunitario y de IA. El MVP permite mostrar el flujo completo de valor: datos -> riesgo -> alerta -> reporte -> decision.

La principal evolucion tecnica consiste en reemplazar datos demo por ingesta real y persistencia geoespacial. La principal evolucion cientifica consiste en validar el modelo de riesgo ambiental-sanitario y sumar la dimension psicosocial para anticipar impacto humano, no solo impacto fisico o ambiental.

